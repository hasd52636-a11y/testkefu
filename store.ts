
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Project, AuthState, Language } from './types.ts';
import { DEFAULT_PROJECTS } from './constants.tsx';
import { translations } from './translations.ts';

const STORAGE_KEY = 'smartguide_projects';
const AUTH_KEY = 'smartguide_auth';

interface StoreContextType {
  projects: Project[];
  auth: AuthState;
  login: (identity?: string) => void;
  logout: () => void;
  setLanguage: (language: Language) => void;
  addProject: (project: Project) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  trackUsage: (projectId: string, tokens: number) => void;
  t: any;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    // Initialize usage stats for projects if missing
    const initialProjects = saved ? JSON.parse(saved) : DEFAULT_PROJECTS;
    return initialProjects.map((p: any) => ({
      ...p,
      usage: p.usage || {
        totalTokensUsed: 0,
        monthlyLimit: 1000000,
        billingCycleStart: new Date().toISOString(),
        overageRate: 0.05
      }
    }));
  });

  const [auth, setAuth] = useState<AuthState>(() => {
    const saved = localStorage.getItem(AUTH_KEY);
    return saved ? JSON.parse(saved) : { phone: null, isLoggedIn: false, language: Language.ZH };
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  }, [auth]);

  const login = (identity: string = 'Admin') => {
    setAuth(prev => ({ ...prev, phone: identity, isLoggedIn: true }));
  };

  const logout = () => {
    setAuth(prev => ({ ...prev, phone: null, isLoggedIn: false }));
  };

  const setLanguage = (language: Language) => {
    setAuth(prev => ({ ...prev, language }));
  };

  const addProject = (project: Project) => {
    setProjects(prev => [...prev, project]);
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const trackUsage = (projectId: string, tokens: number) => {
    setProjects(prev => prev.map(p => 
      p.id === projectId 
        ? { ...p, usage: { ...p.usage, totalTokensUsed: p.usage.totalTokensUsed + tokens } }
        : p
    ));
  };

  const t = translations[auth.language];

  const value = {
    projects,
    auth,
    login,
    logout,
    setLanguage,
    addProject,
    updateProject,
    trackUsage,
    t
  };

  return React.createElement(StoreContext.Provider, { value }, children);
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};

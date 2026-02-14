import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { configApi } from '../api';
import type { AppConfig } from '../api/types';

interface ConfigContextType {
  config: AppConfig | null;
  isUserInputMode: boolean;
  loading: boolean;
}

const ConfigContext = createContext<ConfigContextType | null>(null);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    configApi.get()
      .then(setConfig)
      .catch((error) => {
        console.error('获取配置失败:', error);
        // 兜底配置
        setConfig({ secret_mode: 'user_input' });
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <ConfigContext.Provider value={{ 
      config, 
      isUserInputMode: config?.secret_mode === 'user_input',
      loading 
    }}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig must be used within a ConfigProvider');
  }
  return context;
}

import axios from 'axios';
import type { Account, Task, Run, FileMeta, AppConfig, Template, QueueItem, BulkCommitResult } from './types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (username: string, password: string) => {
    const res = await api.post<{ token: string; username: string }>('/login', { username, password });
    return res.data;
  },
  changePassword: async (old_password: string, new_password: string) => {
    const res = await api.post<{ message: string }>('/change-password', { old_password, new_password });
    return res.data;
  },
};

export const configApi = {
  get: async () => {
    const res = await api.get<AppConfig>('/config');
    return res.data;
  },
};

export const taskApi = {
  getAll: async () => {
    const res = await api.get<{ tasks: Task[] }>('/tasks');
    return res.data.tasks;
  },
  getById: async (id: string) => {
    const res = await api.get<Task>(`/tasks/${id}`);
    return res.data;
  },
  create: async (task: Partial<Task>) => {
    const res = await api.post<Task>('/tasks', task);
    return res.data;
  },
  update: async (id: string, task: Partial<Task>) => {
    const res = await api.put<Task>(`/tasks/${id}`, task);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await api.delete<{ message: string }>(`/tasks/${id}`);
    return res.data;
  },
  enable: async (id: string) => {
    const res = await api.post<Task>(`/tasks/${id}/enable`);
    return res.data;
  },
  disable: async (id: string) => {
    const res = await api.post<Task>(`/tasks/${id}/disable`);
    return res.data;
  },
  runOnce: async (id: string) => {
    const res = await api.post<{ success: boolean; message: string }>(`/tasks/${id}/run-once`);
    return res.data;
  },
  getRuns: async (id: string, limit = 50) => {
    const res = await api.get<{ runs: Run[] }>(`/tasks/${id}/runs`, { params: { limit } });
    return res.data.runs;
  },
};

export const accountApi = {
  getAll: async () => {
    const res = await api.get<{ accounts: Account[] }>('/accounts');
    return res.data.accounts;
  },
  create: async (account: Partial<Account>) => {
    const res = await api.post<Account>('/accounts', account);
    return res.data;
  },
  update: async (id: string, account: Partial<Account>) => {
    const res = await api.put<Account>(`/accounts/${id}`, account);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await api.delete<{ message: string }>(`/accounts/${id}`);
    return res.data;
  },
  test: async (id: string) => {
    const res = await api.post<{ success: boolean; message: string }>(`/accounts/${id}/test`);
    return res.data;
  },
};

export const uploadApi = {
  upload: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post<FileMeta>('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  getUrl: (id: string) => `/api/files/${id}`,
};

export const emailApi = {
  send: async (data: {
    account_id?: string;
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    body_type: 'plain' | 'html';
    body: string;
    attachments?: string[];
    inline_images?: { cid: string; file_id: string }[];
  }) => {
    const res = await api.post<{ success: boolean; message: string }>('/send-email', data);
    return res.data;
  },
};

export const templateApi = {
  getAll: async () => {
    const res = await api.get<{ templates: Template[] }>('/templates');
    return res.data.templates;
  },
  getById: async (id: string) => {
    const res = await api.get<Template>(`/templates/${id}`);
    return res.data;
  },
  create: async (template: Partial<Template>) => {
    const res = await api.post<Template>('/templates', template);
    return res.data;
  },
  update: async (id: string, template: Partial<Template>) => {
    const res = await api.put<Template>(`/templates/${id}`, template);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await api.delete<{ message: string }>(`/templates/${id}`);
    return res.data;
  },
};

export const queueApi = {
  getAll: async (status?: string) => {
    const res = await api.get<{ items: QueueItem[] }>('/queue', { params: { status } });
    return res.data.items;
  },
  cancel: async (id: string) => {
    const res = await api.post<{ message: string }>(`/queue/${id}/cancel`);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await api.delete<{ message: string }>(`/queue/${id}`);
    return res.data;
  },
};

export const bulkApi = {
  commit: async (data: {
    start_date: string;
    send_time: string;
    timezone?: string;
    to: string[];
    template_id: string;
    editor_text: string;
  }) => {
    const res = await api.post<BulkCommitResult>('/bulk/commit', data);
    return res.data;
  },
};

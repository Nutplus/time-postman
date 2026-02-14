export interface User {
  id: string;
  username: string;
}

export interface Account {
  id: string;
  name: string;
  smtp_host: string;
  smtp_port: number;
  smtp_ssl: boolean;
  smtp_user: string;
  smtp_auth_code: string;
  from_name: string;
}

export interface ScheduleConfig {
  type: 'cron' | 'interval' | 'once' | 'weekly';
  expr?: string;
  seconds?: number;
  days?: number[];
  hours?: number;
  minutes?: number;
  time?: string;
  run_at?: number;
  timezone: string;
}

export interface InlineImage {
  cid: string;
  file_id: string;
}

export interface Task {
  id: string;
  name: string;
  enabled: boolean;
  account_id: string | null;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  body_type: 'plain' | 'html';
  body: string;
  inline_images: InlineImage[];
  attachments: string[];
  schedule: ScheduleConfig;
  last_run_at: number | null;
  next_run_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface Run {
  id: string;
  task_id: string;
  time: number;
  status: 'success' | 'failed';
  error: string | null;
}

export interface FileMeta {
  id: string;
  filename: string;
  content_type: string;
  size: number;
}

export interface AppConfig {
  secret_mode: 'user_input' | 'server_config';
}

export interface Template {
  id: string;
  name: string;
  subject_tpl: string;
  html_tpl: string;
  updated_at: number;
}

export interface QueueItem {
  id: string;
  send_at: string;
  to: string[];
  template_id: string;
  vars: {
    date: string;
    weekday: string;
    title: string;
    content: string;
  };
  attachments: string[];
  status: 'scheduled' | 'sent' | 'failed' | 'canceled';
  last_error: string | null;
  created_at: number;
}

export interface BulkCommitResult {
  count: number;
  items: {
    id: string;
    send_at: string;
    title: string;
  }[];
}

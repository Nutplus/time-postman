import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskApi } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useConfig } from '../contexts/ConfigContext';
import { ThemeToggle } from '../components/ThemeToggle';
import type { Task } from '../api/types';

function formatTime(timestamp: number | null) {
  if (!timestamp) return '-';
  return new Date(timestamp * 1000).toLocaleString('zh-CN');
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { username, logout } = useAuth();
  const { isUserInputMode } = useConfig();

  const loadTasks = async () => {
    try {
      const data = await taskApi.getAll();
      setTasks(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleToggle = async (task: Task) => {
    if (task.enabled) {
      await taskApi.disable(task.id);
    } else {
      await taskApi.enable(task.id);
    }
    loadTasks();
  };

  const handleDelete = async (id: string) => {
    if (confirm('确定删除此任务?')) {
      await taskApi.delete(id);
      loadTasks();
    }
  };

  const handleRunOnce = async (task: Task) => {
    const res = await taskApi.runOnce(task.id);
    if (res.success) {
      alert('发送成功');
    } else {
      alert('发送失败: ' + res.message);
    }
    loadTasks();
  };

  return (
    <div className="min-h-screen app-bg">
      <header className="glass sticky top-0 z-10" style={{ borderBottom: '1px solid rgba(237, 232, 197, 0.30)' }}>
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="logo-icon">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">时序邮递员</h1>
              <p className="text-xs text-gray-400">Time Postman</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="text-sm text-gray-500">{username}</span>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-gray-600">
              退出
            </button>
          </div>
        </div>
      </header>

      <nav className="max-w-7xl mx-auto px-4 py-3 flex gap-2 overflow-x-auto">
        <button onClick={() => navigate('/')} className="nav-active">循环任务</button>
        <button onClick={() => navigate('/send-email')} className="nav-inactive">写邮件</button>
        <button onClick={() => navigate('/bulk')} className="nav-inactive">批量排期</button>
        <button onClick={() => navigate('/templates')} className="nav-inactive">模板管理</button>
        <button onClick={() => navigate('/queue')} className="nav-inactive">发送队列</button>
        <button onClick={() => navigate('/accounts')} className="nav-inactive">邮箱账号</button>
        <button onClick={() => navigate('/profile')} className="nav-inactive">用户设置</button>
        <button onClick={() => navigate('/docs')} className="nav-inactive">使用文档</button>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-4 page-enter">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigate('/tasks/new')}
            className="btn-primary text-sm"
          >
            + 新建任务
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : tasks.length === 0 ? (
          <div className="card p-12 text-center">
            <button
              onClick={() => navigate('/tasks/new')}
              className="btn-primary"
            >
              + 新建任务
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="card-hover p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`w-2 h-2 rounded-full ${task.enabled ? 'bg-green-400' : 'bg-gray-300'}`} />
                      <h3 className="font-medium text-gray-900 truncate">{task.name}</h3>
                    </div>
                    <p className="text-sm text-gray-500 truncate">{task.subject}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                      <span>收件人: {task.to.length} 人</span>
                      <span>上次: {formatTime(task.last_run_at)}</span>
                      <span>下次: {formatTime(task.next_run_at)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleRunOnce(task)}
                      className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100"
                      title="立即发送"
                    >
                      发送
                    </button>
                    <button
                      onClick={() => handleToggle(task)}
                      className={`px-3 py-1.5 rounded-lg text-sm ${task.enabled ? 'text-green-600 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-100'}`}
                    >
                      {task.enabled ? '已启用' : '已停用'}
                    </button>
                    <button
                      onClick={() => navigate(`/tasks/${task.id}`)}
                      className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100"
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => handleDelete(task.id)}
                      className="px-3 py-1.5 rounded-lg text-sm text-red-500 hover:bg-red-50"
                    >
                      删除
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

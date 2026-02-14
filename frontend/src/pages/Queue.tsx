import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { queueApi } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import type { QueueItem } from '../api/types';

export default function Queue() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const navigate = useNavigate();
  const { username, logout } = useAuth();

  const loadItems = async () => {
    try {
      const statusParam = filter === 'all' ? undefined : filter;
      const data = await queueApi.getAll(statusParam);
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, [filter]);

  const handleCancel = async (id: string) => {
    if (confirm('确定取消此任务?')) {
      await queueApi.cancel(id);
      loadItems();
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('确定删除此任务?')) {
      await queueApi.delete(id);
      loadItems();
    }
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleString('zh-CN');
  };

  const getStatusBadge = (itemStatus: string) => {
    switch (itemStatus) {
      case 'scheduled':
        return <span className="badge badge-warning">待发送</span>;
      case 'sent':
        return <span className="badge badge-success">已发送</span>;
      case 'failed':
        return <span className="badge badge-error">失败</span>;
      case 'canceled':
        return <span className="badge badge-default">已取消</span>;
      default:
        return <span className="badge badge-default">{itemStatus}</span>;
    }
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
        <button onClick={() => navigate('/')} className="nav-inactive">循环任务</button>
        <button onClick={() => navigate('/send-email')} className="nav-inactive">写邮件</button>
        <button onClick={() => navigate('/bulk')} className="nav-inactive">批量排期</button>
        <button onClick={() => navigate('/templates')} className="nav-inactive">模板管理</button>
        <button onClick={() => navigate('/queue')} className="nav-active">发送队列</button>
        <button onClick={() => navigate('/accounts')} className="nav-inactive">邮箱账号</button>
        <button onClick={() => navigate('/profile')} className="nav-inactive">用户设置</button>
        <button onClick={() => navigate('/docs')} className="nav-inactive">使用文档</button>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-4 page-enter">
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === 'all' ? 'bg-[var(--primary)] text-gray-800' : 'bg-white/50 text-gray-600 hover:bg-white/70'}`}
            >
              全部
            </button>
            <button
              onClick={() => setFilter('scheduled')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === 'scheduled' ? 'bg-[var(--primary)] text-gray-800' : 'bg-white/50 text-gray-600 hover:bg-white/70'}`}
            >
              待发送
            </button>
            <button
              onClick={() => setFilter('sent')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === 'sent' ? 'bg-[var(--primary)] text-gray-800' : 'bg-white/50 text-gray-600 hover:bg-white/70'}`}
            >
              已发送
            </button>
            <button
              onClick={() => setFilter('failed')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === 'failed' ? 'bg-[var(--primary)] text-gray-800' : 'bg-white/50 text-gray-600 hover:bg-white/70'}`}
            >
              失败
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : items.length === 0 ? (
          <div className="card p-12 text-center">
            <button
              onClick={() => navigate('/bulk')}
              className="btn-primary"
            >
              创建批量排期
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {getStatusBadge(item.status)}
                      <span className="text-sm text-gray-500">{formatTime(item.send_at)}</span>
                    </div>
                    <h3 className="font-medium text-gray-900">{item.vars?.title || '无标题'}</h3>
                    <p className="text-sm text-gray-500 truncate">
                      收件人: {item.to.join(', ')}
                    </p>
                    {item.vars?.content && (
                      <p className="text-sm text-gray-400 mt-1 line-clamp-2">
                        {item.vars.content}
                      </p>
                    )}
                    {item.last_error && (
                      <p className="text-xs text-red-500 mt-1">
                        错误: {item.last_error}
                      </p>
                    )}
                    {item.attachments && item.attachments.length > 0 && (
                      <p className="text-xs text-gray-400 mt-1">
                        📎 {item.attachments.length} 个附件
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {item.status === 'scheduled' && (
                      <button
                        onClick={() => handleCancel(item.id)}
                        className="px-3 py-1.5 rounded-lg text-sm text-yellow-600 hover:bg-yellow-50"
                      >
                        取消
                      </button>
                    )}
                    {item.status !== 'scheduled' && (
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="px-3 py-1.5 rounded-lg text-sm text-red-500 hover:bg-red-50"
                      >
                        删除
                      </button>
                    )}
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

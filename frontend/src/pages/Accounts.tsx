import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { accountApi } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import type { Account } from '../api/types';

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { username, logout } = useAuth();

  const [editing, setEditing] = useState<Account | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    smtp_host: 'smtp.qq.com',
    smtp_port: 465,
    smtp_ssl: true,
    smtp_user: '',
    smtp_auth_code: '',
    from_name: '',
  });
  const [testing, setTesting] = useState(false);

  const loadAccounts = async () => {
    try {
      const data = await accountApi.getAll();
      setAccounts(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await accountApi.update(editing.id, form);
    } else {
      await accountApi.create(form);
    }
    setShowForm(false);
    setEditing(null);
    setForm({
      name: '',
      smtp_host: 'smtp.qq.com',
      smtp_port: 465,
      smtp_ssl: true,
      smtp_user: '',
      smtp_auth_code: '',
      from_name: '',
    });
    loadAccounts();
  };

  const handleEdit = (account: Account) => {
    setEditing(account);
    setForm({
      name: account.name,
      smtp_host: account.smtp_host,
      smtp_port: account.smtp_port,
      smtp_ssl: account.smtp_ssl,
      smtp_user: account.smtp_user,
      smtp_auth_code: '',
      from_name: account.from_name,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('确定删除此账号?')) {
      await accountApi.delete(id);
      loadAccounts();
    }
  };

  const handleTest = async (id: string) => {
    setTesting(true);
    try {
      const res = await accountApi.test(id);
      alert(res.success ? '连接成功!' : '连接失败: ' + res.message);
    } finally {
      setTesting(false);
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
        <button onClick={() => navigate('/queue')} className="nav-inactive">发送队列</button>
        <button onClick={() => navigate('/accounts')} className="nav-active">邮箱账号</button>
        <button onClick={() => navigate('/profile')} className="nav-inactive">用户设置</button>
        <button onClick={() => navigate('/docs')} className="nav-inactive">使用文档</button>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-4 page-enter">
        <div className="flex items-center justify-end mb-4">
          <button
            onClick={() => {
              setEditing(null);
              setForm({
                name: '',
                smtp_host: 'smtp.qq.com',
                smtp_port: 465,
                smtp_ssl: true,
                smtp_user: '',
                smtp_auth_code: '',
                from_name: '',
              });
              setShowForm(true);
            }}
            className="btn-primary text-sm"
          >
            + 添加账号
          </button>
        </div>

        {showForm && (
          <div className="card p-6 mb-4">
            <h3 className="font-medium text-gray-900 mb-4">
              {editing ? '编辑账号' : '添加账号'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">账号名称</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field"
                    placeholder="例如: QQ邮箱"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">发件人名称</label>
                  <input
                    type="text"
                    value={form.from_name}
                    onChange={(e) => setForm({ ...form, from_name: e.target.value })}
                    className="input-field"
                    placeholder="例如: My App"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SMTP 服务器</label>
                  <input
                    type="text"
                    value={form.smtp_host}
                    onChange={(e) => setForm({ ...form, smtp_host: e.target.value })}
                    className="input-field"
                    placeholder="smtp.qq.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">端口</label>
                  <input
                    type="number"
                    value={form.smtp_port}
                    onChange={(e) => setForm({ ...form, smtp_port: parseInt(e.target.value) })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">邮箱地址</label>
                  <input
                    type="email"
                    value={form.smtp_user}
                    onChange={(e) => setForm({ ...form, smtp_user: e.target.value })}
                    className="input-field"
                    placeholder="xxx@qq.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">授权码</label>
                  <input
                    type="password"
                    value={form.smtp_auth_code}
                    onChange={(e) => setForm({ ...form, smtp_auth_code: e.target.value })}
                    className="input-field"
                    placeholder="QQ邮箱授权码"
                    required={!editing}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.smtp_ssl}
                  onChange={(e) => setForm({ ...form, smtp_ssl: e.target.checked })}
                  className="rounded text-pink-500"
                />
                <span className="text-sm text-gray-700">使用 SSL</span>
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-primary">
                  {editing ? '更新' : '添加'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditing(null);
                  }}
                  className="btn-secondary"
                >
                  取消
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : accounts.length === 0 ? (
          <div className="card p-12 text-center">
            <button
              onClick={() => setShowForm(true)}
              className="btn-primary"
            >
              + 添加账号
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {accounts.map((account) => (
              <div key={account.id} className="card-hover p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900">{account.name}</h3>
                    <p className="text-sm text-gray-500">{account.smtp_user}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {account.smtp_host}:{account.smtp_port} {account.smtp_ssl ? '(SSL)' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTest(account.id)}
                      disabled={testing}
                      className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100"
                    >
                      测试
                    </button>
                    <button
                      onClick={() => handleEdit(account)}
                      className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100"
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => handleDelete(account.id)}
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

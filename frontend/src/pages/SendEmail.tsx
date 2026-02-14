import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { emailApi, uploadApi, accountApi } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useConfig } from '../contexts/ConfigContext';
import { ThemeToggle } from '../components/ThemeToggle';
import type { Account } from '../api/types';

export default function SendEmail() {
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [form, setForm] = useState({
    account_id: '',
    to: '',
    cc: '',
    bcc: '',
    subject: '',
    body_type: 'plain' as 'plain' | 'html',
    body: '',
    attachments: [] as string[],
    inline_images: [] as { cid: string; file_id: string }[],
  });
  const navigate = useNavigate();
  const { username, logout } = useAuth();
  const { isUserInputMode } = useConfig();

  useEffect(() => {
    if (isUserInputMode) {
      accountApi.getAll().then(setAccounts);
    }
  }, [isUserInputMode]);

  const parseEmails = (input: string) => 
    input.split(/[,;]/).map(e => e.trim()).filter(Boolean);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'attachment' | 'inline') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const meta = await uploadApi.upload(file);
      
      if (type === 'attachment') {
        setForm(prev => ({
          ...prev,
          attachments: [...prev.attachments, meta.id],
        }));
      } else {
        const cid = `img_${Date.now()}`;
        setForm(prev => ({
          ...prev,
          inline_images: [...prev.inline_images, { cid, file_id: meta.id }],
        }));
      }
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const handleSend = async () => {
    if (!form.to || !form.subject || !form.body) {
      alert('请填写收件人、主题和正文');
      return;
    }

    setSending(true);
    try {
      const data = {
        ...form,
        to: parseEmails(form.to),
        cc: parseEmails(form.cc),
        bcc: parseEmails(form.bcc),
      };

      const res = await emailApi.send(data);
      if (res.success) {
        alert('邮件发送成功！');
        setForm({
          account_id: '',
          to: '',
          cc: '',
          bcc: '',
          subject: '',
          body_type: 'plain',
          body: '',
          attachments: [],
          inline_images: [],
        });
      } else {
        alert('发送失败: ' + res.message);
      }
    } catch (error: any) {
      alert('发送失败: ' + (error.response?.data?.message || error.message || '未知错误'));
    } finally {
      setSending(false);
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
        <button onClick={() => navigate('/send-email')} className="nav-active">写邮件</button>
        <button onClick={() => navigate('/bulk')} className="nav-inactive">批量排期</button>
        <button onClick={() => navigate('/templates')} className="nav-inactive">模板管理</button>
        <button onClick={() => navigate('/queue')} className="nav-inactive">发送队列</button>
        <button onClick={() => navigate('/accounts')} className="nav-inactive">邮箱账号</button>
        <button onClick={() => navigate('/profile')} className="nav-inactive">用户设置</button>
        <button onClick={() => navigate('/docs')} className="nav-inactive">使用文档</button>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-4 page-enter">
        <div className="card p-6 space-y-4">
          {isUserInputMode && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">发件账号</label>
              <select
                value={form.account_id}
                onChange={(e) => setForm({ ...form, account_id: e.target.value })}
                className="input-field"
              >
                <option value="">使用默认账号</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">收件人</label>
            <input
              type="text"
              value={form.to}
              onChange={(e) => setForm({ ...form, to: e.target.value })}
              className="input-field"
              placeholder="a@example.com, b@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">抄送</label>
            <input
              type="text"
              value={form.cc}
              onChange={(e) => setForm({ ...form, cc: e.target.value })}
              className="input-field"
              placeholder="cc@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">密送</label>
            <input
              type="text"
              value={form.bcc}
              onChange={(e) => setForm({ ...form, bcc: e.target.value })}
              className="input-field"
              placeholder="bcc@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">邮件主题</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="input-field"
              placeholder="邮件主题"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">正文类型</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={form.body_type === 'plain'}
                  onChange={() => setForm({ ...form, body_type: 'plain' })}
                  className="text-pink-500"
                />
                <span className="text-sm text-gray-700">纯文本</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={form.body_type === 'html'}
                  onChange={() => setForm({ ...form, body_type: 'html' })}
                  className="text-pink-500"
                />
                <span className="text-sm text-gray-700">HTML</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">邮件正文</label>
            <textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className="input-field min-h-[200px] font-mono text-sm"
              placeholder={form.body_type === 'html' ? '<h1>Hello</h1><img src="cid:img1">' : '邮件正文...'}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">内嵌图片</label>
            <div className="space-y-2">
              {form.inline_images.map((img, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="px-2 py-1 bg-gray-100 rounded">{img.cid}</span>
                  <span>-</span>
                  <span>{img.file_id}</span>
                  <button
                    onClick={() => setForm({
                      ...form,
                      inline_images: form.inline_images.filter((_, i) => i !== idx),
                    })}
                    className="text-red-500 hover:text-red-600"
                  >
                    删除
                  </button>
                </div>
              ))}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, 'inline')}
                disabled={loading}
                className="text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">附件</label>
            <div className="space-y-2">
              {form.attachments.map((fileId, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                  <span>{fileId}</span>
                  <button
                    onClick={() => setForm({
                      ...form,
                      attachments: form.attachments.filter((_, i) => i !== idx),
                    })}
                    className="text-red-500 hover:text-red-600"
                  >
                    删除
                  </button>
                </div>
              ))}
              <input
                type="file"
                onChange={(e) => handleFileUpload(e, 'attachment')}
                disabled={loading}
                className="text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSend}
            disabled={sending || loading}
            className="btn-primary flex-1"
          >
            {sending ? '发送中...' : '发送'}
          </button>
          <button
            onClick={() => navigate(-1)}
            className="btn-secondary"
          >
            取消
          </button>
        </div>
      </main>
    </div>
  );
}

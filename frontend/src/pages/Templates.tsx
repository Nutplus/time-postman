import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { templateApi } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import type { Template } from '../api/types';

export default function Templates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { username, logout } = useAuth();

  const [editing, setEditing] = useState<Template | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    subject_tpl: '',
    html_tpl: '',
  });
  const [preview, setPreview] = useState(false);

  const loadTemplates = async () => {
    try {
      const data = await templateApi.getAll();
      setTemplates(data);
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await templateApi.update(editing.id, form);
      } else {
        await templateApi.create(form);
      }
      setShowForm(false);
      setEditing(null);
      setForm({ name: '', subject_tpl: '', html_tpl: '' });
      loadTemplates();
    } catch (error) {
      console.error('Failed to save template:', error);
      alert('保存失败');
    }
  };

  const handleEdit = (template: Template) => {
    setEditing(template);
    setForm({
      name: template.name,
      subject_tpl: template.subject_tpl,
      html_tpl: template.html_tpl,
    });
    setShowForm(true);
    setPreview(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('确定删除此模板?')) {
      try {
        await templateApi.delete(id);
        loadTemplates();
      } catch (error) {
        alert('删除失败');
      }
    }
  };

  const renderFormPreview = () => {
    const vars = {
      date: '2026-02-17',
      weekday: '周一',
      title: '示例标题',
      content: '这是示例内容，展示模板渲染效果。',
    };
    
    let subject = form.subject_tpl;
    let html = form.html_tpl;
    
    Object.entries(vars).forEach(([key, value]) => {
      const placeholder = `#${key}#`;
      subject = subject.replace(new RegExp(placeholder, 'g'), value);
      html = html.replace(new RegExp(placeholder, 'g'), value);
    });
    
    return { subject, html };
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
        <button onClick={() => navigate('/templates')} className="nav-active">模板管理</button>
        <button onClick={() => navigate('/queue')} className="nav-inactive">发送队列</button>
        <button onClick={() => navigate('/accounts')} className="nav-inactive">邮箱账号</button>
        <button onClick={() => navigate('/profile')} className="nav-inactive">用户设置</button>
        <button onClick={() => navigate('/docs')} className="nav-inactive">使用文档</button>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-4 page-enter">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => {
              setEditing(null);
              setForm({ name: '', subject_tpl: '', html_tpl: '' });
              setShowForm(true);
              setPreview(false);
            }}
            className="btn-primary text-sm"
          >
            + 新建模板
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : (
          <div className="space-y-4">
            {showForm && (
              <div className="card p-6">
                <h3 className="font-medium text-gray-900 mb-4">
                  {editing ? '编辑模板' : '新建模板'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">模板名称</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input-field"
                      placeholder="例如: 作业模板"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">主题模板</label>
                    <input
                      type="text"
                      value={form.subject_tpl}
                      onChange={(e) => setForm({ ...form, subject_tpl: e.target.value })}
                      className="input-field"
                      placeholder="[作业][#date# #weekday#] #title#"
                    />
                    <p className="text-xs text-gray-400 mt-1">可用变量: #date# #weekday# #title# #content#</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">HTML 模板</label>
                    <textarea
                      value={form.html_tpl}
                      onChange={(e) => setForm({ ...form, html_tpl: e.target.value })}
                      className="input-field min-h-[200px] font-mono text-sm"
                      placeholder="<div>#content#</div>"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button type="submit" className="btn-primary">
                      {editing ? '更新' : '创建'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreview(!preview)}
                      className="btn-secondary"
                    >
                      {preview ? '隐藏预览' : '预览'}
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
                
                {preview && form.html_tpl && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-xl">
                    <h4 className="font-medium text-gray-700 mb-2">预览效果</h4>
                    <div className="mb-2">
                      <span className="text-sm text-gray-500">主题: </span>
                      <span className="text-sm font-medium">{renderFormPreview().subject}</span>
                    </div>
                    <div 
                      className="prose prose-sm max-w-none overflow-hidden"
                      dangerouslySetInnerHTML={{ __html: renderFormPreview().html }}
                    />
                  </div>
                )}
              </div>
            )}

            {templates.length === 0 && !showForm ? (
              <div className="card p-12 text-center">
                <button
                  onClick={() => setShowForm(true)}
                  className="btn-primary"
                >
                  + 新建模板
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {templates.map((template) => (
                  <div key={template.id} className="card-hover p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900">{template.name}</h3>
                        <p className="text-sm text-gray-500 truncate">{template.subject_tpl}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          ID: {template.id}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(template)}
                          className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100"
                        >
                          编辑
                        </button>
                        <button
                          onClick={() => handleDelete(template.id)}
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
          </div>
        )}
      </main>
    </div>
  );
}

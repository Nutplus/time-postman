import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { taskApi, accountApi, uploadApi } from '../api';
import { useConfig } from '../contexts/ConfigContext';
import type { Task, Account, ScheduleConfig, InlineImage } from '../api/types';

const defaultSchedule: ScheduleConfig = {
  type: 'cron',
  expr: '0 9 * * *',
  timezone: 'Asia/Shanghai',
};

export default function TaskEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { isUserInputMode } = useConfig();

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [task, setTask] = useState<Partial<Task>>({
    name: '',
    account_id: null,
    to: [],
    cc: [],
    bcc: [],
    subject: '',
    body_type: 'plain',
    body: '',
    inline_images: [],
    attachments: [],
    schedule: {
      type: 'weekly',
      days: [1, 2, 3, 4, 5],
      time: '09:00',
      timezone: 'Asia/Shanghai',
      hours: 0,
      minutes: 0,
    },
  });

  const [toInput, setToInput] = useState('');
  const [ccInput, setCcInput] = useState('');
  const [bccInput, setBccInput] = useState('');

  useEffect(() => {
    if (isUserInputMode) {
      accountApi.getAll().then(setAccounts);
    }
    if (!isNew) {
      taskApi.getById(id!).then((data) => {
        setTask(data);
        setToInput(data.to.join(', '));
        setCcInput((data.cc || []).join(', '));
        setBccInput((data.bcc || []).join(', '));
        setLoading(false);
      });
    }
  }, [id, isNew, isUserInputMode]);

  const parseEmails = (input: string) => 
    input.split(/[,;]/).map(e => e.trim()).filter(Boolean);

  const handleSave = async () => {
    if (!task.name || !task.subject || !task.body) {
      alert('请填写任务名称、主题和正文');
      return;
    }

    let scheduleData = { ...(task.schedule || {}) };
    if (scheduleData.type === 'interval') {
      const totalSeconds = (
        (scheduleData.days || 0) * 86400 +
        (scheduleData.hours || 0) * 3600 +
        (scheduleData.minutes || 0) * 60
      );
      scheduleData.seconds = totalSeconds;
    } else if (scheduleData.type === 'weekly') {
      // 确保 days 是数组
      if (!Array.isArray(scheduleData.days)) {
        scheduleData.days = [];
      }
      // 移除不需要的字段
      delete scheduleData.seconds;
      delete scheduleData.hours;
      delete scheduleData.minutes;
    }

    const data = {
      ...task,
      schedule: scheduleData,
      to: parseEmails(toInput),
      cc: parseEmails(ccInput),
      bcc: parseEmails(bccInput),
    };

    setSaving(true);
    try {
      if (isNew) {
        await taskApi.create(data);
      } else {
        await taskApi.update(id!, data);
      }
      navigate('/');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'attachment' | 'inline') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const meta = await uploadApi.upload(file);
    
    if (type === 'attachment') {
      setTask(prev => ({
        ...prev,
        attachments: [...(prev.attachments || []), meta.id],
      }));
    } else {
      const cid = `img_${Date.now()}`;
      setTask(prev => ({
        ...prev,
        inline_images: [...(prev.inline_images || []), { cid, file_id: meta.id }],
      }));
    }
    e.target.value = '';
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  }

  return (
    <div className="min-h-screen app-bg">
      <header className="glass sticky top-0 z-10" style={{ borderBottom: '1px solid rgba(237, 232, 197, 0.30)' }}>
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-lg font-semibold text-gray-900">
            {isNew ? '新建任务' : '编辑任务'}
          </h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-4 page-enter space-y-6">
        <div className="card p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">任务名称</label>
            <input
              type="text"
              value={task.name || ''}
              onChange={(e) => setTask({ ...task, name: e.target.value })}
              className="input-field"
              placeholder="例如: 每日报告"
            />
          </div>

          {isUserInputMode && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">发件账号</label>
              <select
                value={task.account_id || ''}
                onChange={(e) => setTask({ ...task, account_id: e.target.value || null })}
                className="input-field"
              >
                <option value="">使用服务器默认配置</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">收件人 (逗号分隔)</label>
            <input
              type="text"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
              className="input-field"
              placeholder="a@example.com, b@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">抄送 (可选)</label>
            <input
              type="text"
              value={ccInput}
              onChange={(e) => setCcInput(e.target.value)}
              className="input-field"
              placeholder="cc@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">密送 (可选)</label>
            <input
              type="text"
              value={bccInput}
              onChange={(e) => setBccInput(e.target.value)}
              className="input-field"
              placeholder="bcc@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">邮件主题</label>
            <input
              type="text"
              value={task.subject || ''}
              onChange={(e) => setTask({ ...task, subject: e.target.value })}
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
                  checked={task.body_type === 'plain'}
                  onChange={() => setTask({ ...task, body_type: 'plain' })}
                  className="text-pink-500"
                />
                <span className="text-sm text-gray-700">纯文本</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={task.body_type === 'html'}
                  onChange={() => setTask({ ...task, body_type: 'html' })}
                  className="text-pink-500"
                />
                <span className="text-sm text-gray-700">HTML</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">邮件正文</label>
            <textarea
              value={task.body || ''}
              onChange={(e) => setTask({ ...task, body: e.target.value })}
              className="input-field min-h-[200px] font-mono text-sm"
              placeholder={task.body_type === 'html' ? '<h1>Hello</h1><img src="cid:img1">' : '邮件正文...'}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">内嵌图片</label>
            <div className="space-y-2">
              {(task.inline_images || []).map((img, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="px-2 py-1 bg-gray-100 rounded">{img.cid}</span>
                  <span>-</span>
                  <span>{img.file_id}</span>
                  <button
                    onClick={() => setTask({
                      ...task,
                      inline_images: (task.inline_images || []).filter((_, i) => i !== idx),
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
                className="text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">附件</label>
            <div className="space-y-2">
              {(task.attachments || []).map((fileId, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                  <span>{fileId}</span>
                  <button
                    onClick={() => setTask({
                      ...task,
                      attachments: (task.attachments || []).filter((_, i) => i !== idx),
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
                className="text-sm"
              />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="font-medium text-gray-900">定时设置</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">调度类型</label>
            <select
              value={task.schedule?.type || 'cron'}
              onChange={(e) => setTask({
                ...task,
                schedule: { ...task.schedule!, type: e.target.value as any },
              })}
              className="input-field"
            >
              <option value="weekly">每周执行 (推荐)</option>
              <option value="cron">Cron 表达式</option>
              <option value="interval">间隔执行</option>
              <option value="once">单次执行</option>
            </select>
          </div>

          {task.schedule?.type === 'cron' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cron 表达式</label>
              <input
                type="text"
                value={task.schedule?.expr || ''}
                onChange={(e) => setTask({
                  ...task,
                  schedule: { ...task.schedule!, expr: e.target.value },
                })}
                className="input-field"
                placeholder="0 9 * * * (每天9点)"
              />
              <p className="text-xs text-gray-400 mt-1">格式: 分 时 日 月 周</p>
            </div>
          )}

          {task.schedule?.type === 'weekly' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">选择星期</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: '周一', value: 1 },
                    { label: '周二', value: 2 },
                    { label: '周三', value: 3 },
                    { label: '周四', value: 4 },
                    { label: '周五', value: 5 },
                    { label: '周六', value: 6 },
                    { label: '周日', value: 0 },
                  ].map((day) => (
                    <label key={day.value} className="flex items-center gap-2 p-2 border rounded-lg cursor-pointer hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={Array.isArray(task.schedule?.days) && task.schedule.days.includes(day.value)}
                        onChange={(e) => {
                          const currentDays = Array.isArray(task.schedule?.days) ? [...task.schedule.days] : [];
                          if (e.target.checked) {
                            currentDays.push(day.value);
                          } else {
                            const index = currentDays.indexOf(day.value);
                            if (index > -1) {
                              currentDays.splice(index, 1);
                            }
                          }
                          setTask({
                            ...task,
                            schedule: { ...task.schedule!, days: currentDays },
                          });
                        }}
                        className="rounded text-pink-500"
                      />
                      <span className="text-sm">{day.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">执行时间</label>
                <input
                  type="time"
                  value={task.schedule?.time || '09:00'}
                  onChange={(e) => setTask({
                    ...task,
                    schedule: { ...task.schedule!, time: e.target.value },
                  })}
                  className="input-field"
                />
              </div>
            </div>
          )}

          {task.schedule?.type === 'interval' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">天数</label>
                <input
                  type="number"
                  min="0"
                  value={task.schedule?.days || 0}
                  onChange={(e) => setTask({
                    ...task,
                    schedule: { ...task.schedule!, days: parseInt(e.target.value) },
                  })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">小时</label>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={task.schedule?.hours || 0}
                  onChange={(e) => setTask({
                    ...task,
                    schedule: { ...task.schedule!, hours: parseInt(e.target.value) },
                  })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">分钟</label>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={task.schedule?.minutes || 0}
                  onChange={(e) => setTask({
                    ...task,
                    schedule: { ...task.schedule!, minutes: parseInt(e.target.value) },
                  })}
                  className="input-field"
                />
              </div>
            </div>
          )}

          {task.schedule?.type === 'once' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">执行时间</label>
              <input
                type="datetime-local"
                value={task.schedule?.run_at ? new Date(task.schedule.run_at * 1000).toISOString().slice(0, 16) : ''}
                onChange={(e) => setTask({
                  ...task,
                  schedule: { ...task.schedule!, run_at: Math.floor(new Date(e.target.value).getTime() / 1000) },
                })}
                className="input-field"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">时区</label>
            <select
              value={task.schedule?.timezone || 'Asia/Shanghai'}
              onChange={(e) => setTask({
                ...task,
                schedule: { ...task.schedule!, timezone: e.target.value },
              })}
              className="input-field"
            >
              <option value="Asia/Shanghai">Asia/Shanghai</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary flex-1"
          >
            {saving ? '保存中...' : '保存'}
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

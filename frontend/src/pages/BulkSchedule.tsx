import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bulkApi, templateApi, uploadApi } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import type { Template, FileMeta } from '../api/types';

const DAY_MAP: Record<string, { label: string; offset: number }> = {
  mon: { label: '周一', offset: 0 },
  tue: { label: '周二', offset: 1 },
  wed: { label: '周三', offset: 2 },
  thu: { label: '周四', offset: 3 },
  fri: { label: '周五', offset: 4 },
  sat: { label: '周六', offset: 5 },
  sun: { label: '周日', offset: 6 },
};

interface DayBlock {
  id: string;
  dayKey: string;
  dayLabel: string;
  date: string;
  title: string;
  content: string;
  attachments: FileMeta[];
  weekOffset: number;
  templateId?: string;
}

export default function BulkSchedule() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { username, logout } = useAuth();

  const [form, setForm] = useState({
    start_date: '',
    send_time: '09:00',
    timezone: 'Asia/Shanghai',
    to: '',
    template_id: 'tpl_apple',
    use_random_template: false,
  });

  const [dayBlocks, setDayBlocks] = useState<DayBlock[]>([]);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [result, setResult] = useState<{ count: number; items: any[] } | null>(null);
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const tpls = await templateApi.getAll();
        console.log('Loaded templates:', tpls);
        setTemplates(tpls);
        if (tpls.length > 0) {
          setForm(prev => ({ ...prev, template_id: tpls[0].id }));
        }
      } catch (error) {
        console.error('Failed to load templates:', error);
      }
    };
    loadTemplates();
    
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    setForm(prev => ({
      ...prev,
      start_date: tomorrow.toISOString().split('T')[0],
    }));
    setCalendarYear(today.getFullYear());
    setCalendarMonth(today.getMonth());
  }, []);

  const getDateString = (baseDate: Date, dayKey: string, occurrence: number): string => {
    const dayInfo = DAY_MAP[dayKey];
    if (!dayInfo) return '';
    
    const base = new Date(baseDate);
    const baseDay = base.getDay();
    const targetDay = dayInfo.offset === 6 ? 0 : dayInfo.offset + 1;
    
    let daysUntilTarget = targetDay - baseDay;
    if (daysUntilTarget < 0) daysUntilTarget += 7;
    
    daysUntilTarget += occurrence * 7;
    
    base.setDate(base.getDate() + daysUntilTarget);
    return base.toISOString().split('T')[0];
  };

  const addDayBlock = (dayKey: string) => {
    const dayInfo = DAY_MAP[dayKey];
    if (!dayInfo) return;

    const sameDayBlocks = dayBlocks.filter(b => b.dayKey === dayKey);
    const occurrence = sameDayBlocks.length;
    
    const baseDate = new Date(form.start_date);
    const dateStr = getDateString(baseDate, dayKey, occurrence);
    
    const newBlock: DayBlock = {
      id: `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      dayKey,
      dayLabel: dayInfo.label,
      date: dateStr,
      title: '',
      content: '',
      attachments: [],
      weekOffset: occurrence,
      templateId: undefined,
    };
    
    setDayBlocks([...dayBlocks, newBlock]);
    setActiveBlockId(newBlock.id);
  };

  const addBlockByDate = (dateStr: string) => {
    const existingBlock = dayBlocks.find(b => b.date === dateStr);
    if (existingBlock) {
      setActiveBlockId(existingBlock.id);
      return;
    }

    const date = new Date(dateStr);
    const dayOfWeek = date.getDay();
    const dayKeyMap: Record<number, string> = {
      1: 'mon', 2: 'tue', 3: 'wed', 4: 'thu', 5: 'fri', 6: 'sat', 0: 'sun'
    };
    const dayKey = dayKeyMap[dayOfWeek];
    const dayInfo = DAY_MAP[dayKey];
    
    if (!dayInfo) return;

    const newBlock: DayBlock = {
      id: `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      dayKey,
      dayLabel: dayInfo.label,
      date: dateStr,
      title: '',
      content: '',
      attachments: [],
      weekOffset: 0,
      templateId: undefined,
    };
    
    setDayBlocks([...dayBlocks, newBlock]);
    setActiveBlockId(newBlock.id);
  };

  const removeBlockByDate = (dateStr: string) => {
    const block = dayBlocks.find(b => b.date === dateStr);
    if (block) {
      removeBlock(block.id);
    }
  };

  const updateBlock = (id: string, updates: Partial<DayBlock>) => {
    setDayBlocks(dayBlocks.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const removeBlock = (id: string) => {
    setDayBlocks(dayBlocks.filter(b => b.id !== id));
    if (activeBlockId === id) {
      setActiveBlockId(null);
    }
  };

  const handleFileUpload = async (blockId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const meta = await uploadApi.upload(file);
      const block = dayBlocks.find(b => b.id === blockId);
      if (block) {
        updateBlock(blockId, { attachments: [...block.attachments, meta] });
      }
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const removeAttachment = (blockId: string, fileId: string) => {
    const block = dayBlocks.find(b => b.id === blockId);
    if (block) {
      updateBlock(blockId, { attachments: block.attachments.filter(a => a.id !== fileId) });
    }
  };

  const generateEditorText = (): string => {
    const lines: string[] = [];
    
    for (const block of dayBlocks) {
      lines.push(`[[DAY:${block.dayKey}]]`);
      if (block.templateId) {
        lines.push(`[[TEMPLATE:${block.templateId}]]`);
      }
      lines.push(block.title);
      lines.push(block.content);
      for (const att of block.attachments) {
        lines.push(`[[ATTACH:${att.id}]]`);
      }
      lines.push('');
    }
    
    return lines.join('\n').trim();
  };

  const handleSubmit = async () => {
    if (!form.to || !form.template_id || dayBlocks.length === 0) {
      alert('请填写收件人、选择模板并添加至少一个日期块');
      return;
    }

    setLoading(true);
    try {
      const editorText = generateEditorText();
      const res = await bulkApi.commit({
        start_date: form.start_date,
        send_time: form.send_time,
        timezone: form.timezone,
        to: form.to.split(/[,;]/).map(e => e.trim()).filter(Boolean),
        template_id: form.template_id,
        editor_text: editorText,
      });
      setResult(res);
    } catch (error: any) {
      alert('提交失败: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const prevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear(calendarYear - 1);
    } else {
      setCalendarMonth(calendarMonth - 1);
    }
  };

  const nextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear(calendarYear + 1);
    } else {
      setCalendarMonth(calendarMonth + 1);
    }
  };

  const goToToday = () => {
    const today = new Date();
    setCalendarYear(today.getFullYear());
    setCalendarMonth(today.getMonth());
  };

  const handleContextMenu = (e: React.MouseEvent, dateStr: string) => {
    e.preventDefault();
    const block = dayBlocks.find(b => b.date === dateStr);
    if (block) {
      removeBlock(block.id);
    }
  };

  const renderCalendar = () => {
    const firstDay = new Date(calendarYear, calendarMonth, 1);
    const lastDay = new Date(calendarYear, calendarMonth + 1, 0);
    const startPadding = firstDay.getDay();
    
    const weeks: Date[][] = [];
    let currentWeek: Date[] = [];
    
    for (let i = 0; i < startPadding; i++) {
      currentWeek.push(new Date(calendarYear, calendarMonth, -startPadding + i + 1));
    }
    
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(calendarYear, calendarMonth, day);
      currentWeek.push(date);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        const lastDate = currentWeek[currentWeek.length - 1];
        const nextDate = new Date(lastDate);
        nextDate.setDate(nextDate.getDate() + 1);
        currentWeek.push(nextDate);
      }
      weeks.push(currentWeek);
    }
    
    const selectedDates = new Set(dayBlocks.map(b => b.date));
    const activeDate = dayBlocks.find(b => b.id === activeBlockId)?.date;
    
    const years = [];
    for (let y = calendarYear - 5; y <= calendarYear + 5; y++) {
      years.push(y);
    }

    const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
    
    return (
      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={prevMonth}
            className="p-1 rounded hover:bg-gray-100 text-gray-600"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <select
              value={calendarYear}
              onChange={(e) => setCalendarYear(parseInt(e.target.value))}
              className="text-sm border rounded px-2 py-1"
            >
              {years.map(y => (
                <option key={y} value={y}>{y}年</option>
              ))}
            </select>
            <select
              value={calendarMonth}
              onChange={(e) => setCalendarMonth(parseInt(e.target.value))}
              className="text-sm border rounded px-2 py-1"
            >
              {months.map((m, i) => (
                <option key={i} value={i}>{m}</option>
              ))}
            </select>
            <button
              onClick={goToToday}
              className="text-xs px-2 py-1 rounded"
              style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}
            >
              今天
            </button>
          </div>
          <button
            onClick={nextMonth}
            className="p-1 rounded hover:bg-gray-100 text-gray-600"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2">
          {['日', '一', '二', '三', '四', '五', '六'].map((d, i) => (
            <div key={i} className={`w-8 h-6 flex items-center justify-center ${i === 0 || i === 6 ? 'text-gray-400' : 'text-gray-400'}`}>{d}</div>
          ))}
        </div>
        <div className="space-y-1">
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="grid grid-cols-7 gap-1">
              {week.map((date, dayIdx) => {
                const dateStr = date.toISOString().split('T')[0];
                const isSelected = selectedDates.has(dateStr);
                const isActive = activeDate === dateStr;
                const isCurrentMonth = date.getMonth() === calendarMonth;
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                const isToday = dateStr === new Date().toISOString().split('T')[0];
                
                return (
                  <div
                    key={dayIdx}
                    className={`
                      w-8 h-8 flex items-center justify-center text-xs rounded-lg transition-all cursor-pointer relative
                      ${!isCurrentMonth ? 'text-gray-200' : isWeekend ? 'text-gray-500' : 'text-gray-700'}
                      ${isActive ? 'text-white font-bold shadow-md' : ''}
                      ${isSelected && !isActive ? 'text-gray-800 font-medium' : ''}
                      ${!isSelected && !isActive && isCurrentMonth ? 'hover:bg-gray-100 hover:text-gray-600' : ''}
                    `}
                    style={{
                      background: isActive ? 'var(--primary-dark)' : isSelected && !isActive ? 'var(--primary)' : 'transparent',
                      boxShadow: isActive ? 'var(--shadow-1)' : undefined,
                    }}
                    onClick={() => addBlockByDate(dateStr)}
                    onContextMenu={(e) => handleContextMenu(e, dateStr)}
                    title={isSelected ? '左键编辑，右键删除' : '点击添加'}
                  >
                    {date.getDate()}
                    {isSelected && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-white rounded-full"></span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ background: 'var(--primary)' }}></div>
            <span>已选</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ background: 'var(--primary-dark)' }}></div>
            <span>编辑中</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-400">左键添加 右键删除</span>
          </div>
        </div>
      </div>
    );
  };

  const getBlockTemplate = (block: DayBlock): Template | undefined => {
    if (form.use_random_template) {
      const idx = Math.floor(Math.random() * templates.length);
      return templates[idx];
    }
    if (block.templateId) {
      return templates.find(t => t.id === block.templateId);
    }
    return templates.find(t => t.id === form.template_id);
  };

  const renderPreview = () => {
    if (templates.length === 0) {
      return (
        <div className="card p-8 text-center text-gray-400">
          加载模板中...
        </div>
      );
    }

    if (dayBlocks.length === 0) {
      return (
        <div className="card p-8 text-center text-gray-400">
          添加日期块后显示预览
        </div>
      );
    }

    return dayBlocks.map((block) => {
      const template = getBlockTemplate(block);
      if (!template) return null;

      const vars = {
        date: block.date,
        weekday: block.dayLabel,
        title: block.title || '(无标题)',
        content: block.content || '(无内容)',
      };
      
      let subject = template.subject_tpl;
      let html = template.html_tpl;
      
      Object.entries(vars).forEach(([key, value]) => {
        const placeholder = `#${key}#`;
        subject = subject.replace(new RegExp(placeholder, 'g'), value);
        html = html.replace(new RegExp(placeholder, 'g'), value);
      });

      const isActive = activeBlockId === block.id;

      return (
        <div 
          key={block.id} 
          className={`card p-4 mb-3 transition-all cursor-pointer ${
            isActive 
              ? 'shadow-md' 
              : 'hover:shadow-md'
          }`}
          style={isActive ? { background: 'var(--primary-light)', borderColor: 'var(--primary)' } : undefined}
          onClick={() => setActiveBlockId(block.id)}
        >
          <div className="flex items-center gap-2 mb-2">
            <span 
              className="px-2 py-1 rounded-lg text-sm font-medium"
              style={{ background: isActive ? 'var(--primary-dark)' : 'var(--primary-light)', color: 'var(--text-primary)' }}
            >
              {block.dayLabel}
            </span>
            <span className="text-sm text-gray-500">{block.date}</span>
            {block.weekOffset > 0 && (
              <span className="text-xs text-gray-400">第{block.weekOffset + 1}周</span>
            )}
            {isActive && (
              <span className="text-xs font-medium" style={{ color: 'var(--primary-dark)' }}>● 编辑中</span>
            )}
            {form.use_random_template && (
              <span className="text-xs text-purple-500">🎲 随机模板</span>
            )}
            {block.templateId && !form.use_random_template && (
              <span className="text-xs text-blue-500">
                📝 {templates.find(t => t.id === block.templateId)?.name || '自定义模板'}
              </span>
            )}
          </div>
          <div className="text-sm font-medium text-gray-900 mb-1">{subject}</div>
          <div 
            className="text-sm text-gray-600 prose prose-sm max-w-none overflow-hidden"
            dangerouslySetInnerHTML={{ __html: html }}
          />
          {block.attachments.length > 0 && (
            <div className="flex gap-1 mt-2">
              {block.attachments.map(att => (
                <span key={att.id} className="text-xs text-blue-500">📎 {att.filename}</span>
              ))}
            </div>
          )}
        </div>
      );
    });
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
        <button onClick={() => navigate('/bulk')} className="nav-active">批量排期</button>
        <button onClick={() => navigate('/templates')} className="nav-inactive">模板管理</button>
        <button onClick={() => navigate('/queue')} className="nav-inactive">发送队列</button>
        <button onClick={() => navigate('/accounts')} className="nav-inactive">邮箱账号</button>
        <button onClick={() => navigate('/profile')} className="nav-inactive">用户设置</button>
        <button onClick={() => navigate('/docs')} className="nav-inactive">使用文档</button>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-4 page-enter">

        {result ? (
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">排期成功</h3>
            <p className="text-gray-600 mb-4">已创建 {result.count} 条发送任务</p>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {result.items.map((item, idx) => (
                <div key={item.id} className="flex items-center gap-2 text-sm">
                  <span className="text-gray-400">{idx + 1}.</span>
                  <span className="text-gray-600">{item.send_at}</span>
                  <span className="text-gray-900">{item.title}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => navigate('/queue')} className="btn-primary">查看队列</button>
              <button onClick={() => { setResult(null); setDayBlocks([]); setActiveBlockId(null); }} className="btn-secondary">继续添加</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-4 lg:max-h-[calc(100vh-150px)] lg:overflow-y-auto lg:pr-2">
              <div className="card p-6 space-y-4">
                <h3 className="font-medium text-gray-900">基本设置</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">开始日期</label>
                    <input
                      type="date"
                      value={form.start_date}
                      onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">发送时间</label>
                    <input
                      type="time"
                      value={form.send_time}
                      onChange={(e) => setForm({ ...form, send_time: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">收件人</label>
                    <input
                      type="text"
                      value={form.to}
                      onChange={(e) => setForm({ ...form, to: e.target.value })}
                      className="input-field"
                      placeholder="a@example.com"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">默认模板</label>
                    <select
                      value={form.template_id}
                      onChange={(e) => setForm({ ...form, template_id: e.target.value })}
                      className="input-field"
                      disabled={form.use_random_template}
                    >
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.use_random_template}
                        onChange={(e) => setForm({ ...form, use_random_template: e.target.checked })}
                        className="rounded"
                        style={{ accentColor: 'var(--primary)' }}
                      />
                      <span className="text-sm text-gray-700">🎲 使用随机模板（每天不同风格）</span>
                    </label>
                  </div>
                </div>
              </div>

              {renderCalendar()}

              <div className="card p-4">
                <h3 className="font-medium text-gray-900 mb-3">快速添加</h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(DAY_MAP).map(([key, info]) => (
                    <button
                      key={key}
                      onClick={() => addDayBlock(key)}
                      className="px-4 py-2 rounded-xl text-sm font-medium transition-colors"
                      style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}
                    >
                      + {info.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={loading || dayBlocks.length === 0}
                className="btn-primary w-full"
              >
                {loading ? '提交中...' : `提交排期 (${dayBlocks.length} 条)`}
              </button>
            </div>

            <div className="space-y-3 lg:max-h-[calc(100vh-150px)] lg:overflow-y-auto lg:pr-2">
              {dayBlocks.map((block) => {
                const isActive = activeBlockId === block.id;
                return (
                  <div 
                    key={block.id} 
                    className={`card p-4 transition-all ${isActive ? 'shadow-md' : ''}`}
                    style={isActive ? { background: 'var(--primary-light)', borderColor: 'var(--primary)' } : undefined}
                    onFocus={() => setActiveBlockId(block.id)}
                    onClick={() => setActiveBlockId(block.id)}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span 
                          className="px-3 py-1 rounded-lg text-sm font-medium"
                          style={{ background: isActive ? 'var(--primary-dark)' : 'var(--primary)', color: 'var(--text-primary)' }}
                        >
                          {block.dayLabel}
                        </span>
                        <span className="text-sm text-gray-600 font-medium">{block.date}</span>
                        {block.weekOffset > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-xs">
                            第{block.weekOffset + 1}周
                          </span>
                        )}
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); removeBlock(block.id); }}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    
                    <input
                      type="text"
                      value={block.title}
                      onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                      className="input-field mb-2"
                      style={isActive ? { borderColor: 'var(--primary)' } : undefined}
                      placeholder="标题"
                    />
                    
                    <textarea
                      value={block.content}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      className="input-field min-h-[80px] text-sm"
                      style={isActive ? { borderColor: 'var(--primary)' } : undefined}
                      placeholder="内容..."
                    />
                    
                    {!form.use_random_template && (
                      <div className="mt-2">
                        <select
                          value={block.templateId || ''}
                          onChange={(e) => updateBlock(block.id, { templateId: e.target.value || undefined })}
                          className="input-field text-sm"
                        >
                          <option value="">使用默认模板</option>
                          {templates.map((t) => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    
                    <div className="mt-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {block.attachments.map((att) => (
                          <span
                            key={att.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm bg-blue-100 text-blue-700 font-medium"
                          >
                            📎 {att.filename}
                            <button
                              onClick={(e) => { e.stopPropagation(); removeAttachment(block.id, att.id); }}
                              className="text-blue-400 hover:text-blue-600 ml-1"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                        <label className="px-4 py-2 rounded-xl text-sm font-medium bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 cursor-pointer shadow-sm">
                          📎 添加附件
                          <input
                            type="file"
                            onChange={(e) => handleFileUpload(block.id, e)}
                            disabled={loading}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {dayBlocks.length === 0 && (
                <div className="card p-8 text-center text-gray-400">
                  点击上方按钮添加日期块
                </div>
              )}
            </div>

            <div>
              <h3 className="font-medium text-gray-900 mb-3">实时预览</h3>
              <div className="lg:max-h-[calc(100vh-150px)] lg:overflow-y-auto lg:pr-2">
                {renderPreview()}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';

export default function Docs() {
  const navigate = useNavigate();
  const { username, logout } = useAuth();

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
        <button onClick={() => navigate('/accounts')} className="nav-inactive">邮箱账号</button>
        <button onClick={() => navigate('/profile')} className="nav-inactive">用户设置</button>
        <button onClick={() => navigate('/docs')} className="nav-active">使用文档</button>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-6 page-enter">
        <div className="space-y-6">
          <section className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}>1</span>
              邮箱账号配置
            </h3>
            <div className="space-y-3 text-gray-600">
              <p>在使用系统发送邮件之前，需要先配置邮箱账号：</p>
              <ol className="list-decimal list-inside space-y-2 ml-4">
                <li>点击导航栏的「邮箱账号」进入账号管理页面</li>
                <li>点击「新建账号」按钮</li>
                <li>填写邮箱信息：
                  <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
                    <li><strong>名称</strong>：账号的显示名称，如"我的QQ邮箱"</li>
                    <li><strong>SMTP用户</strong>：您的邮箱地址</li>
                    <li><strong>授权码</strong>：从邮箱服务商获取的授权码</li>
                  </ul>
                </li>
                <li>点击「测试」验证配置是否正确</li>
                <li>点击「保存」完成配置</li>
              </ol>
              <div className="mt-4 p-4 rounded-lg" style={{ background: 'var(--primary-light)' }}>
                <p className="text-sm" style={{ color: 'var(--text-primary)' }}><strong>提示：</strong>QQ邮箱需要在设置中开启SMTP服务并生成授权码，授权码不是邮箱密码。</p>
              </div>
            </div>
          </section>

          <section className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}>2</span>
              循环任务
            </h3>
            <div className="space-y-3 text-gray-600">
              <p>循环任务用于创建定期发送的邮件任务：</p>
              <ol className="list-decimal list-inside space-y-2 ml-4">
                <li>点击「新建任务」创建新任务</li>
                <li>填写任务基本信息：
                  <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
                    <li><strong>任务名称</strong>：便于识别的名称</li>
                    <li><strong>收件人</strong>：邮件接收地址</li>
                    <li><strong>主题/正文</strong>：邮件内容</li>
                  </ul>
                </li>
                <li>选择调度方式：
                  <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
                    <li><strong>每周日历</strong>：选择每周几发送，推荐使用</li>
                    <li><strong>Cron表达式</strong>：高级用户使用</li>
                    <li><strong>间隔执行</strong>：按固定间隔发送</li>
                    <li><strong>单次执行</strong>：只发送一次</li>
                  </ul>
                </li>
                <li>点击「保存」并启用任务</li>
              </ol>
            </div>
          </section>

          <section className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}>3</span>
              批量排期
            </h3>
            <div className="space-y-3 text-gray-600">
              <p>批量排期功能可以一次性安排多天的邮件发送：</p>
              <ol className="list-decimal list-inside space-y-2 ml-4">
                <li>在日历上点击日期添加任务块</li>
                <li>填写每个日期块的标题和内容</li>
                <li>选择邮件模板（支持随机模板）</li>
                <li>右侧实时预览邮件效果</li>
                <li>点击「提交排期」完成创建</li>
              </ol>
              <div className="mt-4 p-4 rounded-lg" style={{ background: 'var(--primary-light)' }}>
                <p className="text-sm" style={{ color: 'var(--text-primary)' }}><strong>快捷操作：</strong>左键点击日历添加任务，右键点击删除任务。</p>
              </div>
            </div>
          </section>

          <section className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}>4</span>
              模板管理
            </h3>
            <div className="space-y-3 text-gray-600">
              <p>系统提供多种精美邮件模板：</p>
              <ul className="list-disc list-inside ml-4 space-y-1">
                <li><strong>Apple 简约风格</strong>：居中标题、简洁分割线</li>
                <li><strong>活力彩色风格</strong>：紫色渐变背景、圆角卡片</li>
                <li><strong>极简商务风格</strong>：黑白配色、表格布局</li>
                <li><strong>自然清新风格</strong>：绿色渐变、植物图标</li>
                <li><strong>海洋蓝色风格</strong>：蓝色渐变、边框设计</li>
                <li><strong>国风山水风格</strong>：古朴米色、传统书法</li>
              </ul>
              <p className="mt-3">模板支持以下变量：</p>
              <div className="bg-gray-50 p-3 rounded-lg font-mono text-sm">
                #date# #weekday# #title# #content#
              </div>
            </div>
          </section>

          <section className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}>5</span>
              发送队列
            </h3>
            <div className="space-y-3 text-gray-600">
              <p>发送队列显示所有待发送和已发送的邮件：</p>
              <ul className="list-disc list-inside ml-4 space-y-1">
                <li><strong>待发送</strong>：等待发送的邮件</li>
                <li><strong>已发送</strong>：成功发送的邮件</li>
                <li><strong>失败</strong>：发送失败的邮件（显示错误原因）</li>
                <li><strong>已取消</strong>：用户取消的邮件</li>
              </ul>
              <p className="mt-3">可以对待发送的邮件进行取消操作。</p>
            </div>
          </section>

          <section className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}>6</span>
              常见问题
            </h3>
            <div className="space-y-4 text-gray-600">
              <div>
                <p className="font-medium text-gray-900">Q: 如何获取QQ邮箱授权码？</p>
                <p className="mt-1 ml-4">登录 mail.qq.com → 设置 → 账户 → 开启SMTP服务 → 生成授权码</p>
              </div>
              <div>
                <p className="font-medium text-gray-900">Q: 邮件发送失败怎么办？</p>
                <p className="mt-1 ml-4">检查邮箱账号配置是否正确，确认授权码有效，查看发送队列中的错误信息。</p>
              </div>
              <div>
                <p className="font-medium text-gray-900">Q: 如何修改已创建的任务？</p>
                <p className="mt-1 ml-4">在任务列表中点击「编辑」按钮，修改后保存即可。</p>
              </div>
              <div>
                <p className="font-medium text-gray-900">Q: 批量排期和循环任务有什么区别？</p>
                <p className="mt-1 ml-4">批量排期适合一次性安排多天不同的邮件内容；循环任务适合定期发送相同内容的邮件。</p>
              </div>
            </div>
          </section>

          <section className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: 'var(--primary-light)', color: 'var(--text-primary)' }}>7</span>
              关于
            </h3>
            <div className="space-y-4 text-gray-600">
              <div className="flex items-center gap-4">
                <div className="logo-icon">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">时序邮递员</h4>
                  <p className="text-sm text-gray-500">Time Postman</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">版本号</span>
                  <p className="font-medium text-gray-900">v1.0.0</p>
                </div>
                <div>
                  <span className="text-gray-500">作者</span>
                  <p className="font-medium text-gray-900">坚果</p>
                </div>
                <div>
                  <span className="text-gray-500">前端技术</span>
                  <p className="font-medium text-gray-900">React + TypeScript + Tailwind CSS</p>
                </div>
                <div>
                  <span className="text-gray-500">后端技术</span>
                  <p className="font-medium text-gray-900">Python + FastAPI</p>
                </div>
              </div>
              
              <div className="pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-500">
                  一款简洁优雅的邮件定时发送管理系统，支持循环任务、批量排期、模板管理等功能。
                </p>
              </div>
              
              <div className="p-4 rounded-lg" style={{ background: 'var(--primary-light)' }}>
                <p className="text-sm" style={{ color: 'var(--text-primary)' }}>
                  📧 感谢使用时序邮递员！如有问题或建议，欢迎反馈。
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

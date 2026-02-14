import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { taskApi } from '../api';
import type { Task, Run } from '../api/types';

function formatTime(timestamp: number) {
  return new Date(timestamp * 1000).toLocaleString('zh-CN');
}

export default function Runs() {
  const { id } = useParams();
  const [task, setTask] = useState<Task | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      Promise.all([
        taskApi.getById(id),
        taskApi.getRuns(id),
      ]).then(([taskData, runsData]) => {
        setTask(taskData);
        setRuns(runsData);
        setLoading(false);
      });
    }
  }, [id]);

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
          <div>
            <h1 className="text-lg font-semibold text-gray-900">执行记录</h1>
            {task && <p className="text-sm text-gray-500">{task.name}</p>}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-4 page-enter">
        {runs.length === 0 ? (
          <div className="card p-12 text-center">
            <span className="text-gray-400">-</span>
          </div>
        ) : (
          <div className="space-y-3">
            {runs.map((run) => (
              <div key={run.id} className="card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`badge ${run.status === 'success' ? 'badge-success' : 'badge-error'}`}>
                        {run.status === 'success' ? '成功' : '失败'}
                      </span>
                      <span className="text-sm text-gray-500">{formatTime(run.time)}</span>
                    </div>
                    {run.error && (
                      <pre className="text-xs text-red-500 mt-2 whitespace-pre-wrap bg-red-50 p-2 rounded-lg">
                        {run.error}
                      </pre>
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

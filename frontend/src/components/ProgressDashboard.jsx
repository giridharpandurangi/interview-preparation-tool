import React, { useEffect, useState } from 'react';
import { getStats } from '../services/api';

export default function ProgressDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => setError('Could not load stats'));
  }, []);

  if (error) return null;
  if (!stats) {
    return (
      <div className="stats-grid">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="stat-card" style={{ opacity: 0.4 }}>
            <div className="stat-value">—</div>
            <div className="stat-label">Loading…</div>
          </div>
        ))}
      </div>
    );
  }

  const items = [
    { icon: '🎯', value: stats.totalSessions ?? 0, label: 'Sessions' },
    { icon: '💬', value: stats.totalAnswers ?? 0, label: 'Answers Given' },
    {
      icon: '⭐',
      value: stats.averageScore != null ? stats.averageScore.toFixed(1) : '—',
      label: 'Avg Score / 10',
    },
    {
      icon: '💼',
      value: stats.mostPracticedRole ?? '—',
      label: 'Top Role',
      small: true,
    },
  ];

  return (
    <div className="stats-grid">
      {items.map((item) => (
        <div key={item.label} className="stat-card">
          <div className="stat-icon">{item.icon}</div>
          <div
            className="stat-value"
            style={item.small ? { fontSize: '1.1rem', wordBreak: 'break-word' } : {}}
          >
            {item.value}
          </div>
          <div className="stat-label">{item.label}</div>
        </div>
      ))}
    </div>
  );
}

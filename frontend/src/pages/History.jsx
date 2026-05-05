import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { getSessions, getScoreHistory } from '../services/api';
import SessionHistory from '../components/SessionHistory';
import LoadingSpinner from '../components/LoadingSpinner';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '10px 14px',
        fontSize: '0.85rem',
      }}
    >
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      <div style={{ color: '#60a5fa', fontWeight: 700 }}>
        Score: {payload[0].value.toFixed(1)} / 10
      </div>
    </div>
  );
}

export default function History() {
  const [sessions, setSessions] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [sessData, histData] = await Promise.all([getSessions(), getScoreHistory()]);
        setSessions(sessData);

        const chart = histData
          .filter((s) => s.average_score != null)
          .map((s, i) => ({
            name: `#${i + 1} ${s.job_title.slice(0, 14)}${s.job_title.length > 14 ? '…' : ''}`,
            score: parseFloat(s.average_score),
          }));
        setChartData(chart);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingSpinner message="Loading history…" />;

  return (
    <div className="page">
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ marginBottom: 8 }}>Session History</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Review your past interviews and track your improvement.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 24 }}>
          {error}
        </div>
      )}

      {chartData.length >= 2 && (
        <div className="card" style={{ marginBottom: 32 }}>
          <div className="section-header">
            <h2 className="section-title">Score Over Time</h2>
            <span className="badge badge-blue">{chartData.length} sessions</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
              />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={5} stroke="#ef4444" strokeDasharray="4 4" strokeOpacity={0.4} />
              <ReferenceLine y={8} stroke="#22c55e" strokeDasharray="4 4" strokeOpacity={0.4} />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#3b82f6"
                strokeWidth={2.5}
                dot={{ fill: '#3b82f6', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
          <div
            style={{
              display: 'flex',
              gap: 16,
              marginTop: 8,
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
            }}
          >
            <span style={{ color: '#22c55e' }}>— Great (8+)</span>
            <span style={{ color: '#ef4444' }}>— Needs work (&lt;5)</span>
          </div>
        </div>
      )}

      <div className="section-header">
        <h2 className="section-title">All Sessions</h2>
        <span className="text-sm text-muted">{sessions.length} total</span>
      </div>

      <SessionHistory sessions={sessions} />
    </div>
  );
}

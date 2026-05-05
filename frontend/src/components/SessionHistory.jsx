import React, { useState } from 'react';
import { getSessionById } from '../services/api';

function ScoreColor(score) {
  if (score >= 8) return '#22c55e';
  if (score >= 5) return '#f59e0b';
  return '#ef4444';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function QuestionDetail({ q }) {
  const [open, setOpen] = useState(false);
  const a = q.answer;

  return (
    <div
      style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        marginBottom: 8,
        overflow: 'hidden',
      }}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%',
          textAlign: 'left',
          padding: '12px 16px',
          background: 'none',
          border: 'none',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          fontSize: '0.875rem',
        }}
      >
        <span style={{ flex: 1 }}>{q.question_text}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {a ? (
            <span
              style={{
                fontWeight: 700,
                color: ScoreColor(a.score),
                fontSize: '0.875rem',
              }}
            >
              {a.score}/10
            </span>
          ) : (
            <span className="badge" style={{ background: 'var(--bg-card)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              Skipped
            </span>
          )}
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
            {open ? '▲' : '▼'}
          </span>
        </div>
      </button>

      {open && a && (
        <div style={{ padding: '0 16px 16px' }}>
          {a.feedback_good && (
            <div className="feedback-section feedback-good">
              <div className="feedback-title">✓ Strengths</div>
              <div className="feedback-text">{a.feedback_good}</div>
            </div>
          )}
          {a.feedback_missing && (
            <div className="feedback-section feedback-missing">
              <div className="feedback-title">✗ Could Improve</div>
              <div className="feedback-text">{a.feedback_missing}</div>
            </div>
          )}
          {a.ideal_answer && (
            <div className="feedback-section feedback-ideal">
              <div className="feedback-title">💡 Ideal Answer</div>
              <div className="feedback-text">{a.ideal_answer}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SessionCard({ session }) {
  const [expanded, setExpanded] = useState(false);
  const [questions, setQuestions] = useState(null);
  const [loading, setLoading] = useState(false);

  const toggle = async () => {
    if (!expanded && !questions) {
      setLoading(true);
      try {
        const data = await getSessionById(session.id);
        setQuestions(data.questions || []);
      } catch {
        setQuestions([]);
      } finally {
        setLoading(false);
      }
    }
    setExpanded((v) => !v);
  };

  const score = parseFloat(session.average_score);

  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <button
        onClick={toggle}
        style={{
          width: '100%',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
          color: 'inherit',
          padding: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontWeight: 600,
                fontSize: '1rem',
                marginBottom: 4,
                color: 'var(--text-primary)',
              }}
            >
              {session.job_title}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className={`badge badge-${session.experience_level === 'Junior' ? 'green' : session.experience_level === 'Senior' ? 'yellow' : 'blue'}`}>
                {session.experience_level}
              </span>
              <span className="text-sm text-muted">{formatDate(session.created_at)}</span>
              <span className="text-sm text-muted">
                {session.answered_questions}/{session.total_questions} answered
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {!isNaN(score) && (
              <div
                className="score-circle"
                style={{ borderColor: ScoreColor(score), color: ScoreColor(score) }}
              >
                <div className="score-number">{score.toFixed(1)}</div>
                <div className="score-denom">/ 10</div>
              </div>
            )}
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              {expanded ? '▲' : '▼'}
            </span>
          </div>
        </div>
      </button>

      {expanded && (
        <div style={{ marginTop: 20 }}>
          <div className="divider" style={{ margin: '0 0 16px' }} />
          {loading ? (
            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
              Loading questions…
            </div>
          ) : questions && questions.length > 0 ? (
            questions.map((q) => <QuestionDetail key={q.id} q={q} />)
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              No questions found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SessionHistory({ sessions }) {
  if (!sessions || sessions.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📋</div>
        <h3>No sessions yet</h3>
        <p>Complete your first interview practice to see it here.</p>
      </div>
    );
  }

  return (
    <div>
      {sessions.map((s) => (
        <SessionCard key={s.id} session={s} />
      ))}
    </div>
  );
}

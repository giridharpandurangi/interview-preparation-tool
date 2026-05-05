import React from 'react';
import { Link } from 'react-router-dom';
import ProgressDashboard from '../components/ProgressDashboard';

export default function Home() {
  return (
    <div className="page">
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: 100,
            padding: '6px 16px',
            marginBottom: 20,
            fontSize: '0.85rem',
            color: 'var(--accent-blue-light)',
            fontWeight: 600,
          }}
        >
          ✨ AI-Powered Interview Practice
        </div>
        <h1
          style={{
            fontSize: 'clamp(2rem, 5vw, 3rem)',
            fontWeight: 800,
            marginBottom: 16,
            lineHeight: 1.2,
            background: 'linear-gradient(135deg, #f1f5f9 30%, #60a5fa)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Practice Makes Perfect
        </h1>
        <p
          style={{
            fontSize: '1.125rem',
            color: 'var(--text-secondary)',
            maxWidth: 520,
            margin: '0 auto 32px',
            lineHeight: 1.7,
          }}
        >
          Get AI-generated interview questions tailored to your role and level.
          Receive instant feedback to sharpen your answers.
        </p>
        <Link to="/interview" className="btn btn-primary btn-lg">
          Start Practicing →
        </Link>
      </div>

      <div style={{ marginBottom: 48 }}>
        <div className="section-header">
          <h2 className="section-title">Your Progress</h2>
        </div>
        <ProgressDashboard />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 16,
        }}
      >
        {[
          {
            icon: '🎯',
            title: 'Tailored Questions',
            desc: 'Claude generates 10 questions matched to your job title, experience level, and tech stack.',
          },
          {
            icon: '📊',
            title: 'Instant Feedback',
            desc: 'Get a score out of 10, see your strengths, what you missed, and the ideal answer.',
          },
          {
            icon: '📈',
            title: 'Track Growth',
            desc: 'Review all past sessions and watch your scores improve over time.',
          },
        ].map((f) => (
          <div key={f.title} className="card">
            <div style={{ fontSize: '2rem', marginBottom: 12 }}>{f.icon}</div>
            <h3 style={{ marginBottom: 8 }}>{f.title}</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {f.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

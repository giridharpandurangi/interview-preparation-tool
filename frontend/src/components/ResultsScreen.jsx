import React, { useState } from 'react';
import { computeSessionAverage, getScoreColorClass } from '../utils/sessionUtils';

/**
 * ResultsScreen — rich session-complete screen.
 *
 * Props:
 *   session          — session object
 *   questions        — Array of question objects
 *   questionStatuses — Array<'answered' | 'skipped'> indexed by question position
 *   feedbacks        — Object keyed by question id, each value has score, feedback_good,
 *                      feedback_missing, ideal_answer
 *   onRestart        — () => void  — called by "Practice Again" button
 *   onRetrySkipped   — () => void  — called by "Retry Skipped Questions" button
 */
export default function ResultsScreen({
  session,
  questions,
  questionStatuses,
  feedbacks,
  onRestart,
  onRetrySkipped,
}) {
  const [expandedIndex, setExpandedIndex] = useState(null);

  const total = questions.length;
  const answeredCount = questionStatuses.filter((s) => s === 'answered').length;
  const skippedCount = questionStatuses.filter((s) => s === 'skipped').length;
  const hasSkipped = skippedCount > 0;

  const averageScore = computeSessionAverage(feedbacks, questionStatuses);

  // Color for the average score circle
  function avgColor(score) {
    if (score >= 8) return '#22c55e';
    if (score >= 5) return '#f59e0b';
    return '#ef4444';
  }

  const scoreColorMap = {
    green: '#22c55e',
    amber: '#f59e0b',
    red: '#ef4444',
  };

  const toggleExpand = (index) => {
    setExpandedIndex((prev) => (prev === index ? null : index));
  };

  return (
    <div className="page-sm" style={{ textAlign: 'center' }}>
      {/* Header */}
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>🎉</div>
      <h1 style={{ marginBottom: 8 }}>Session Complete!</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
        Great work. Here's how you did:
      </p>

      {/* Average score */}
      <div
        className="score-circle"
        style={{
          borderColor: avgColor(averageScore),
          color: avgColor(averageScore),
          width: 120,
          height: 120,
          margin: '0 auto 32px',
        }}
      >
        <div style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1 }}>
          {averageScore.toFixed(1)}
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/ 10 avg</div>
      </div>

      {/* Counts: answered / skipped / total */}
      <div
        className="stats-grid"
        style={{ maxWidth: 400, margin: '0 auto 32px', textAlign: 'left' }}
      >
        <div className="stat-card">
          <div className="stat-value">{answeredCount}</div>
          <div className="stat-label">Answered</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{skippedCount}</div>
          <div className="stat-label">Skipped</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{total}</div>
          <div className="stat-label">Total</div>
        </div>
      </div>

      {/* Per-question accordion breakdown */}
      <div
        style={{ maxWidth: 600, margin: '0 auto 32px', textAlign: 'left' }}
        data-testid="question-breakdown"
      >
        <h2 style={{ marginBottom: 16, fontSize: '1.1rem' }}>Question Breakdown</h2>
        {questions.map((question, index) => {
          const status = questionStatuses[index];
          const feedback = feedbacks[question.id];
          const isAnswered = status === 'answered';
          const isExpanded = expandedIndex === index;
          const scoreColorClass = isAnswered && feedback ? getScoreColorClass(feedback.score) : null;
          const scoreColor = scoreColorClass ? scoreColorMap[scoreColorClass] : null;

          return (
            <div
              key={question.id}
              className="card"
              style={{ marginBottom: 8, padding: 0, overflow: 'hidden' }}
              data-testid="question-entry"
            >
              {/* Accordion header — always visible */}
              <button
                onClick={() => toggleExpand(index)}
                style={{
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  textAlign: 'left',
                }}
                aria-expanded={isExpanded}
              >
                {/* Question number */}
                <span
                  style={{
                    minWidth: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: 'var(--bg-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {index + 1}
                </span>

                {/* Question text */}
                <span
                  style={{
                    flex: 1,
                    fontSize: '0.9rem',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: isExpanded ? 'normal' : 'nowrap',
                  }}
                >
                  {question.question_text}
                </span>

                {/* Status badge */}
                <span
                  className={`badge ${isAnswered ? 'badge-green' : 'badge-amber'}`}
                  style={{ flexShrink: 0 }}
                  data-testid="status-badge"
                >
                  {isAnswered ? '✓ Answered' : '— Skipped'}
                </span>

                {/* Score badge (answered only) */}
                {isAnswered && feedback && (
                  <span
                    style={{
                      flexShrink: 0,
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      color: scoreColor,
                      minWidth: 32,
                      textAlign: 'right',
                    }}
                    className={`score-badge score-${scoreColorClass}`}
                    data-testid="score-badge"
                  >
                    {feedback.score}/10
                  </span>
                )}

                {/* Expand chevron */}
                <span style={{ flexShrink: 0, color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  {isExpanded ? '▲' : '▼'}
                </span>
              </button>

              {/* Accordion body — expanded feedback */}
              {isExpanded && (
                <div style={{ padding: '0 16px 16px', borderTop: '1px solid var(--border)' }}>
                  {isAnswered && feedback ? (
                    <>
                      {feedback.feedback_good && (
                        <div className="feedback-section feedback-good" style={{ marginTop: 12 }}>
                          <div className="feedback-title">✓ What You Did Well</div>
                          <div className="feedback-text">{feedback.feedback_good}</div>
                        </div>
                      )}
                      {feedback.feedback_missing && (
                        <div className="feedback-section feedback-missing" style={{ marginTop: 8 }}>
                          <div className="feedback-title">✗ What Was Missing</div>
                          <div className="feedback-text">{feedback.feedback_missing}</div>
                        </div>
                      )}
                      {feedback.ideal_answer && (
                        <div className="feedback-section feedback-ideal" style={{ marginTop: 8 }}>
                          <div className="feedback-title">💡 Ideal Answer</div>
                          <div className="feedback-text">{feedback.ideal_answer}</div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p style={{ color: 'var(--text-muted)', marginTop: 12, fontSize: '0.9rem' }}>
                      This question was skipped — no feedback available.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        {hasSkipped && (
          <button className="btn btn-secondary btn-lg" onClick={onRetrySkipped}>
            Retry Skipped Questions
          </button>
        )}
        <button className="btn btn-primary btn-lg" onClick={onRestart}>
          Practice Again
        </button>
        <a href="/history" className="btn btn-secondary btn-lg">
          View History
        </a>
      </div>
    </div>
  );
}

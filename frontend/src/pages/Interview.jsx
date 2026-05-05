import React, { useState, useCallback, useEffect } from 'react';
import {
  createSession,
  generateQuestions,
  submitAnswer,
  completeSession,
} from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { computeSkipTarget, findNextUnanswered } from '../utils/sessionUtils';
import { useCountdownTimer } from '../hooks/useCountdownTimer';
import CountdownTimer from '../components/CountdownTimer';
import QuestionNavigator from '../components/QuestionNavigator';
import ResultsScreen from '../components/ResultsScreen';

const STEPS = { SETUP: 'setup', QUESTION: 'question', FEEDBACK: 'feedback', DONE: 'done' };

function ScoreColor(score) {
  if (score >= 8) return '#22c55e';
  if (score >= 5) return '#f59e0b';
  return '#ef4444';
}

// ─── Setup Form ───────────────────────────────────────────────────────────────
const PROVIDERS = [
  {
    id: 'gemini',
    name: 'Gemini',
    model: 'gemini-2.0-flash',
    logo: '✦',
    color: '#4285f4',
    bg: 'rgba(66, 133, 244, 0.08)',
    border: 'rgba(66, 133, 244, 0.25)',
  },
  {
    id: 'claude',
    name: 'Claude',
    model: 'claude-sonnet-4',
    logo: '◆',
    color: '#d4a27a',
    bg: 'rgba(212, 162, 122, 0.08)',
    border: 'rgba(212, 162, 122, 0.25)',
  },
];

function ProviderPicker({ value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: 4 }}>
      {PROVIDERS.map((p) => {
        const selected = value === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange(p.id)}
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: 'var(--radius-sm)',
              border: `2px solid ${selected ? p.color : 'var(--border)'}`,
              background: selected ? p.bg : 'var(--bg-secondary)',
              color: selected ? p.color : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              transition: 'all 0.15s ease',
              fontWeight: selected ? 700 : 500,
            }}
          >
            <span style={{ fontSize: '1.1rem' }}>{p.logo}</span>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>{p.name}</div>
              <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>{p.model}</div>
            </div>
            {selected && (
              <span style={{ marginLeft: 'auto', fontSize: '0.75rem' }}>✓</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function SetupForm({ onStart, loading, error }) {
  const [form, setForm] = useState({
    jobTitle: '',
    experienceLevel: 'Mid',
    skills: '',
    provider: 'gemini',
    timerDuration: null,
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setVal = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.jobTitle.trim()) return;
    onStart(form);
  };

  return (
    <div className="page-sm">
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ marginBottom: 8 }}>Start Interview Practice</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Tell us about the role and we'll generate 10 tailored questions.
        </p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">AI Provider</label>
            <ProviderPicker value={form.provider} onChange={setVal('provider')} />
            <span className="form-hint">
              {form.provider === 'gemini'
                ? 'Using Google Gemini 2.0 Flash — fast and free with your Pro plan.'
                : 'Using Anthropic Claude Sonnet 4 — requires API credits.'}
            </span>
          </div>

          <div className="divider" />

          <div className="form-group">
            <label className="form-label">Job Title *</label>
            <input
              className="form-input"
              value={form.jobTitle}
              onChange={set('jobTitle')}
              placeholder="e.g. Frontend Engineer, Product Manager, Data Scientist"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Experience Level *</label>
            <select
              className="form-select"
              value={form.experienceLevel}
              onChange={set('experienceLevel')}
            >
              <option>Junior</option>
              <option>Mid</option>
              <option>Senior</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Key Skills / Technologies (optional)</label>
            <input
              className="form-input"
              value={form.skills}
              onChange={set('skills')}
              placeholder="e.g. React, Node.js, PostgreSQL, AWS"
            />
            <span className="form-hint">Separate with commas. Helps tailor technical questions.</span>
          </div>

          <div className="form-group">
            <label className="form-label">Time Limit per Question</label>
            <select
              className="form-select"
              value={form.timerDuration === null ? '' : form.timerDuration}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  timerDuration: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
            >
              <option value="">None</option>
              <option value={60}>1 min</option>
              <option value={120}>2 min</option>
              <option value={180}>3 min</option>
              <option value={300}>5 min</option>
            </select>
            <span className="form-hint">
              Set a countdown timer per question to simulate real interview pressure.
            </span>
          </div>

          {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? (
              <>
                <div className="spinner" />
                Generating questions…
              </>
            ) : (
              'Generate My Questions →'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Question Panel ────────────────────────────────────────────────────────────
function QuestionPanel({ question, index, total, questionStatuses, onSubmit, onSkip, loading, error, initialAnswer, timerSlot }) {
  const [answerText, setAnswerText] = useState(initialAnswer || '');

  const handleSubmit = () => {
    onSubmit(answerText);
  };

  const handleSkip = () => {
    setAnswerText('');
    onSkip();
  };

  // Reset text when question changes (use initialAnswer if provided)
  React.useEffect(() => {
    setAnswerText(initialAnswer || '');
  }, [question.id, initialAnswer]);

  const dots = Array.from({ length: total }, (_, i) => {
    if (i === index) return 'current';
    const status = questionStatuses[i];
    if (status === 'answered') return 'answered';
    if (status === 'skipped') return 'skipped';
    return '';
  });

  return (
    <div className="page-sm">
      {timerSlot}

      <div className="question-counter">
        <span className="text-sm text-muted">
          Question {index + 1} of {total}
        </span>
        <div className="question-dots">
          {dots.map((cls, i) => (
            <div key={i} className={`question-dot${cls ? ' ' + cls : ''}`} />
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 4 }}>
        <span
          className={`badge ${question.question_type === 'technical' ? 'badge-blue' : 'badge-purple'}`}
        >
          {question.question_type === 'technical' ? '💻 Technical' : '🤝 Behavioral'}
        </span>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <p style={{ fontSize: '1.1rem', lineHeight: 1.7, fontWeight: 500 }}>
          {question.question_text}
        </p>
      </div>

      <div className="form-group">
        <label className="form-label">Your Answer</label>
        <textarea
          className="form-textarea"
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          placeholder="Type your answer here…"
          style={{ minHeight: 200 }}
        />
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div style={{ display: 'flex', gap: 12 }}>
        <button
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={loading || !answerText.trim()}
          style={{ flex: 1 }}
        >
          {loading ? (
            <>
              <div className="spinner" />
              Evaluating…
            </>
          ) : (
            'Submit & Get Feedback'
          )}
        </button>
        <button className="btn btn-secondary" onClick={handleSkip} disabled={loading}>
          Skip
        </button>
      </div>
    </div>
  );
}

// ─── Feedback Panel ────────────────────────────────────────────────────────────
export function FeedbackPanel({ question, feedback, isLast, onNext, onFinish, onRetry }) {
  const score = feedback.score;
  const color = ScoreColor(score);

  return (
    <div className="page-sm">
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', marginBottom: 24 }}>
        <div className="score-circle" style={{ borderColor: color, color }}>
          <div className="score-number">{score}</div>
          <div className="score-denom">/ 10</div>
        </div>
        <div>
          <h2 style={{ marginBottom: 4 }}>Feedback</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {question.question_text}
          </p>
        </div>
      </div>

      {feedback.feedback_good && (
        <div className="feedback-section feedback-good">
          <div className="feedback-title">✓ What You Did Well</div>
          <div className="feedback-text">{feedback.feedback_good}</div>
        </div>
      )}

      {feedback.feedback_missing && (
        <div className="feedback-section feedback-missing">
          <div className="feedback-title">✗ What Was Missing</div>
          <div className="feedback-text">{feedback.feedback_missing}</div>
        </div>
      )}

      {feedback.ideal_answer && (
        <div className="feedback-section feedback-ideal">
          <div className="feedback-title">💡 Ideal Answer</div>
          <div className="feedback-text">{feedback.ideal_answer}</div>
        </div>
      )}

      <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {isLast ? (
          <button className="btn btn-primary btn-full btn-lg" onClick={onFinish}>
            Finish & See Results
          </button>
        ) : (
          <button className="btn btn-primary btn-full" onClick={onNext}>
            Next Question →
          </button>
        )}
        <button className="btn btn-secondary btn-full" onClick={() => onRetry(feedback.answer_text)}>
          Retry Answer
        </button>
      </div>
    </div>
  );
}

// ─── Main Interview Page ───────────────────────────────────────────────────────
export default function Interview() {
  const [step, setStep] = useState(STEPS.SETUP);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);

  // Replaces answered[] boolean array and scores[] array
  const [questionStatuses, setQuestionStatuses] = useState([]); // Array<'unanswered' | 'answered' | 'skipped'>
  const [feedbacks, setFeedbacks] = useState({}); // { [questionId]: feedbackObject }

  const [retrySkippedMode, setRetrySkippedMode] = useState(false);
  const [retryAnswer, setRetryAnswer] = useState('');
  const [formData, setFormData] = useState(null);
  const [timerDuration, setTimerDuration] = useState(null);

  const timer = useCountdownTimer(timerDuration ?? 0);

  // Start/stop timer when entering or leaving STEPS.QUESTION
  useEffect(() => {
    if (step === STEPS.QUESTION && timerDuration != null) {
      timer.reset();
      timer.start();
    } else if (step !== STEPS.QUESTION) {
      timer.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, step, timerDuration]);

  // Auto-skip when timer reaches 0 while on a question
  useEffect(() => {
    if (timer.secondsRemaining === 0 && step === STEPS.QUESTION) {
      handleSkip();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.secondsRemaining, step]);

  const handleStart = useCallback(async (form) => {
    setError('');
    setLoading(true);
    try {
      const sess = await createSession({
        job_title: form.jobTitle,
        experience_level: form.experienceLevel,
        skills: form.skills,
      });

      const { questions: qs } = await generateQuestions({
        session_id: sess.id,
        job_title: form.jobTitle,
        experience_level: form.experienceLevel,
        skills: form.skills,
        provider: form.provider,
      });

      setSession(sess);
      setQuestions(qs);
      setQuestionStatuses(new Array(qs.length).fill('unanswered'));
      setFeedbacks({});
      setCurrentIdx(0);
      setFormData(form);
      setTimerDuration(form.timerDuration ?? null);
      setRetrySkippedMode(false);
      setRetryAnswer('');
      setStep(STEPS.QUESTION);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSubmitAnswer = useCallback(
    async (answerText) => {
      setError('');
      setLoading(true);
      timer.stop();
      const q = questions[currentIdx];
      try {
        const result = await submitAnswer({
          question_id: q.id,
          answer_text: answerText,
          job_title: formData.jobTitle,
          experience_level: formData.experienceLevel,
          provider: formData.provider,
        });
        // Store feedback keyed by question id
        setFeedbacks((prev) => ({ ...prev, [q.id]: result }));
        // Mark question as answered
        setQuestionStatuses((prev) => {
          const next = [...prev];
          next[currentIdx] = 'answered';
          return next;
        });
        setRetryAnswer('');
        setStep(STEPS.FEEDBACK);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [questions, currentIdx, formData, timer]
  );

  const handleSkip = useCallback(() => {
    setQuestionStatuses((prev) => {
      const next = [...prev];
      next[currentIdx] = 'skipped';
      const target = computeSkipTarget(next, currentIdx);
      if (target === 'DONE') {
        // Transition to done after state update
        setTimeout(() => setStep(STEPS.DONE), 0);
      } else {
        setCurrentIdx(target);
        setStep(STEPS.QUESTION);
      }
      return next;
    });
  }, [currentIdx]);

  const handleNext = useCallback(() => {
    // Use findNextUnanswered to advance to the next unanswered question
    const nextIdx = findNextUnanswered(questionStatuses, currentIdx);
    if (nextIdx === null) {
      handleFinish();
    } else {
      setCurrentIdx(nextIdx);
      setRetryAnswer('');
      setStep(STEPS.QUESTION);
    }
  }, [currentIdx, questionStatuses]);

  const handleNavigate = useCallback((index) => {
    setCurrentIdx(index);
    setRetryAnswer('');
    if (questionStatuses[index] === 'answered') {
      setStep(STEPS.FEEDBACK);
    } else {
      setStep(STEPS.QUESTION);
      if (questionStatuses[index] === 'skipped') {
        timer.reset();
        timer.start();
      }
    }
  }, [questionStatuses, timer]);

  const handleRetry = useCallback((previousAnswerText) => {
    setRetryAnswer(previousAnswerText);
    setStep(STEPS.QUESTION);
  }, []);

  const handleRetrySkipped = useCallback(() => {
    const firstSkippedIdx = questionStatuses.findIndex((s) => s === 'skipped');
    if (firstSkippedIdx === -1) return; // no-op if no skipped questions
    setRetrySkippedMode(true);
    setCurrentIdx(firstSkippedIdx);
    setRetryAnswer('');
    setStep(STEPS.QUESTION);
  }, [questionStatuses]);

  const handleFinish = useCallback(async () => {
    if (session) {
      try {
        await completeSession(session.id);
      } catch {
        // non-critical
      }
    }
    setStep(STEPS.DONE);
  }, [session]);

  const handleRestart = () => {
    setStep(STEPS.SETUP);
    setSession(null);
    setQuestions([]);
    setCurrentIdx(0);
    setQuestionStatuses([]);
    setFeedbacks({});
    setRetrySkippedMode(false);
    setRetryAnswer('');
    setFormData(null);
    setTimerDuration(null);
    setError('');
  };

  if (step === STEPS.SETUP) {
    return <SetupForm onStart={handleStart} loading={loading} error={error} />;
  }

  if (loading && step === STEPS.SETUP) {
    return <LoadingSpinner message="Generating your questions with AI…" />;
  }

  if (step === STEPS.QUESTION) {
    const q = questions[currentIdx];
    return (
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        <QuestionNavigator
          questions={questions}
          statuses={questionStatuses}
          currentIndex={currentIdx}
          onNavigate={handleNavigate}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <QuestionPanel
            key={q.id}
            question={q}
            index={currentIdx}
            total={questions.length}
            questionStatuses={questionStatuses}
            onSubmit={handleSubmitAnswer}
            onSkip={handleSkip}
            loading={loading}
            error={error}
            initialAnswer={retryAnswer}
            timerSlot={
              timerDuration != null ? (
                <CountdownTimer
                  secondsRemaining={timer.secondsRemaining}
                  totalSeconds={timerDuration}
                  isRunning={timer.isRunning}
                />
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  if (step === STEPS.FEEDBACK) {
    const q = questions[currentIdx];
    const currentFeedback = feedbacks[q.id];
    if (!currentFeedback) {
      return <LoadingSpinner message="Loading feedback…" />;
    }
    // Determine if there are any more unanswered questions
    const nextUnanswered = findNextUnanswered(questionStatuses, currentIdx);
    const isLast = nextUnanswered === null;
    return (
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        <QuestionNavigator
          questions={questions}
          statuses={questionStatuses}
          currentIndex={currentIdx}
          onNavigate={handleNavigate}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <FeedbackPanel
            question={q}
            feedback={currentFeedback}
            isLast={isLast}
            onNext={handleNext}
            onFinish={handleFinish}
            onRetry={handleRetry}
          />
        </div>
      </div>
    );
  }

  if (step === STEPS.DONE) {
    return (
      <ResultsScreen
        session={session}
        questions={questions}
        questionStatuses={questionStatuses}
        feedbacks={feedbacks}
        onRestart={handleRestart}
        onRetrySkipped={handleRetrySkipped}
      />
    );
  }

  return <LoadingSpinner message="Setting up your session…" />;
}

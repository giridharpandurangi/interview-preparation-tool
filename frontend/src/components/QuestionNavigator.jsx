import React from 'react';

// Status icon/label per status value
const STATUS_META = {
  current:    { icon: '▶', label: 'Current'    },
  answered:   { icon: '✓', label: 'Answered'   },
  skipped:    { icon: '–', label: 'Skipped'    },
  unanswered: { icon: '○', label: 'Unanswered' },
};

/**
 * QuestionNavigator
 *
 * Renders a vertical list of question-status buttons, one per question.
 * Clicking a button calls onNavigate(index).
 *
 * Props:
 *   questions    – Array<{ id, question_text, order_number }>
 *   statuses     – Array<'unanswered' | 'answered' | 'skipped' | 'current'>
 *   currentIndex – number  (index of the active question)
 *   onNavigate   – (index: number) => void
 */
export default function QuestionNavigator({ questions, statuses, currentIndex, onNavigate }) {
  if (!questions || questions.length === 0) return null;

  return (
    <nav className="question-navigator" aria-label="Question navigation">
      <div className="question-navigator__title">Questions</div>
      <ul className="question-navigator__list" role="list">
        {questions.map((question, index) => {
          // Determine effective status: override with 'current' for the active index
          const rawStatus = statuses?.[index] ?? 'unanswered';
          const isCurrent = index === currentIndex;
          const effectiveStatus = isCurrent ? 'current' : rawStatus;

          const meta = STATUS_META[effectiveStatus] ?? STATUS_META.unanswered;

          // Build CSS class list
          const statusClass = {
            current:    'nav-current',
            answered:   'nav-answered',
            skipped:    'nav-skipped',
            unanswered: 'nav-unanswered',
          }[effectiveStatus] ?? 'nav-unanswered';

          return (
            <li key={question.id ?? index} role="listitem">
              <button
                type="button"
                className={`question-navigator__btn ${statusClass}`}
                onClick={() => onNavigate(index)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Question ${index + 1}: ${meta.label}`}
                title={question.question_text}
              >
                <span className="question-navigator__number">{index + 1}</span>
                <span className="question-navigator__icon" aria-hidden="true">
                  {meta.icon}
                </span>
                <span className="question-navigator__status">{meta.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

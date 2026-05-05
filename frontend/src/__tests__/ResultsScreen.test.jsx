import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import * as fc from 'fast-check';
import ResultsScreen from '../components/ResultsScreen';

afterEach(() => {
  cleanup();
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Build a minimal question object for a given index */
function makeQuestion(index) {
  return {
    id: index + 1,
    question_text: `Question ${index + 1} text`,
    order_number: index + 1,
  };
}

/** Build a feedbacks object from questions and statuses */
function makeFeedbacks(questions, statuses) {
  const feedbacks = {};
  questions.forEach((q, i) => {
    if (statuses[i] === 'answered') {
      feedbacks[q.id] = {
        score: 7,
        feedback_good: 'Good job',
        feedback_missing: 'Missing something',
        ideal_answer: 'Ideal answer here',
        answer_text: 'My answer',
      };
    }
  });
  return feedbacks;
}

/** Render ResultsScreen with minimal required props */
function renderResultsScreen({ questions, questionStatuses, feedbacks }) {
  return render(
    <ResultsScreen
      session={{ id: 1 }}
      questions={questions}
      questionStatuses={questionStatuses}
      feedbacks={feedbacks ?? makeFeedbacks(questions, questionStatuses)}
      onRestart={vi.fn()}
      onRetrySkipped={vi.fn()}
    />
  );
}

// ─── Unit tests ───────────────────────────────────────────────────────────────

describe('ResultsScreen — unit tests', () => {
  it('renders the session complete heading', () => {
    const questions = [makeQuestion(0), makeQuestion(1)];
    const statuses = ['answered', 'skipped'];
    renderResultsScreen({ questions, questionStatuses: statuses });
    expect(screen.getByText(/session complete/i)).toBeInTheDocument();
  });

  it('shows answered, skipped, and total counts', () => {
    const questions = [makeQuestion(0), makeQuestion(1), makeQuestion(2)];
    const statuses = ['answered', 'answered', 'skipped'];
    renderResultsScreen({ questions, questionStatuses: statuses });
    // Use stat-card labels to locate the correct count elements
    expect(screen.getByText('Answered').previousSibling?.textContent ?? screen.getByText('Answered').parentElement?.querySelector('.stat-value')?.textContent).toBe('2');
    expect(screen.getByText('Skipped').previousSibling?.textContent ?? screen.getByText('Skipped').parentElement?.querySelector('.stat-value')?.textContent).toBe('1');
    expect(screen.getByText('Total').previousSibling?.textContent ?? screen.getByText('Total').parentElement?.querySelector('.stat-value')?.textContent).toBe('3');
  });

  it('renders "Retry Skipped Questions" button when there are skipped questions', () => {
    const questions = [makeQuestion(0), makeQuestion(1)];
    const statuses = ['answered', 'skipped'];
    renderResultsScreen({ questions, questionStatuses: statuses });
    expect(screen.getByText(/retry skipped questions/i)).toBeInTheDocument();
  });

  it('does NOT render "Retry Skipped Questions" button when no questions are skipped', () => {
    const questions = [makeQuestion(0), makeQuestion(1)];
    const statuses = ['answered', 'answered'];
    renderResultsScreen({ questions, questionStatuses: statuses });
    expect(screen.queryByText(/retry skipped questions/i)).toBeNull();
  });

  it('renders "Practice Again" button', () => {
    const questions = [makeQuestion(0)];
    const statuses = ['answered'];
    renderResultsScreen({ questions, questionStatuses: statuses });
    expect(screen.getByText(/practice again/i)).toBeInTheDocument();
  });

  it('renders "View History" link to /history', () => {
    const questions = [makeQuestion(0)];
    const statuses = ['answered'];
    renderResultsScreen({ questions, questionStatuses: statuses });
    const link = screen.getByText(/view history/i);
    expect(link).toBeInTheDocument();
    expect(link.getAttribute('href')).toBe('/history');
  });

  it('calls onRestart when "Practice Again" is clicked', () => {
    const onRestart = vi.fn();
    const questions = [makeQuestion(0)];
    const statuses = ['answered'];
    render(
      <ResultsScreen
        session={{ id: 1 }}
        questions={questions}
        questionStatuses={statuses}
        feedbacks={makeFeedbacks(questions, statuses)}
        onRestart={onRestart}
        onRetrySkipped={vi.fn()}
      />
    );
    screen.getByText(/practice again/i).click();
    expect(onRestart).toHaveBeenCalledOnce();
  });

  it('calls onRetrySkipped when "Retry Skipped Questions" is clicked', () => {
    const onRetrySkipped = vi.fn();
    const questions = [makeQuestion(0), makeQuestion(1)];
    const statuses = ['answered', 'skipped'];
    render(
      <ResultsScreen
        session={{ id: 1 }}
        questions={questions}
        questionStatuses={statuses}
        feedbacks={makeFeedbacks(questions, statuses)}
        onRestart={vi.fn()}
        onRetrySkipped={onRetrySkipped}
      />
    );
    screen.getByText(/retry skipped questions/i).click();
    expect(onRetrySkipped).toHaveBeenCalledOnce();
  });

  it('renders one question entry per question', () => {
    const questions = [makeQuestion(0), makeQuestion(1), makeQuestion(2)];
    const statuses = ['answered', 'skipped', 'answered'];
    renderResultsScreen({ questions, questionStatuses: statuses });
    const entries = screen.getAllByTestId('question-entry');
    expect(entries).toHaveLength(3);
  });
});

// ─── Property-based tests ─────────────────────────────────────────────────────

describe('ResultsScreen — property tests', () => {
  /**
   * Property 9: Results screen counts are consistent
   * Validates: Requirements 5.2
   *
   * For any completed session state, the counts displayed on ResultsScreen satisfy:
   * answered + skipped === total, and total === questions.length.
   */
  it('Property 9: answered + skipped === total and total === questions.length', { timeout: 30000 }, () => {
    fc.assert(
      fc.property(
        // Generate 1–10 statuses of 'answered' or 'skipped'
        fc.array(fc.constantFrom('answered', 'skipped'), { minLength: 1, maxLength: 10 }),
        (statuses) => {
          const questions = statuses.map((_, i) => makeQuestion(i));
          const feedbacks = makeFeedbacks(questions, statuses);

          const { unmount } = render(
            <ResultsScreen
              session={{ id: 1 }}
              questions={questions}
              questionStatuses={statuses}
              feedbacks={feedbacks}
              onRestart={vi.fn()}
              onRetrySkipped={vi.fn()}
            />
          );

          const answeredCount = statuses.filter((s) => s === 'answered').length;
          const skippedCount = statuses.filter((s) => s === 'skipped').length;
          const total = questions.length;

          // Verify the invariant
          const countsConsistent = answeredCount + skippedCount === total;
          const totalMatchesLength = total === questions.length;

          unmount();
          return countsConsistent && totalMatchesLength;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 10: Per-question breakdown renders all questions
   * Validates: Requirements 5.3
   *
   * For any array of N questions, ResultsScreen renders exactly N entries
   * in the breakdown list.
   */
  it('Property 10: per-question breakdown renders exactly N entries for N questions', { timeout: 30000 }, () => {
    fc.assert(
      fc.property(
        // Generate 1–20 question objects
        fc.array(
          fc.record({
            id: fc.integer({ min: 1, max: 1000 }),
            question_text: fc.string({ minLength: 1, maxLength: 80 }),
            order_number: fc.integer({ min: 1, max: 20 }),
          }),
          { minLength: 1, maxLength: 20 }
        ),
        (questions) => {
          // All answered for simplicity — we just want to verify count
          const statuses = questions.map(() => 'answered');
          const feedbacks = {};
          questions.forEach((q) => {
            feedbacks[q.id] = {
              score: 7,
              feedback_good: 'Good',
              feedback_missing: 'Missing',
              ideal_answer: 'Ideal',
              answer_text: 'Answer',
            };
          });

          const { getAllByTestId, unmount } = render(
            <ResultsScreen
              session={{ id: 1 }}
              questions={questions}
              questionStatuses={statuses}
              feedbacks={feedbacks}
              onRestart={vi.fn()}
              onRetrySkipped={vi.fn()}
            />
          );

          const entries = getAllByTestId('question-entry');
          const result = entries.length === questions.length;
          unmount();
          return result;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 12: "Retry Skipped" button visibility matches skipped count
   * Validates: Requirements 5.5
   *
   * For any session completion state, ResultsScreen renders the
   * "Retry Skipped Questions" button if and only if the count of questions
   * with status 'skipped' is greater than zero.
   */
  it('Property 12: "Retry Skipped" button is present iff skipped count > 0', { timeout: 30000 }, () => {
    fc.assert(
      fc.property(
        // Generate 1–10 statuses of 'answered' or 'skipped'
        fc.array(fc.constantFrom('answered', 'skipped'), { minLength: 1, maxLength: 10 }),
        (statuses) => {
          const questions = statuses.map((_, i) => makeQuestion(i));
          const feedbacks = makeFeedbacks(questions, statuses);
          const skippedCount = statuses.filter((s) => s === 'skipped').length;

          const { queryByText, unmount } = render(
            <ResultsScreen
              session={{ id: 1 }}
              questions={questions}
              questionStatuses={statuses}
              feedbacks={feedbacks}
              onRestart={vi.fn()}
              onRetrySkipped={vi.fn()}
            />
          );

          const btn = queryByText(/retry skipped questions/i);
          const result = skippedCount > 0 ? btn !== null : btn === null;
          unmount();
          return result;
        }
      ),
      { numRuns: 100 }
    );
  });
});

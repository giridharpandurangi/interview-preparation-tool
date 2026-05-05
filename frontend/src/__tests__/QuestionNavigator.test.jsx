import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import * as fc from 'fast-check';
import QuestionNavigator from '../components/QuestionNavigator';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_VALUES = ['unanswered', 'answered', 'skipped'];

/** Build a minimal question object for a given index */
function makeQuestion(index) {
  return { id: index + 1, question_text: `Question ${index + 1}`, order_number: index + 1 };
}

/** Build an array of N questions */
function makeQuestions(n) {
  return Array.from({ length: n }, (_, i) => makeQuestion(i));
}

/** Build a statuses array of length n filled with a given status */
function makeStatuses(n, status = 'unanswered') {
  return Array.from({ length: n }, () => status);
}

// ─── Unit tests ───────────────────────────────────────────────────────────────

describe('QuestionNavigator — unit tests', () => {
  it('renders nothing when questions array is empty', () => {
    const { container } = render(
      <QuestionNavigator questions={[]} statuses={[]} currentIndex={0} onNavigate={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when questions is null', () => {
    const { container } = render(
      <QuestionNavigator questions={null} statuses={[]} currentIndex={0} onNavigate={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders one button per question', () => {
    const questions = makeQuestions(5);
    const statuses = makeStatuses(5);
    render(
      <QuestionNavigator questions={questions} statuses={statuses} currentIndex={0} onNavigate={vi.fn()} />
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(5);
  });

  it('shows 1-based question numbers', () => {
    const questions = makeQuestions(3);
    const statuses = makeStatuses(3);
    render(
      <QuestionNavigator questions={questions} statuses={statuses} currentIndex={0} onNavigate={vi.fn()} />
    );
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('applies nav-current class to the button at currentIndex', () => {
    const questions = makeQuestions(3);
    const statuses = makeStatuses(3);
    render(
      <QuestionNavigator questions={questions} statuses={statuses} currentIndex={1} onNavigate={vi.fn()} />
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons[1]).toHaveClass('nav-current');
    expect(buttons[0]).not.toHaveClass('nav-current');
    expect(buttons[2]).not.toHaveClass('nav-current');
  });

  it('applies nav-answered class for answered questions', () => {
    const questions = makeQuestions(3);
    const statuses = ['answered', 'unanswered', 'unanswered'];
    render(
      <QuestionNavigator questions={questions} statuses={statuses} currentIndex={1} onNavigate={vi.fn()} />
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons[0]).toHaveClass('nav-answered');
  });

  it('applies nav-skipped class for skipped questions', () => {
    const questions = makeQuestions(3);
    const statuses = ['skipped', 'unanswered', 'unanswered'];
    render(
      <QuestionNavigator questions={questions} statuses={statuses} currentIndex={1} onNavigate={vi.fn()} />
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons[0]).toHaveClass('nav-skipped');
  });

  it('applies nav-unanswered class for unanswered questions', () => {
    const questions = makeQuestions(3);
    const statuses = makeStatuses(3, 'unanswered');
    render(
      <QuestionNavigator questions={questions} statuses={statuses} currentIndex={1} onNavigate={vi.fn()} />
    );
    const buttons = screen.getAllByRole('button');
    // index 0 and 2 are unanswered (index 1 is current)
    expect(buttons[0]).toHaveClass('nav-unanswered');
    expect(buttons[2]).toHaveClass('nav-unanswered');
  });

  it('calls onNavigate with the correct index when a button is clicked', () => {
    const onNavigate = vi.fn();
    const questions = makeQuestions(4);
    const statuses = makeStatuses(4);
    render(
      <QuestionNavigator questions={questions} statuses={statuses} currentIndex={0} onNavigate={onNavigate} />
    );
    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[2]);
    expect(onNavigate).toHaveBeenCalledWith(2);
  });

  it('marks the current button with aria-current="step"', () => {
    const questions = makeQuestions(3);
    const statuses = makeStatuses(3);
    render(
      <QuestionNavigator questions={questions} statuses={statuses} currentIndex={2} onNavigate={vi.fn()} />
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons[2]).toHaveAttribute('aria-current', 'step');
    expect(buttons[0]).not.toHaveAttribute('aria-current');
    expect(buttons[1]).not.toHaveAttribute('aria-current');
  });
});

// ─── Property-based tests ─────────────────────────────────────────────────────

describe('QuestionNavigator — property tests', () => {
  /**
   * Property 3: QuestionNavigator renders exactly one entry per question
   * Validates: Requirements 2.1, 2.3
   */
  it('Property 3: renders exactly one button per question for any array of 1–20 questions', () => {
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
        // Generate a valid currentIndex within bounds
        fc.nat(),
        (questions, rawIdx) => {
          const currentIndex = rawIdx % questions.length;
          const statuses = questions.map(() =>
            STATUS_VALUES[Math.floor(Math.random() * STATUS_VALUES.length)]
          );
          const onNavigate = vi.fn();

          const { getAllByRole, unmount } = render(
            <QuestionNavigator
              questions={questions}
              statuses={statuses}
              currentIndex={currentIndex}
              onNavigate={onNavigate}
            />
          );

          const buttons = getAllByRole('button');
          const result = buttons.length === questions.length;
          unmount();
          return result;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 3 (click handler): clicking entry at index i calls onNavigate(i)
   * Validates: Requirements 2.1, 2.3
   */
  it('Property 3 (click): clicking button at index i calls onNavigate(i)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1, max: 1000 }),
            question_text: fc.string({ minLength: 1, maxLength: 80 }),
            order_number: fc.integer({ min: 1, max: 20 }),
          }),
          { minLength: 1, maxLength: 20 }
        ),
        fc.nat(),
        (questions, rawIdx) => {
          const clickIdx = rawIdx % questions.length;
          const currentIndex = 0;
          const statuses = questions.map(() => 'unanswered');
          const onNavigate = vi.fn();

          const { getAllByRole, unmount } = render(
            <QuestionNavigator
              questions={questions}
              statuses={statuses}
              currentIndex={currentIndex}
              onNavigate={onNavigate}
            />
          );

          const buttons = getAllByRole('button');
          fireEvent.click(buttons[clickIdx]);

          const result = onNavigate.mock.calls.length === 1 &&
            onNavigate.mock.calls[0][0] === clickIdx;
          unmount();
          return result;
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 4: QuestionNavigator status-to-style mapping is injective
   * Each of the four status values produces a unique CSS class not shared by any other status.
   * Validates: Requirements 2.2, 3.5
   */
  it('Property 4: each status value maps to a unique CSS class', () => {
    const allStatuses = ['unanswered', 'answered', 'skipped', 'current'];
    const expectedClasses = {
      current:    'nav-current',
      answered:   'nav-answered',
      skipped:    'nav-skipped',
      unanswered: 'nav-unanswered',
    };

    fc.assert(
      fc.property(
        // Pick one of the four statuses
        fc.constantFrom(...allStatuses),
        (targetStatus) => {
          // Build 4 questions, each with a distinct status
          const questions = makeQuestions(4);
          // Assign each question a different status; put targetStatus at index 0
          const otherStatuses = allStatuses.filter((s) => s !== targetStatus);
          // For 'current' we use currentIndex; for others we set the statuses array
          const statuses = [
            targetStatus === 'current' ? 'unanswered' : targetStatus,
            otherStatuses[0] === 'current' ? 'unanswered' : otherStatuses[0],
            otherStatuses[1] === 'current' ? 'unanswered' : otherStatuses[1],
            otherStatuses[2] === 'current' ? 'unanswered' : otherStatuses[2],
          ];
          // currentIndex drives the 'current' class
          const currentIndex = targetStatus === 'current' ? 0
            : otherStatuses.indexOf('current') !== -1 ? otherStatuses.indexOf('current') + 1
            : 99; // no current in view

          const { getAllByRole, unmount } = render(
            <QuestionNavigator
              questions={questions}
              statuses={statuses}
              currentIndex={currentIndex}
              onNavigate={vi.fn()}
            />
          );

          const buttons = getAllByRole('button');
          const targetBtn = buttons[0];
          const targetClass = expectedClasses[targetStatus];

          // The target button must have its expected class
          const hasCorrectClass = targetBtn.classList.contains(targetClass);

          // No other button should have the same class
          const otherButtonsHaveClass = buttons
            .slice(1)
            .some((btn) => btn.classList.contains(targetClass));

          unmount();
          return hasCorrectClass && !otherButtonsHaveClass;
        }
      ),
      { numRuns: 100 }
    );
  });
});

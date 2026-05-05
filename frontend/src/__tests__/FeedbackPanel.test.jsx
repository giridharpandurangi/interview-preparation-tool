import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import * as fc from 'fast-check';
import { FeedbackPanel } from '../pages/Interview.jsx';

afterEach(() => {
  cleanup();
});

describe('FeedbackPanel', () => {
  /**
   * Property 7: Retry Answer button is always present in FeedbackPanel
   * Validates: Requirements 4.1, 4.2
   *
   * For any feedback object with a score in [1, 10], FeedbackPanel renders
   * a "Retry Answer" button regardless of the score value.
   */
  it('Property 7: Retry Answer button is always present regardless of score', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }),
        fc.boolean(),
        (score, isLast) => {
          const feedback = {
            score,
            feedback_good: 'Good job',
            feedback_missing: 'Missing something',
            ideal_answer: 'Ideal answer here',
            answer_text: 'My previous answer',
          };
          const question = { question_text: 'Tell me about yourself' };
          const onRetry = vi.fn();
          const onNext = vi.fn();
          const onFinish = vi.fn();

          const { getByText } = render(
            <FeedbackPanel
              question={question}
              feedback={feedback}
              isLast={isLast}
              onNext={onNext}
              onFinish={onFinish}
              onRetry={onRetry}
            />
          );

          // Retry Answer button must always be present
          const retryBtn = getByText(/retry answer/i);
          const result = retryBtn !== null;
          cleanup();
          return result;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('calls onRetry with feedback.answer_text when Retry Answer is clicked', () => {
    const feedback = {
      score: 6,
      feedback_good: '',
      feedback_missing: '',
      ideal_answer: '',
      answer_text: 'My previous answer text',
    };
    const question = { question_text: 'Describe a challenge' };
    const onRetry = vi.fn();

    const { getByText } = render(
      <FeedbackPanel
        question={question}
        feedback={feedback}
        isLast={false}
        onNext={vi.fn()}
        onFinish={vi.fn()}
        onRetry={onRetry}
      />
    );

    getByText(/retry answer/i).click();
    expect(onRetry).toHaveBeenCalledWith('My previous answer text');
  });

  it('shows Next Question button when not last', () => {
    const feedback = { score: 5, feedback_good: '', feedback_missing: '', ideal_answer: '', answer_text: '' };
    const { getByText } = render(
      <FeedbackPanel
        question={{ question_text: 'Q' }}
        feedback={feedback}
        isLast={false}
        onNext={vi.fn()}
        onFinish={vi.fn()}
        onRetry={vi.fn()}
      />
    );
    expect(getByText(/next question/i)).toBeTruthy();
  });

  it('shows Finish button when last', () => {
    const feedback = { score: 9, feedback_good: '', feedback_missing: '', ideal_answer: '', answer_text: '' };
    const { getByText } = render(
      <FeedbackPanel
        question={{ question_text: 'Q' }}
        feedback={feedback}
        isLast={true}
        onNext={vi.fn()}
        onFinish={vi.fn()}
        onRetry={vi.fn()}
      />
    );
    expect(getByText(/finish/i)).toBeTruthy();
  });
});

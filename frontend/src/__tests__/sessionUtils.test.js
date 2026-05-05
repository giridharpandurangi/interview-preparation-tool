import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  getScoreColorClass,
  computeSessionAverage,
  computeSkipTarget,
  findNextUnanswered,
} from '../utils/sessionUtils';

// ---------------------------------------------------------------------------
// Property 5: Skip advances to the next unanswered question
// Validates: Requirements 3.1, 3.2
// ---------------------------------------------------------------------------
describe('computeSkipTarget — Property 5', () => {
  it('returns the lowest index j > currentIdx where status is unanswered, or DONE if none', () => {
    fc.assert(
      fc.property(
        // Generate a non-empty status array
        fc.array(
          fc.constantFrom('unanswered', 'answered', 'skipped'),
          { minLength: 1, maxLength: 20 }
        ),
        // Generate a valid currentIdx within the array bounds
        fc.integer({ min: 0 }).chain((offset) =>
          fc.record({
            statuses: fc.constant(undefined), // placeholder; we use the outer array
            currentIdx: fc.constant(offset),
          })
        ),
        (statuses, { currentIdx }) => {
          // Clamp currentIdx to a valid index
          const idx = currentIdx % statuses.length;

          const result = computeSkipTarget(statuses, idx);

          // Find the expected next unanswered index manually
          const nextUnanswered = statuses.findIndex(
            (s, i) => i > idx && s === 'unanswered'
          );

          if (nextUnanswered === -1) {
            // No unanswered question after idx → must return 'DONE'
            return result === 'DONE';
          } else {
            // Must return the exact index of the next unanswered question
            return result === nextUnanswered;
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it('result index is strictly greater than currentIdx when not DONE', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.constantFrom('unanswered', 'answered', 'skipped'),
          { minLength: 2, maxLength: 20 }
        ),
        fc.integer({ min: 0, max: 18 }),
        (statuses, rawIdx) => {
          const idx = rawIdx % statuses.length;
          const result = computeSkipTarget(statuses, idx);

          if (result === 'DONE') return true; // vacuously true
          return result > idx;
        }
      ),
      { numRuns: 200 }
    );
  });

  it('result index points to an unanswered question when not DONE', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.constantFrom('unanswered', 'answered', 'skipped'),
          { minLength: 1, maxLength: 20 }
        ),
        fc.integer({ min: 0, max: 19 }),
        (statuses, rawIdx) => {
          const idx = rawIdx % statuses.length;
          const result = computeSkipTarget(statuses, idx);

          if (result === 'DONE') return true;
          return statuses[result] === 'unanswered';
        }
      ),
      { numRuns: 200 }
    );
  });

  it('returns DONE when all questions after currentIdx are answered or skipped', () => {
    fc.assert(
      fc.property(
        // Build a statuses array where nothing after idx is 'unanswered'
        fc.integer({ min: 1, max: 10 }).chain((len) =>
          fc.record({
            prefix: fc.array(
              fc.constantFrom('unanswered', 'answered', 'skipped'),
              { minLength: 0, maxLength: len }
            ),
            suffix: fc.array(
              fc.constantFrom('answered', 'skipped'), // no 'unanswered' here
              { minLength: 1, maxLength: len }
            ),
          })
        ),
        ({ prefix, suffix }) => {
          const statuses = [...prefix, ...suffix];
          const idx = prefix.length - 1; // last index of the prefix (or -1 if empty)
          const safeIdx = Math.max(0, idx);

          const result = computeSkipTarget(statuses, safeIdx);

          // If prefix is empty, currentIdx is 0 which is inside suffix — check manually
          const nextUnanswered = statuses.findIndex(
            (s, i) => i > safeIdx && s === 'unanswered'
          );
          return nextUnanswered === -1 ? result === 'DONE' : result === nextUnanswered;
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 8: Session results use the most recent score per question
// Validates: Requirements 4.6, 5.1
// ---------------------------------------------------------------------------
describe('computeSessionAverage — Property 8', () => {
  it('equals the arithmetic mean of scores for all answered questions', () => {
    fc.assert(
      fc.property(
        // Generate 1–10 integer scores
        fc.array(fc.integer({ min: 1, max: 10 }), { minLength: 1, maxLength: 10 }),
        (scores) => {
          // Build feedbacks keyed by index (matching Object.values order)
          const feedbacks = Object.fromEntries(
            scores.map((score, i) => [i, { score }])
          );
          // All questions are 'answered'
          const questionStatuses = scores.map(() => 'answered');

          const avg = computeSessionAverage(feedbacks, questionStatuses);
          const expected =
            scores.reduce((sum, s) => sum + s, 0) / scores.length;

          return Math.abs(avg - expected) < 0.0001;
        }
      ),
      { numRuns: 200 }
    );
  });

  it('ignores skipped and unanswered questions when computing the average', () => {
    fc.assert(
      fc.property(
        // Mix of answered scores and non-answered placeholders
        fc.array(
          fc.record({
            score: fc.integer({ min: 1, max: 10 }),
            status: fc.constantFrom('answered', 'skipped', 'unanswered'),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (entries) => {
          const feedbacks = Object.fromEntries(
            entries.map(({ score }, i) => [i, { score }])
          );
          const questionStatuses = entries.map(({ status }) => status);

          const avg = computeSessionAverage(feedbacks, questionStatuses);

          const answeredScores = entries
            .filter(({ status }) => status === 'answered')
            .map(({ score }) => score);

          if (answeredScores.length === 0) {
            return avg === 0;
          }

          const expected =
            answeredScores.reduce((sum, s) => sum + s, 0) / answeredScores.length;
          return Math.abs(avg - expected) < 0.0001;
        }
      ),
      { numRuns: 200 }
    );
  });

  it('returns 0 when there are no answered questions', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.constantFrom('skipped', 'unanswered'),
          { minLength: 1, maxLength: 10 }
        ),
        (questionStatuses) => {
          const feedbacks = Object.fromEntries(
            questionStatuses.map((_, i) => [i, { score: 5 }])
          );
          return computeSessionAverage(feedbacks, questionStatuses) === 0;
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 11: Score color classification is correct and exhaustive
// Validates: Requirements 5.6
// ---------------------------------------------------------------------------
describe('getScoreColorClass — Property 11', () => {
  it('returns green for scores >= 8, amber for 5–7, red for < 5', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }),
        (score) => {
          const cls = getScoreColorClass(score);
          if (score >= 8) return cls === 'green';
          if (score >= 5) return cls === 'amber';
          return cls === 'red';
        }
      ),
      { numRuns: 100 }
    );
  });

  it('produces exactly one of the three valid class values for any score', () => {
    const validClasses = new Set(['green', 'amber', 'red']);
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }),
        (score) => validClasses.has(getScoreColorClass(score))
      ),
      { numRuns: 100 }
    );
  });

  it('ranges are mutually exclusive — no score maps to more than one class', () => {
    // Verify boundary values explicitly via property
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }),
        (score) => {
          const cls = getScoreColorClass(score);
          const isGreen = cls === 'green';
          const isAmber = cls === 'amber';
          const isRed = cls === 'red';
          // Exactly one must be true
          return [isGreen, isAmber, isRed].filter(Boolean).length === 1;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Boundary spot-checks as concrete examples
  it('correctly classifies boundary scores', () => {
    expect(getScoreColorClass(4)).toBe('red');
    expect(getScoreColorClass(5)).toBe('amber');
    expect(getScoreColorClass(7)).toBe('amber');
    expect(getScoreColorClass(8)).toBe('green');
    expect(getScoreColorClass(10)).toBe('green');
    expect(getScoreColorClass(1)).toBe('red');
  });
});

// ---------------------------------------------------------------------------
// Additional: findNextUnanswered edge cases
// ---------------------------------------------------------------------------
describe('findNextUnanswered', () => {
  it('returns null when no unanswered question exists after currentIdx', () => {
    expect(findNextUnanswered(['answered', 'skipped', 'answered'], 0)).toBeNull();
  });

  it('returns null when currentIdx is the last element', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.constantFrom('unanswered', 'answered', 'skipped'),
          { minLength: 1, maxLength: 10 }
        ),
        (statuses) => {
          const lastIdx = statuses.length - 1;
          return findNextUnanswered(statuses, lastIdx) === null;
        }
      ),
      { numRuns: 100 }
    );
  });
});

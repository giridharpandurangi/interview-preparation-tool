/**
 * Returns a CSS color class based on a score value.
 * @param {number} score
 * @returns {'green' | 'amber' | 'red'}
 */
export function getScoreColorClass(score) {
  if (score >= 8) return 'green';
  if (score >= 5) return 'amber';
  return 'red';
}

/**
 * Computes the arithmetic mean of scores for answered questions.
 *
 * @param {Object} feedbacks - Plain object keyed by question id, each value has a `score` property.
 * @param {Array<'unanswered' | 'answered' | 'skipped'>} questionStatuses - Status per question position.
 * @returns {number} Arithmetic mean of scores for answered questions, or 0 if none.
 */
export function computeSessionAverage(feedbacks, questionStatuses) {
  const answeredIndices = questionStatuses
    .map((status, i) => ({ status, i }))
    .filter(({ status }) => status === 'answered');

  if (answeredIndices.length === 0) return 0;

  const feedbackValues = Object.values(feedbacks);
  const answeredScores = answeredIndices
    .map(({ i }) => feedbackValues[i])
    .filter((fb) => fb !== undefined && fb !== null)
    .map((fb) => fb.score);

  if (answeredScores.length === 0) return 0;

  const sum = answeredScores.reduce((acc, score) => acc + score, 0);
  return sum / answeredScores.length;
}

/**
 * Finds the lowest index j > currentIdx where statuses[j] === 'unanswered'.
 * @param {Array<string>} statuses
 * @param {number} currentIdx
 * @returns {number | null} The next unanswered index, or null if none exists.
 */
export function findNextUnanswered(statuses, currentIdx) {
  for (let j = currentIdx + 1; j < statuses.length; j++) {
    if (statuses[j] === 'unanswered') return j;
  }
  return null;
}

/**
 * Same as findNextUnanswered but returns 'DONE' instead of null when no unanswered question exists.
 * @param {Array<string>} statuses
 * @param {number} currentIdx
 * @returns {number | 'DONE'}
 */
export function computeSkipTarget(statuses, currentIdx) {
  const next = findNextUnanswered(statuses, currentIdx);
  return next === null ? 'DONE' : next;
}

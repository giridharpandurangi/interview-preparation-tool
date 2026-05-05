/**
 * Returns the color state for the countdown timer based on remaining seconds.
 * @param {number} secondsRemaining
 * @returns {'neutral' | 'warning' | 'critical'}
 */
export function getTimerColorState(secondsRemaining) {
  if (secondsRemaining <= 10) return 'critical';
  if (secondsRemaining <= 30) return 'warning';
  return 'neutral';
}

/**
 * Formats a total number of seconds into a "MM:SS" string.
 * @param {number} totalSeconds
 * @returns {string} e.g. "02:45"
 */
export function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

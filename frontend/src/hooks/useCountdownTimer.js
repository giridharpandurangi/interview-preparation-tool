import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for managing a countdown timer.
 *
 * @param {number|null} durationSeconds - Total duration in seconds. If null or 0, timer is a no-op.
 * @returns {{ secondsRemaining: number, isRunning: boolean, start: Function, stop: Function, reset: Function }}
 */
export function useCountdownTimer(durationSeconds) {
  const duration = durationSeconds ?? 0;
  const [secondsRemaining, setSecondsRemaining] = useState(duration);
  const [isRunning, setIsRunning] = useState(false);
  // Keep a ref to the latest secondsRemaining so the interval callback can read it
  const secondsRef = useRef(secondsRemaining);

  // Sync ref whenever state changes
  useEffect(() => {
    secondsRef.current = secondsRemaining;
  }, [secondsRemaining]);

  // Reset secondsRemaining when durationSeconds prop changes
  useEffect(() => {
    setSecondsRemaining(duration);
    setIsRunning(false);
  }, [duration]);

  // Interval effect — only active while isRunning is true
  useEffect(() => {
    if (!isRunning) return;

    const id = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          // Will reach 0 — stop the timer
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Cleanup: clear interval when isRunning becomes false or component unmounts
    return () => clearInterval(id);
  }, [isRunning]);

  const start = useCallback(() => {
    // Only start if there is time remaining
    if (secondsRef.current > 0) {
      setIsRunning(true);
    }
  }, []);

  const stop = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setSecondsRemaining(duration);
  }, [duration]);

  return { secondsRemaining, isRunning, start, stop, reset };
}

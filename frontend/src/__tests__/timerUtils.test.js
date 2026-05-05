import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { getTimerColorState, formatTime } from '../utils/timerUtils';

describe('timerUtils', () => {
  /**
   * Property 1: Timer color state is determined solely by remaining seconds
   * Validates: Requirements 1.3, 1.4, 1.5
   */
  it('Property 1: color state is determined solely by remaining seconds (exhaustive, mutually exclusive ranges)', () => {
    // Feature: interview-experience, Property 1: timer color state is determined solely by remaining seconds
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 3600 }), (s) => {
        const state = getTimerColorState(s);
        if (s <= 10) return state === 'critical';
        if (s <= 30) return state === 'warning';
        return state === 'neutral';
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 2: Time formatting produces valid MM:SS strings
   * Validates: Requirements 1.1
   */
  it('Property 2: time formatting produces valid MM:SS strings', () => {
    // Feature: interview-experience, Property 2: time formatting produces valid MM:SS strings
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 3599 }), (s) => {
        const result = formatTime(s);
        return (
          /^\d{2}:\d{2}$/.test(result) &&
          parseInt(result.split(':')[0]) === Math.floor(s / 60) &&
          parseInt(result.split(':')[1]) === s % 60
        );
      }),
      { numRuns: 100 }
    );
  });
});

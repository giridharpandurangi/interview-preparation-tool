import React from 'react';
import { getTimerColorState, formatTime } from '../utils/timerUtils';

const COLOR_MAP = {
  neutral: 'var(--text-secondary)',
  warning: '#f59e0b',
  critical: '#ef4444',
};

export default function CountdownTimer({ secondsRemaining, totalSeconds, isRunning }) {
  // Do not render when totalSeconds is 0 or null
  if (!totalSeconds) return null;

  const colorState = getTimerColorState(secondsRemaining);
  const color = COLOR_MAP[colorState];
  const progressPercent = (secondsRemaining / totalSeconds) * 100;
  const timeString = formatTime(secondsRemaining);

  return (
    <div className="countdown-timer" aria-live="polite" aria-label={`Time remaining: ${timeString}`}>
      <div
        className="countdown-timer__display"
        style={{ color }}
      >
        <span className="countdown-timer__time">{timeString}</span>
      </div>
      <div className="countdown-timer__bar-track" role="progressbar" aria-valuenow={secondsRemaining} aria-valuemin={0} aria-valuemax={totalSeconds}>
        <div
          className="countdown-timer__bar-fill"
          style={{
            width: `${progressPercent}%`,
            backgroundColor: color,
            transition: isRunning ? 'width 1s linear, background-color 0.3s ease' : 'none',
          }}
        />
      </div>
    </div>
  );
}

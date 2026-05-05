import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import CountdownTimer from '../components/CountdownTimer';

describe('CountdownTimer', () => {
  it('renders nothing when totalSeconds is 0', () => {
    const { container } = render(
      <CountdownTimer secondsRemaining={30} totalSeconds={0} isRunning={false} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when totalSeconds is null', () => {
    const { container } = render(
      <CountdownTimer secondsRemaining={30} totalSeconds={null} isRunning={false} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders the formatted time string', () => {
    render(
      <CountdownTimer secondsRemaining={90} totalSeconds={120} isRunning={true} />
    );
    expect(screen.getByText('01:30')).toBeInTheDocument();
  });

  it('applies neutral color when time remaining > 30 seconds', () => {
    render(
      <CountdownTimer secondsRemaining={60} totalSeconds={120} isRunning={true} />
    );
    const display = screen.getByText('01:00').closest('.countdown-timer__display');
    expect(display).toHaveStyle({ color: 'var(--text-secondary)' });
  });

  it('applies warning color (amber) when time remaining is 30 seconds or fewer', () => {
    render(
      <CountdownTimer secondsRemaining={30} totalSeconds={120} isRunning={true} />
    );
    const display = screen.getByText('00:30').closest('.countdown-timer__display');
    expect(display).toHaveStyle({ color: '#f59e0b' });
  });

  it('applies critical color (red) when time remaining is 10 seconds or fewer', () => {
    render(
      <CountdownTimer secondsRemaining={10} totalSeconds={120} isRunning={true} />
    );
    const display = screen.getByText('00:10').closest('.countdown-timer__display');
    expect(display).toHaveStyle({ color: '#ef4444' });
  });

  it('renders a progress bar with correct width percentage', () => {
    render(
      <CountdownTimer secondsRemaining={60} totalSeconds={120} isRunning={true} />
    );
    const fill = document.querySelector('.countdown-timer__bar-fill');
    expect(fill).toHaveStyle({ width: '50%' });
  });

  it('renders progress bar at 100% when at full time', () => {
    render(
      <CountdownTimer secondsRemaining={120} totalSeconds={120} isRunning={false} />
    );
    const fill = document.querySelector('.countdown-timer__bar-fill');
    expect(fill).toHaveStyle({ width: '100%' });
  });

  it('renders progress bar at 0% when time is up', () => {
    render(
      <CountdownTimer secondsRemaining={0} totalSeconds={120} isRunning={false} />
    );
    const fill = document.querySelector('.countdown-timer__bar-fill');
    expect(fill).toHaveStyle({ width: '0%' });
  });

  it('has accessible progressbar role with correct aria attributes', () => {
    render(
      <CountdownTimer secondsRemaining={45} totalSeconds={60} isRunning={true} />
    );
    const progressbar = screen.getByRole('progressbar');
    expect(progressbar).toHaveAttribute('aria-valuenow', '45');
    expect(progressbar).toHaveAttribute('aria-valuemin', '0');
    expect(progressbar).toHaveAttribute('aria-valuemax', '60');
  });
});

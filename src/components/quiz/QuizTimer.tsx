import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface QuizTimerProps {
  duration: number;
  timeRemaining: number;
  onTimeUp?: () => void;
  isPaused?: boolean;
  className?: string;     // Added
  showProgress?: boolean; // Added to optionally hide progress bar
}

const QuizTimer = ({
  duration,
  timeRemaining,
  onTimeUp,
  isPaused = false,
  className,
  showProgress = true
}: QuizTimerProps) => {
  const [displayTime, setDisplayTime] = useState(timeRemaining);

  useEffect(() => {
    setDisplayTime(timeRemaining);
  }, [timeRemaining]);

  useEffect(() => {
    if (isPaused || displayTime <= 0) return;

    const timer = setInterval(() => {
      setDisplayTime((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onTimeUp?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPaused, onTimeUp, timeRemaining]); // Reset if timeRemaining defaults changes

  const percentage = (displayTime / duration) * 100;
  const isUrgent = displayTime <= 5;
  const isWarning = displayTime <= 10;

  const getColor = () => {
    if (isUrgent) return 'text-destructive';
    if (isWarning) return 'text-warning';
    return 'text-foreground';
  };

  const getProgressColor = () => {
    if (isUrgent) return 'bg-destructive';
    if (isWarning) return 'bg-warning';
    return 'bg-primary';
  };

  // Custom text size handling via className or default
  const textSizeClass = className?.includes('text-') ? '' : 'text-5xl sm:text-6xl';

  return (
    <div className={cn("w-full", className)}>
      {/* Timer Display */}
      <div className="flex items-center justify-center mb-2">
        <div className={cn(
          'font-bold tabular-nums transition-colors',
          textSizeClass,
          getColor(),
          isUrgent && 'animate-pulse text-destructive drop-shadow-md scale-110'
        )}>
          {displayTime}
        </div>
      </div>

      {/* Progress Bar */}
      {showProgress && (
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full transition-all duration-1000 ease-linear',
              getProgressColor()
            )}
            style={{ width: `${percentage}%` }}
          />
        </div>
      )}

      {isPaused && (
        <p className="text-center text-warning mt-2 font-medium animate-pulse">
          ⏸ PAUSED
        </p>
      )}
    </div>
  );
};

export default QuizTimer;

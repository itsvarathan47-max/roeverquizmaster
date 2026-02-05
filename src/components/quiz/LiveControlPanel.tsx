import { Play, Pause, SkipForward, Square, Users, Clock, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Quiz, QuizState } from '@/types/quiz';
import { cn } from '@/lib/utils';
import QuizTimer from './QuizTimer';

interface LiveControlPanelProps {
  quiz: Quiz;
  quizState: QuizState;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onNext: () => void;
  onEnd: () => void;
}

const LiveControlPanel = ({
  quiz,
  quizState,
  onStart,
  onPause,
  onResume,
  onNext,
  onEnd,
}: LiveControlPanelProps) => {
  const currentQuestion = quiz.questions[quizState.currentQuestionIndex];
  const progress = ((quizState.currentQuestionIndex + 1) / quiz.questions.length) * 100;
  const isPlaying = quizState.status === 'playing';
  const isPaused = quizState.status === 'paused';
  const isWaiting = quizState.status === 'waiting';
  const isCompleted = quizState.status === 'completed';

  return (
    <div className="space-y-6">
      {/* Status Bar */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-card px-4 py-2 rounded-lg border">
            <Users className="h-5 w-5 text-primary" />
            <span className="font-bold text-lg">{quizState.participantCount}</span>
            <span className="text-sm text-muted-foreground">participants</span>
          </div>

          <div className="flex items-center gap-2 bg-card px-4 py-2 rounded-lg border">
            <HelpCircle className="h-5 w-5 text-secondary" />
            <span className="font-bold text-lg">
              {quizState.currentQuestionIndex + 1}/{quiz.questions.length}
            </span>
            <span className="text-sm text-muted-foreground">questions</span>
          </div>
        </div>

        <div className={cn(
          'px-4 py-2 rounded-full font-bold text-sm uppercase tracking-wide',
          isPlaying && 'bg-success/20 text-success animate-pulse',
          isPaused && 'bg-warning/20 text-warning',
          isWaiting && 'bg-muted text-muted-foreground',
          isCompleted && 'bg-primary/20 text-primary'
        )}>
          {quizState.status === 'playing' && '● LIVE'}
          {quizState.status === 'paused' && '⏸ PAUSED'}
          {quizState.status === 'waiting' && 'WAITING'}
          {quizState.status === 'completed' && 'COMPLETED'}
        </div>
      </div>

      {/* Progress */}
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-3" />
      </div>

      {/* Current Question Preview */}
      {currentQuestion && !isWaiting && (
        <Card className="border-2 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <span className="flex items-center justify-center w-8 h-8 rounded-lg gradient-primary text-primary-foreground font-bold text-sm shrink-0">
                Q{quizState.currentQuestionIndex + 1}
              </span>
              <div className="flex-1">
                <p className="font-medium text-lg">{currentQuestion.text}</p>
                <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                  {/* Live Admin Timer */}
                  <QuizTimer
                    key={quizState.currentQuestionIndex} // Reset on new question
                    duration={currentQuestion.timeLimit}
                    timeRemaining={
                      // Calculate approximate remaining time for display
                      Math.max(0, Math.ceil(
                        (currentQuestion.timeLimit * 1000 - (Date.now() - (
                          quizState.questionStartTime instanceof Date
                            ? quizState.questionStartTime.getTime()
                            : (quizState.questionStartTime as any)?.toDate?.().getTime() || Date.now()
                        ))) / 1000
                      ))
                    }
                    className="text-primary font-bold text-lg w-auto"
                    showProgress={false}
                  />
                  <span>seconds</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Control Buttons */}
      <div className="flex items-center justify-center gap-4 flex-wrap">
        {isWaiting && (
          <Button
            size="lg"
            onClick={onStart}
            className="gradient-primary border-0 text-lg px-8 py-6 animate-pulse-glow"
            disabled={quizState.participantCount === 0}
          >
            <Play className="h-6 w-6 mr-2" />
            START QUIZ
          </Button>
        )}

        {isPlaying && (
          <>
            <Button
              size="lg"
              variant="outline"
              onClick={onPause}
              className="text-lg px-6 py-6"
            >
              <Pause className="h-6 w-6 mr-2" />
              Pause
            </Button>
            {/* Auto-advance enabled: Next button hidden */}
            <div className="flex flex-col items-center justify-center px-4 animate-pulse">
              <span className="text-primary font-bold text-sm">AUTO-ADVANCE</span>
              <span className="text-xs text-muted-foreground">in progress...</span>
            </div>
          </>
        )}

        {isPaused && (
          <>
            <Button
              size="lg"
              onClick={onResume}
              className="gradient-primary border-0 text-lg px-8 py-6"
            >
              <Play className="h-6 w-6 mr-2" />
              Resume
            </Button>
          </>
        )}

        {(isPlaying || isPaused) && (
          <Button
            size="lg"
            variant="destructive"
            onClick={onEnd}
            className="text-lg px-6 py-6"
          >
            <Square className="h-6 w-6 mr-2" />
            End Quiz
          </Button>
        )}

        {isCompleted && (
          <div className="text-center">
            <p className="text-xl font-bold text-success mb-2">Quiz Completed!</p>
            <p className="text-muted-foreground">View results to see the leaderboard.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveControlPanel;

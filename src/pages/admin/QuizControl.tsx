import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import { getQuizById, getQuizState, initializeQuizState, startQuiz, pauseQuiz, resumeQuiz, nextQuestion, endQuiz, getParticipants, subscribeToQuizState, subscribeToParticipants } from '@/services/quizService';
import { Quiz, QuizState, Participant } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CollegeBranding from '@/components/CollegeBranding';
import ThemeToggle from '@/components/ThemeToggle';
import LiveControlPanel from '@/components/quiz/LiveControlPanel';
import QRCodeDisplay from '@/components/quiz/QRCodeDisplay';
import { useToast } from '@/hooks/use-toast';

const QuizControl = () => {
  const { id } = useParams<{ id: string }>();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (id) {
      loadQuizData(id);
    }
  }, [id]);

  useEffect(() => {
    if (!id || !quiz || !quizState || quizState.status !== 'playing') return;

    const currentQuestion = quiz.questions[quizState.currentQuestionIndex];
    if (!currentQuestion) return;

    // Calculate when the question started
    // Handle both Date objects and Firestore Timestamps (just in case service misses one)
    let startTimeValue = Date.now();
    if (quizState.questionStartTime) {
      if (typeof quizState.questionStartTime.getTime === 'function') {
        startTimeValue = quizState.questionStartTime.getTime();
      } else if ((quizState.questionStartTime as any).toDate) {
        // Fallback for Firestore Timestamp if type casting lied
        startTimeValue = (quizState.questionStartTime as any).toDate().getTime();
      } else {
        // Fallback for string/other
        startTimeValue = new Date(quizState.questionStartTime).getTime();
      }
    }

    const startTime = startTimeValue;
    const durationMs = currentQuestion.timeLimit * 1000;
    const endTime = startTime + durationMs;
    const now = Date.now();
    const remainingMs = endTime - now;

    // If time already passed (e.g. page refresh), move immediately (or handled by next check)
    if (remainingMs <= 0) {
      handleNext();
      return;
    }

    console.log(`Auto-advancing in ${remainingMs}ms`);

    const timer = setTimeout(() => {
      handleNext();
    }, remainingMs);

    return () => clearTimeout(timer);
  }, [id, quiz, quizState?.status, quizState?.currentQuestionIndex, quizState?.questionStartTime]);

  // Real-time updates with Firebase listeners
  useEffect(() => {
    if (!id) return;

    // Subscribe to State
    const unsubscribeState = subscribeToQuizState(id, (state) => {
      if (state) setQuizState(state);
    });

    // Subscribe to Participants
    const unsubscribeParticipants = subscribeToParticipants(id, (parts) => {
      setParticipants(parts);
    });

    return () => {
      unsubscribeState();
      unsubscribeParticipants();
    };
  }, [id]);

  const loadQuizData = async (quizId: string) => {
    try {
      const quizData = await getQuizById(quizId);
      if (!quizData) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Quiz not found',
        });
        navigate('/admin/dashboard');
        return;
      }
      setQuiz(quizData);

      let state = await getQuizState(quizId);
      if (!state) {
        state = await initializeQuizState(quizId);
      }
      setQuizState(state);

      const parts = await getParticipants(quizId);
      setParticipants(parts);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load quiz data',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStart = async () => {
    if (!id) return;
    const state = await startQuiz(id);
    if (state) {
      setQuizState(state);
      toast({
        title: 'Quiz Started!',
        description: 'Students can now see the first question.',
      });
    }
  };

  const handlePause = async () => {
    if (!id) return;
    const state = await pauseQuiz(id);
    if (state) {
      setQuizState(state);
      toast({
        title: 'Quiz Paused',
        description: 'Students are waiting...',
      });
    }
  };

  const handleResume = async () => {
    if (!id) return;
    const state = await resumeQuiz(id);
    if (state) {
      setQuizState(state);
      toast({
        title: 'Quiz Resumed!',
        description: 'Timer continues.',
      });
    }
  };

  const handleNext = async () => {
    if (!id || !quiz) return;
    const state = await nextQuestion(id);
    if (state) {
      setQuizState(state);
      if (state.status === 'completed') {
        toast({
          title: 'Quiz Completed!',
          description: 'All questions have been answered.',
        });
      } else {
        toast({
          title: `Question ${state.currentQuestionIndex + 1}`,
          description: 'Moving to next question in 3s...',
        });

        // Optional: We could add an artificial delay here if "Auto-advance" was driven by a separate "Transition" state
        // But since we are directly calling nextQuestion, it happens instantly.
        // The user request implies "start kuduthathum manual next question ag remove pannitu start kuduthathum total ah start aganum" 
        // which means seamless flow. 
        // If we want a delay, we'd need to modify `nextQuestion` service to support a 'break' state or handle it here with a double timeout.
        // For now, let's keep it instant as per standard auto-play.
      }
    }
  };

  const handleEnd = async () => {
    if (!id) return;
    if (!confirm('Are you sure you want to end the quiz?')) return;

    const state = await endQuiz(id);
    if (state) {
      setQuizState(state);
      toast({
        title: 'Quiz Ended',
        description: 'Results are now available.',
      });
    }
  };

  if (isLoading || !quiz || !quizState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin/dashboard')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <CollegeBranding size="sm" showTagline={false} />
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="outline"
              onClick={() => navigate(`/admin/quiz/${id}/results`)}
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Results
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">{quiz.title}</h1>
          <p className="text-muted-foreground">{quiz.description}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Control Panel */}
          <div className="lg:col-span-2">
            <Card className="border-2">
              <CardHeader>
                <CardTitle>Control Panel</CardTitle>
              </CardHeader>
              <CardContent>
                <LiveControlPanel
                  quiz={quiz}
                  quizState={{
                    ...quizState,
                    participantCount: participants.length
                  }}
                  onStart={handleStart}
                  onPause={handlePause}
                  onResume={handleResume}
                  onNext={handleNext}
                  onEnd={handleEnd}
                />
              </CardContent>
            </Card>
          </div>

          {/* QR Code & Participants */}
          <div className="space-y-6">
            <QRCodeDisplay quizId={id!} title="Students: Scan to Join" />

            {/* Disqualified Students Alert */}
            {participants.some(p => p.status === 'disqualified') && (
              <Card className="border-red-500 bg-red-50 dark:bg-red-950/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold text-red-600 flex items-center gap-2">
                    ⚠️ Disqualified Students
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {participants.filter(p => p.status === 'disqualified').map(p => (
                      <div key={p.id} className="flex items-center justify-between text-sm bg-red-100 dark:bg-red-900/30 p-2 rounded">
                        <span className="font-semibold text-red-700 dark:text-red-400">{p.name}</span>
                        <span className="text-xs text-red-600">
                          {p.warningCount} Warnings
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  Recent Participants
                </CardTitle>
              </CardHeader>
              <CardContent>
                {participants.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Waiting for students to join...
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {participants.slice(-10).reverse().map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between text-sm py-1"
                      >
                        <span className="font-medium truncate">{p.name}</span>
                        <span className="text-muted-foreground text-xs">
                          {p.collegeName}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default QuizControl;

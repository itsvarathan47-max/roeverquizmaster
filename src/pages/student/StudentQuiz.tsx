import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { getQuizById, getQuizState, subscribeToQuizState, submitAnswer } from '@/services/quizService';
import { Quiz, QuizState, Question } from '@/types/quiz';
import { Card, CardContent } from '@/components/ui/card';
import CollegeBranding from '@/components/CollegeBranding';
import AnswerButton from '@/components/quiz/AnswerButton';
import QuizTimer from '@/components/quiz/QuizTimer';
import { useStudentQuiz } from '@/contexts/QuizContext';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { SoundManager } from '@/utils/SoundManager';

const StudentQuiz = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();

  const {
    participant,
    setParticipant,
    selectedAnswer,
    setSelectedAnswer,
    hasAnswered,
    setHasAnswered,
    isCorrect,
    setIsCorrect
  } = useStudentQuiz();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [hasAcceptedRules, setHasAcceptedRules] = useState(false);
  // Force re-render for timer
  const [, setTick] = useState(0);

  useEffect(() => {
    SoundManager.preload();
  }, []);

  // Anti-Cheating Mechanisms
  useEffect(() => {
    if (!participant || !quizId) return;

    // Disqualification Check
    if (participant.status === 'disqualified') {
      return; // Already disqualified
    }

    const MAX_WARNINGS = 3;
    let warningCount = participant.warningCount || 0;

    const handleViolation = (reason: string) => {
      warningCount++;

      // Update local state potentially if we tracked it, but we rely on re-fetching or optimistic updates?
      // Ideally we update server immediately.
      if (warningCount > MAX_WARNINGS) {
        import('@/services/quizService').then(({ updateParticipantStatus }) => {
          updateParticipantStatus(participant.id, 'disqualified', warningCount);
        });
        // Force local update to show disqualified screen immediately
        setParticipant({ ...participant, status: 'disqualified', warningCount });
      } else {
        import('@/services/quizService').then(({ updateParticipantStatus }) => {
          updateParticipantStatus(participant.id, participant.status, warningCount);
        });
        alert(`Warning ${warningCount}/${MAX_WARNINGS}: ${reason}\nIf you violate the rules again, you will be disqualified.`);
      }
    };

    // 1. Block Context Menu
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    // 2. Block Copy/Paste
    const handleCopyPaste = (e: ClipboardEvent) => e.preventDefault();

    // 3. Full Screen Enforcement
    const enterFullScreen = async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
      } catch (err) {
        console.error("Full screen request failed", err);
      }
    };

    const handleFullScreenChange = () => {
      if (!document.fullscreenElement) {
        handleViolation("Exited Full Screen");
        // Try to Force back?
        // enterFullScreen(); // Browsers block this without user interaction
      }
    };

    // 4. Tab Switching
    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleViolation("Tab Switched or Minimized");
      }
    };

    // Attach Listeners
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('cut', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Initial Full Screen Request (Might require user interaction, so we might need a "Start" button overlay if not already interacting)
    // Since user likely clicked "Join" or "Start", we might be able to request it, but component mounts later.
    // Ideally we ask for it on a "Ready" click. Assuming for now.

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('cut', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [participant, quizId, setParticipant]);

  // Timer Interval Effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (quizState?.status === 'playing' && currentQuestion) {
      interval = setInterval(() => {
        setTick(t => t + 1);
      }, 100);
    }
    return () => clearInterval(interval);
  }, [quizState?.status, currentQuestion, hasAnswered]);

  useEffect(() => {
    const restoreSession = async () => {
      // Check for participant in session storage (in case of refresh)
      if (!participant) {
        const storedParticipantId = sessionStorage.getItem('participantId');
        const storedQuizId = sessionStorage.getItem('quizId');

        if (storedParticipantId && storedQuizId === quizId) {
          // Attempt to restore
          try {
            const { getParticipantById } = await import('@/services/quizService');
            const restoredParticipant = await getParticipantById(storedParticipantId);
            if (restoredParticipant) {
              setParticipant(restoredParticipant);
            } else {
              // Invalid session
              navigate(`/join/${quizId}`);
            }
          } catch (error) {
            console.error("Failed to restore session:", error);
            navigate(`/join/${quizId}`);
          }
        } else {
          // No session
          navigate(`/join/${quizId}`);
        }
      }
    };

    restoreSession();

    if (quizId) {
      loadQuiz(quizId);
    }
  }, [quizId, participant, navigate, setParticipant]);

  // Subscribe to quiz state updates
  useEffect(() => {
    if (!quizId) return;

    // Use the real-time subscription instead of polling
    const unsubscribe = subscribeToQuizState(quizId, (state) => {
      if (state) {
        setQuizState((prevState) => {
          if (prevState && state.currentQuestionIndex !== prevState.currentQuestionIndex) {
            // New Question Logic
            setSelectedAnswer(null);
            setHasAnswered(false);
            setIsCorrect(null);
            setShowFeedback(false);
            // New Question Logic
            setSelectedAnswer(null);
            setHasAnswered(false);
            setIsCorrect(null);
            setShowFeedback(false);

            // Sync start time from server state
            const startTime = state.questionStartTime instanceof Date
              ? state.questionStartTime.getTime()
              : (state.questionStartTime as any)?.toDate?.().getTime() || Date.now();
            setQuestionStartTime(startTime);

            SoundManager.play('tick'); // Optional: Play sound on new question
          }
          return state;
        });

        // Check if quiz completed
        if (state.status === 'completed') {
          SoundManager.play('complete');
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 }
          });
          // navigate(`/results/${quizId}`); // Disabled: Students view completion screen instead
        }

        // Update current question
        if (quiz && state.status === 'playing') {
          // We need to access quiz here. If quiz is not in dependency, this might be stale.
          // Better to handle currentQuestion update in a separate useEffect depending on quizState and quiz
        }
      }
    });

    return () => unsubscribe();
  }, [quizId, navigate, setSelectedAnswer, setHasAnswered, setIsCorrect]);

  // Effect to update current question when quizState or quiz changes
  useEffect(() => {
    if (quiz && quizState && quizState.status === 'playing') {
      const question = quiz.questions[quizState.currentQuestionIndex];
      if (question) {
        setCurrentQuestion(question);
      }
    }
  }, [quiz, quizState]);

  const loadQuiz = async (id: string) => {
    try {
      const { getStudentQuizById } = await import('@/services/quizService');
      const quizData = await getStudentQuizById(id);
      if (!quizData) {
        navigate('/');
        return;
      }
      setQuiz(quizData);

      const state = await getQuizState(id);
      setQuizState(state);

      if (state?.status === 'playing' && quizData.questions[state.currentQuestionIndex]) {
        setCurrentQuestion(quizData.questions[state.currentQuestionIndex]);
        // Use server start time if available, otherwise fallback (though service should provide it now)
        const startTime = state.questionStartTime instanceof Date
          ? state.questionStartTime.getTime()
          : (state.questionStartTime as any)?.toDate?.().getTime() || Date.now();
        setQuestionStartTime(startTime);
      }
    } catch (error) {
      console.error('Failed to load quiz:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = useCallback(async (optionId: string) => {
    if (hasAnswered || !participant || !currentQuestion || !quizId) return;

    const responseTime = Date.now() - questionStartTime;

    setSelectedAnswer(optionId);
    setHasAnswered(true);

    try {
      const answer = await submitAnswer(
        participant.id,
        currentQuestion.id,
        quizId,
        optionId,
        responseTime
      );

      setIsCorrect(answer.isCorrect);
      setShowFeedback(true);

      if (answer.isCorrect) {
        SoundManager.play('correct');
        // confetti({ ... }); // Removed confetti for generic submission view
      } else {
        SoundManager.play('incorrect');
      }

    } catch (error) {
      console.error('Failed to submit answer:', error);
    }
  }, [hasAnswered, participant, currentQuestion, quizId, questionStartTime, setSelectedAnswer, setHasAnswered, setIsCorrect]);

  const handleTimeUp = useCallback(() => {
    if (!hasAnswered && participant && currentQuestion && quizId) {
      // Submit null answer for timeout
      setHasAnswered(true);
      setIsCorrect(false);
      setShowFeedback(true);
      SoundManager.play('incorrect');

      submitAnswer(
        participant.id,
        currentQuestion.id,
        quizId,
        null,
        currentQuestion.timeLimit * 1000
      );
    }
  }, [hasAnswered, participant, currentQuestion, quizId, setHasAnswered, setIsCorrect]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-primary">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mx-auto mb-4" />
          <p className="text-primary-foreground text-lg font-medium">Loading quiz...</p>
        </div>
      </div>
    );
  }

  // Instructions & Rules Screen (First View)
  if (!hasAcceptedRules) {
    return (
      <div className="min-h-screen-safe flex flex-col items-center justify-center bg-[#0f0c29] bg-gradient-to-br from-[#0f0c29] via-[#302b63] to-[#24243e] overflow-hidden text-white font-sans p-4 relative pt-safe pb-safe">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-purple-600/20 rounded-full blur-[120px] animate-pulse-slow" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse-slow delay-1000" />
        </div>

        <div className="relative z-10 max-w-lg w-full backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl">
          <h1 className="text-3xl font-bold text-center mb-6 bg-clip-text text-transparent bg-gradient-to-r from-white via-blue-100 to-white">
            Quiz Setup
          </h1>

          <div className="space-y-6">
            <div className="flex items-start gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <span className="text-2xl">📱</span>
              </div>
              <div>
                <h3 className="font-bold text-lg text-white">Full Screen Required</h3>
                <p className="text-white/70 text-sm">We need full screen mode to ensure a fair quiz environment.</p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <span className="text-2xl">🚫</span>
              </div>
              <div>
                <h3 className="font-bold text-lg text-white">No Cheating</h3>
                <p className="text-white/70 text-sm">Do not switch tabs, minimize the browser, or exit full screen. Violations will lead to <b>disqualification</b>.</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              document.documentElement.requestFullscreen().catch(err => console.error(err));
              setHasAcceptedRules(true);
            }}
            className="mt-8 w-full h-14 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-lg rounded-xl shadow-lg shadow-blue-900/20 border border-white/10 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            Start Quiz in Full Screen
          </button>
        </div>
      </div>
    );
  }

  // Disqualified state
  if (participant?.status === 'disqualified') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white font-sans p-4">
        <div className="w-full max-w-md text-center p-8 rounded-3xl bg-red-950/30 border border-red-500/20 backdrop-blur-xl">
          <XCircle className="h-20 w-20 text-red-500 mx-auto mb-6" />
          <h2 className="text-3xl font-bold text-red-500 mb-4">DISQUALIFIED</h2>
          <p className="text-white/70 text-lg">
            You have been disqualified for violating the anti-cheating rules multiple times.
          </p>
          <div className="mt-8 p-4 bg-black/40 rounded-xl border border-white/5">
            <p className="text-sm text-white/50">Contact the admin if you believe this is an error.</p>
          </div>
        </div>
      </div>
    );
  }

  // Waiting state
  if (!quizState || quizState.status === 'waiting') {
    // Check if we need to request full screen on first interaction
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center bg-[#0f0c29] bg-gradient-to-br from-[#0f0c29] via-[#302b63] to-[#24243e] overflow-hidden text-white font-sans p-4 relative cursor-pointer"
        onClick={() => {
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(e => console.log(e));
          }
        }}
      >
        {/* Ambient Background Effects */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[10%] left-[20%] w-[40%] h-[40%] bg-purple-600/20 rounded-full blur-[100px] animate-pulse-slow" />
          <div className="absolute bottom-[10%] right-[20%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[100px] animate-pulse-slow delay-1000" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, type: "spring" }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 sm:p-12 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] text-center relative overflow-hidden">
            {/* Shimmer Effect */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent skew-x-12 translate-x-[-150%] animate-shimmer" />

            <div className="mb-8 relative inline-flex items-center justify-center">
              <div className="absolute inset-0 bg-blue-500/30 blur-xl rounded-full animate-pulse" />
              <Loader2 className="h-16 w-16 sm:h-20 sm:w-20 text-blue-300 animate-spin relative z-10" />
            </div>

            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-2xl sm:text-4xl font-bold mb-4 tracking-tight text-white"
            >
              Waiting for Host
            </motion.h2>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-lg text-white/70 mb-8 font-medium"
            >
              The quiz will begin shortly...
            </motion.p>

            {participant && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="bg-black/20 rounded-full py-2 px-6 inline-flex items-center gap-2 border border-white/10"
              >
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <p className="text-sm text-white/80">
                  Joined as: <span className="font-bold text-white ml-1">{participant.name}</span>
                </p>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  // Paused state
  if (quizState.status === 'paused') {
    return (
      <div className="min-h-screen flex flex-col bg-warning/10">
        <header className="p-4 gradient-primary">
          <CollegeBranding
            size="sm"
            className="text-primary-foreground [&_h1]:text-primary-foreground [&_p]:text-primary-foreground/80"
          />
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="w-full max-w-md text-center">
            <CardContent className="pt-8 pb-8">
              <div className="text-6xl mb-4">⏸</div>
              <h2 className="text-2xl font-bold mb-2 text-warning">Quiz Paused</h2>
              <p className="text-muted-foreground">
                Please wait for the host to resume...
              </p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Completed state
  if (quizState.status === 'completed') {
    return (
      <div className="min-h-screen-safe flex flex-col items-center justify-center bg-[#0f0c29] bg-gradient-to-br from-[#0f0c29] via-[#302b63] to-[#24243e] overflow-hidden text-white font-sans p-4 relative pt-safe pb-safe">
        {/* Background Ambient Effects */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-purple-600/20 rounded-full blur-[100px] animate-pulse-slow" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[100px] animate-pulse-slow delay-1000" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, type: "spring" }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 sm:p-12 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] text-center relative overflow-hidden">
            {/* Shimmer Effect */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent skew-x-12 translate-x-[-150%] animate-shimmer" />

            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
              className="mb-8 relative inline-block"
            >
              <div className="absolute inset-0 bg-yellow-500/30 blur-2xl rounded-full animate-pulse" />
              <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-yellow-300 to-yellow-600 rounded-full flex items-center justify-center shadow-2xl relative z-10 mx-auto">
                <span className="text-4xl sm:text-6xl filter drop-shadow-md">🏆</span>
              </div>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-3xl sm:text-5xl font-black mb-4 tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-purple-200"
            >
              Quiz Completed!
            </motion.h2>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-lg sm:text-xl text-white/80 mb-8 font-medium leading-relaxed"
            >
              Excellent work! You've finished the quiz.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-md"
            >
              <p className="font-semibold text-purple-200 animate-pulse flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full inline-block" />
                Look at the main screen for results
              </p>
            </motion.div>
          </div>
        </motion.div>
      </div>
    );
  }

  // Playing state
  if (quizState.status === 'playing' && currentQuestion) {
    const timeTotal = currentQuestion.timeLimit * 1000;
    const timeElapsed = Date.now() - questionStartTime;
    const progress = Math.max(0, Math.min(100, ((timeTotal - timeElapsed) / timeTotal) * 100));
    const secondsRemaining = Math.max(0, Math.ceil((timeTotal - timeElapsed) / 1000));

    // Determine timer color based on progress
    let timerColor = "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.6)]";
    if (progress < 50) timerColor = "bg-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.6)]";
    if (progress < 20) timerColor = "bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse";

    return (
      <div className="min-h-screen-safe flex flex-col bg-[#0f0c29] bg-gradient-to-br from-[#0f0c29] via-[#302b63] to-[#24243e] overflow-hidden text-white font-sans selection:bg-transparent select-none pt-safe pb-safe">

        {/* Cinematic Progress Timer */}
        <div className="relative h-2 w-full bg-black/40 overflow-hidden z-50">
          <motion.div
            className={cn("h-full transition-all duration-300 ease-linear", timerColor)}
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Header */}
        <header className="px-6 py-4 flex items-center justify-between z-10 backdrop-blur-sm bg-black/10 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 px-3 py-1 rounded-full border border-white/10 backdrop-blur-md">
              <span className="text-xs font-bold tracking-wider uppercase text-purple-200">
                Question {quizState.currentQuestionIndex + 1} <span className="text-white/40">/</span> {quiz?.questions.length}
              </span>
            </div>

            {/* Numeric Timer */}
            <div className="flex items-center gap-2 bg-black/40 px-3 py-1 rounded-full border border-white/10 backdrop-blur-md">
              <span className={cn(
                "text-lg font-mono font-bold tabular-nums drop-shadow-md",
                secondsRemaining <= 5 ? "text-red-400 animate-pulse-fast" :
                  secondsRemaining <= 10 ? "text-yellow-400" : "text-emerald-400"
              )}>
                {secondsRemaining}s
              </span>
            </div>
          </div>
          {participant && (
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-xs font-bold shadow-lg">
                {participant.name.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium text-white/90 hidden sm:block">
                {participant.name}
              </span>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1 flex flex-col p-4 sm:p-6 overflow-y-auto relative z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
              transition={{ duration: 0.4, type: "spring", bounce: 0.3 }}
              className="flex-1 flex flex-col max-w-5xl mx-auto w-full"
            >

              {/* Question Card */}
              <div className="flex-1 flex flex-col justify-center min-h-[30vh] md:min-h-[40vh] my-4 sm:my-8 relative group perspective-1000">
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 -mr-10 -mt-10 w-40 h-40 bg-purple-500/20 rounded-full blur-3xl opacity-50 pointer-events-none" />
                <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl opacity-50 pointer-events-none" />

                <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-8 sm:p-12 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] relative z-10 transition-transform duration-500 hover:scale-[1.01] hover:bg-white/10">
                  <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-center leading-tight tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-purple-200 drop-shadow-sm">
                    {currentQuestion.text}
                  </h2>
                </div>
              </div>

              {/* Answer Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pb-8 md:pb-12">
                {currentQuestion.options.map((option, index) => (
                  <motion.div
                    key={option.id}
                    initial={{ opacity: 0, y: 40, rotateX: -10 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    transition={{ delay: 0.1 + (index * 0.1), duration: 0.4, type: "spring" }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <button
                      onClick={() => handleAnswerSelect(option.id)}
                      disabled={hasAnswered}
                      className={cn(
                        "w-full h-full min-h-[80px] sm:min-h-[100px] p-6 rounded-2xl text-left transition-all duration-300 group relative overflow-hidden shadow-lg border border-white/5",
                        // Base style
                        "bg-white/5 hover:bg-white/10 backdrop-blur-md",
                        // Dynamic colors based on index for variety, or keep unified
                        // Selection/Result Styles
                        selectedAnswer === option.id && "ring-2 ring-white ring-offset-2 ring-offset-[#302b63] bg-white/20",
                        showFeedback && selectedAnswer === option.id && "bg-gradient-to-r from-blue-600/80 to-blue-600/60 border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.4)]",
                        showFeedback && selectedAnswer !== option.id && "opacity-40 grayscale"
                      )}
                    >
                      {/* Button Gradient Background Hover Effect */}
                      <div className={cn(
                        "absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity duration-300 bg-gradient-to-r",
                        index === 0 ? "from-red-500 to-orange-500" :
                          index === 1 ? "from-blue-500 to-cyan-500" :
                            index === 2 ? "from-yellow-500 to-amber-500" :
                              "from-green-500 to-emerald-500"
                      )} />

                      <div className="flex items-center gap-4 relative z-10">
                        <div className={cn(
                          "flex items-center justify-center w-10 h-10 rounded-xl text-lg font-bold shadow-inner transition-colors",
                          "bg-white/10 text-white group-hover:bg-white/20",
                          showFeedback && option.id === currentQuestion.correctOptionId && "bg-white text-emerald-600"
                        )}>
                          {['A', 'B', 'C', 'D'][index]}
                        </div>
                        <span className="text-xl sm:text-2xl font-semibold text-white/90 group-hover:text-white drop-shadow-md">
                          {option.text}
                        </span>
                        {showFeedback && selectedAnswer === option.id && (
                          <CheckCircle2 className="ml-auto h-6 w-6 text-white animate-bounce-in" />
                        )}
                      </div>
                    </button>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Feedback Overlay - Cinematic */}
          <AnimatePresence>
            {showFeedback && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl"
              >
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/20 to-black/80 pointer-events-none" />

                <motion.div
                  initial={{ scale: 0.5, opacity: 0, rotate: -5 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  transition={{ type: "spring", duration: 0.6 }}
                  className="text-center relative z-10"
                >
                  <div className="mb-6 relative">
                    <div className={cn(
                      "absolute inset-0 blur-[50px] opacity-60 rounded-full",
                      selectedAnswer ? "bg-blue-500" : "bg-red-500"
                    )} />
                    {selectedAnswer ? (
                      <CheckCircle2 className="h-32 w-32 text-blue-400 mx-auto relative drop-shadow-[0_0_15px_rgba(96,165,250,1)]" />
                    ) : (
                      <XCircle className="h-32 w-32 text-red-500 mx-auto relative drop-shadow-[0_0_15px_rgba(239,68,68,1)]" />
                    )}
                  </div>

                  <h2 className="text-5xl sm:text-6xl font-black mb-3 tracking-tight text-white drop-shadow-2xl">
                    {selectedAnswer ? "Submitted!" : "Time's Up!"}
                  </h2>
                  <p className="text-xl sm:text-2xl font-medium text-white/80">
                    {selectedAnswer ? "Answer recorded. Wait for results." : "Don't worry, catch the next one."}
                  </p>

                  {/* Status Indicator */}
                  <div className="mt-8 flex items-center justify-center gap-2 text-white/50 text-sm font-medium animate-pulse">
                    <div className="w-2 h-2 rounded-full bg-white" />
                    Waiting for next question...
                  </div>

                  {/* Timer in Feedback Overlay */}
                  <div className="mt-6 flex justify-center">
                    <div className="flex items-center gap-2 bg-black/40 px-4 py-2 rounded-full border border-white/10 backdrop-blur-md">
                      <span className={cn(
                        "text-xl font-mono font-bold tabular-nums drop-shadow-md",
                        secondsRemaining <= 5 ? "text-red-400 animate-pulse-fast" :
                          secondsRemaining <= 10 ? "text-yellow-400" : "text-emerald-400"
                      )}>
                        {secondsRemaining}s
                      </span>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    );
  }

  // Default fallback
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <p className="text-muted-foreground">Loading...</p>
    </div>
  );
};

export default StudentQuiz;

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Users, LogIn } from 'lucide-react';
import { motion } from 'framer-motion';
import { getQuizById, joinQuiz, getQuizState, subscribeToQuizState } from '@/services/quizService';
import { Quiz, QuizState } from '@/types/quiz';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import CollegeBranding from '@/components/CollegeBranding';
import { useStudentQuiz } from '@/contexts/QuizContext';
import { useToast } from '@/hooks/use-toast';

const StudentJoin = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [teamName, setTeamName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [quizState, setQuizState] = useState<QuizState | null>(null);

  const { setParticipant } = useStudentQuiz();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (quizId) {
      loadQuiz(quizId);
    }
  }, [quizId]);

  useEffect(() => {
    if (!quizId) return;

    // Real-time subscription
    const unsubscribe = subscribeToQuizState(quizId, (state) => {
      setQuizState(state);
    });

    return () => unsubscribe();
  }, [quizId]);

  const loadQuiz = async (id: string) => {
    try {
      const { getStudentQuizById } = await import('@/services/quizService');
      const quizData = await getStudentQuizById(id);
      if (!quizData) {
        toast({
          variant: 'destructive',
          title: 'Quiz Not Found',
          description: 'This quiz does not exist or has been deleted.',
        });
        return;
      }
      setQuiz(quizData);

      const state = await getQuizState(id);
      setQuizState(state);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load quiz',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!teamName.trim() || !collegeName.trim()) {
      toast({
        variant: 'destructive',
        title: 'Required Fields',
        description: 'Please enter your Team Name and College Name.',
      });
      return;
    }

    if (!quizId) return;

    setIsJoining(true);

    try {
      const participant = await joinQuiz(quizId, teamName.trim(), collegeName.trim());
      setParticipant(participant);

      // Store in session for page refresh handling
      sessionStorage.setItem('participantId', participant.id);
      sessionStorage.setItem('quizId', quizId);

      navigate(`/quiz/${quizId}`);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to join quiz',
      });
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0c29]">
        <div className="text-center relative">
          <div className="absolute inset-0 bg-blue-500 blur-3xl opacity-20 animate-pulse" />
          <div className="relative z-10">
            <div className="w-16 h-16 border-4 border-white/10 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-blue-200 text-lg font-medium tracking-wide">Loading quiz...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0c29] p-4 text-white">
        <div className="w-full max-w-md text-center p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="h-10 w-10 text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Quiz Not Found</h2>
          <p className="text-white/60">This quiz link is invalid or has expired.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen-safe flex flex-col items-center justify-center bg-[#0f0c29] bg-gradient-to-br from-[#0f0c29] via-[#302b63] to-[#24243e] overflow-hidden text-white font-sans p-4 relative pt-safe pb-safe">
      {/* Ambient Background Effects */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-purple-600/20 rounded-full blur-[120px] animate-pulse-slow" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse-slow delay-1000" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, type: "spring" }}
        className="w-full max-w-md relative z-10"
      >
        {/* Header Branding */}
        <div className="mb-8 text-center">
          <CollegeBranding
            size="md"
            className="text-white [&_h1]:text-white [&_p]:text-white/70"
          />
        </div>

        <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] relative">
          {/* Shine Effect */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent skew-x-12 translate-x-[-150%] animate-shimmer pointer-events-none" />

          <CardHeader className="text-center pb-2 pt-8">
            <CardTitle className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-blue-200">
              {quiz.title}
            </CardTitle>
            <CardDescription className="text-white/60 text-lg mt-2">
              {quiz.description || 'Enter your details to join'}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-8">
            <form onSubmit={handleJoin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="teamName" className="text-white/80 font-medium pl-1">Team Name</Label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Users className="h-5 w-5 text-white/40 group-focus-within:text-blue-400 transition-colors" />
                  </div>
                  <Input
                    id="teamName"
                    placeholder="Enter your team name"
                    className="pl-12 h-14 bg-black/20 border-white/10 text-white placeholder:text-white/30 focus:border-blue-400/50 focus:ring-blue-400/20 rounded-xl transition-all"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    disabled={isJoining}
                    autoFocus
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="collegeName" className="text-white/80 font-medium pl-1">College Name</Label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Users className="h-5 w-5 text-white/40 group-focus-within:text-blue-400 transition-colors" />
                  </div>
                  <Input
                    id="collegeName"
                    placeholder="Enter your college name"
                    className="pl-12 h-14 bg-black/20 border-white/10 text-white placeholder:text-white/30 focus:border-blue-400/50 focus:ring-blue-400/20 rounded-xl transition-all"
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    disabled={isJoining}
                  />
                </div>
              </div>

              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={isJoining}
                className="w-full h-14 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-lg rounded-xl shadow-lg shadow-blue-900/20 border border-white/10 transition-all flex items-center justify-center gap-2 group relative overflow-hidden"
              >
                {/* Button Shine */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 translate-x-[-150%] group-hover:animate-shimmer" />

                {isJoining ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span className="opacity-90">Joining...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                    <span>Join Quiz</span>
                  </>
                )}
              </motion.button>
            </form>

            {quizState && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/5 text-center backdrop-blur-sm"
              >
                <div className="flex items-center justify-center gap-2 text-white/70">
                  <Users className="h-5 w-5 text-blue-400" />
                  <span className="font-medium tracking-wide">
                    <span className="text-white font-bold">{quizState.participantCount}</span> students waiting
                  </span>
                </div>
              </motion.div>
            )}
          </CardContent>
        </div>

        <div className="mt-8 text-center">
          <p className="text-white/30 text-xs font-medium tracking-widest uppercase">Powered by Live Quiz Platform</p>
        </div>
      </motion.div>
    </div>
  );
};

export default StudentJoin;

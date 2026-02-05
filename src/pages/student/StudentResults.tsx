import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Trophy, Medal, Award, CheckCircle } from 'lucide-react';
import { getQuizById, getLeaderboard, getParticipantAnswers } from '@/services/quizService';
import { Quiz, LeaderboardEntry, Answer } from '@/types/quiz';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CollegeBranding from '@/components/CollegeBranding';
import { useStudentQuiz } from '@/contexts/QuizContext';
import { cn } from '@/lib/utils';

const StudentResults = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const { participant } = useStudentQuiz();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myEntry, setMyEntry] = useState<LeaderboardEntry | null>(null);
  const [myAnswers, setMyAnswers] = useState<Answer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (quizId) {
      loadResults(quizId);
    }
  }, [quizId]);

  const loadResults = async (id: string) => {
    try {
      const quizData = await getQuizById(id);
      setQuiz(quizData);

      const entries = await getLeaderboard(id);
      setLeaderboard(entries);

      // Find participant's entry
      const participantId = participant?.id || sessionStorage.getItem('participantId');
      if (participantId) {
        const entry = entries.find(e => e.participant.id === participantId);
        setMyEntry(entry || null);

        const answers = await getParticipantAnswers(participantId);
        setMyAnswers(answers);
      }
    } catch (error) {
      console.error('Failed to load results:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-8 w-8 text-warning" />;
      case 2:
        return <Medal className="h-8 w-8 text-muted-foreground" />;
      case 3:
        return <Award className="h-8 w-8 text-warning/70" />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-primary">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mx-auto mb-4" />
          <p className="text-primary-foreground text-lg font-medium">Loading results...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-primary p-6 text-center">
        <CollegeBranding
          size="sm"
          className="justify-center text-primary-foreground [&_h1]:text-primary-foreground [&_p]:text-primary-foreground/80 [&_.gradient-primary]:bg-primary-foreground/20"
        />
        <div className="mt-4">
          <h1 className="text-3xl font-bold text-primary-foreground">Quiz Completed!</h1>
          {quiz && (
            <p className="text-primary-foreground/80 mt-1">{quiz.title}</p>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-lg">
        {/* Thank You Message */}
        <Card className="mb-6 border-2 border-success/20 bg-success/5 shadow-lg">
          <CardContent className="pt-10 pb-10 text-center">
            <div className="mb-6 inline-flex p-4 rounded-full bg-success/10 text-success">
              <CheckCircle className="h-16 w-16" />
            </div>
            <h2 className="text-2xl font-bold mb-4">Thank You for Participating!</h2>
            <p className="text-lg text-muted-foreground mb-6">
              Your answers have been recorded successfully.
            </p>

            <div className="bg-muted/50 rounded-xl p-6">
              <p className="font-medium animate-pulse text-primary">
                Waiting for results...
              </p>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-muted-foreground text-sm">
        Thanthai Hans Roever College, Perambalur
      </footer>
    </div>
  );
};

export default StudentResults;

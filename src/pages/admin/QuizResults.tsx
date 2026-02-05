import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Trophy } from 'lucide-react';
import { getQuizById, getLeaderboard } from '@/services/quizService';
import { Quiz, LeaderboardEntry } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CollegeBranding from '@/components/CollegeBranding';
import ThemeToggle from '@/components/ThemeToggle';
import LeaderboardTable from '@/components/quiz/LeaderboardTable';
import { useToast } from '@/hooks/use-toast';

const QuizResults = () => {
  const { id } = useParams<{ id: string }>();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (id) {
      loadResults(id);
    }
  }, [id]);

  const loadResults = async (quizId: string) => {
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

      const entries = await getLeaderboard(quizId);
      setLeaderboard(entries);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load results',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = () => {
    if (!quiz) return;

    const headers = ['Rank', 'Name', 'Register Number', 'Score', 'Correct Answers', 'Total Questions', 'Average Time (s)'];
    const rows = leaderboard.map(entry => [
      entry.rank,
      entry.participant.name,
      entry.participant.registerNumber,
      entry.participant.score,
      entry.correctAnswers,
      entry.totalQuestions,
      (entry.averageTime / 1000).toFixed(2),
    ]);

    const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quiz.title.replace(/[^a-z0-9]/gi, '_')}_results.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: 'Export Complete',
      description: 'Results have been downloaded as CSV.',
    });
  };

  if (isLoading || !quiz) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const topThree = leaderboard.slice(0, 3);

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
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">{quiz.title}</h1>
          <p className="text-muted-foreground">Quiz Results & Leaderboard</p>
        </div>

        {/* Top 3 Podium */}
        {topThree.length > 0 && (
          <Card className="mb-8 border-2 overflow-hidden">
            <CardHeader className="gradient-primary text-primary-foreground">
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-6 w-6" />
                Top Performers
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex items-end justify-center gap-4 mb-4">
                {/* Second Place */}
                {topThree[1] && (
                  <div className="text-center animate-bounce-in" style={{ animationDelay: '0.1s' }}>
                    <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-2 mx-auto border-4 border-muted-foreground/30">
                      <span className="text-2xl font-bold">2</span>
                    </div>
                    <p className="font-medium text-sm truncate max-w-24">{topThree[1].participant.name}</p>
                    <p className="text-lg font-bold text-secondary">{topThree[1].participant.score}</p>
                  </div>
                )}

                {/* First Place */}
                {topThree[0] && (
                  <div className="text-center animate-bounce-in">
                    <div className="w-24 h-24 rounded-full bg-warning/20 flex items-center justify-center mb-2 mx-auto border-4 border-warning">
                      <Trophy className="h-10 w-10 text-warning" />
                    </div>
                    <p className="font-bold truncate max-w-28">{topThree[0].participant.name}</p>
                    <p className="text-xl font-bold text-warning">{topThree[0].participant.score}</p>
                  </div>
                )}

                {/* Third Place */}
                {topThree[2] && (
                  <div className="text-center animate-bounce-in" style={{ animationDelay: '0.2s' }}>
                    <div className="w-20 h-20 rounded-full bg-warning/10 flex items-center justify-center mb-2 mx-auto border-4 border-warning/50">
                      <span className="text-2xl font-bold">3</span>
                    </div>
                    <p className="font-medium text-sm truncate max-w-24">{topThree[2].participant.name}</p>
                    <p className="text-lg font-bold text-warning/70">{topThree[2].participant.score}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Full Leaderboard */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle>Complete Leaderboard</CardTitle>
          </CardHeader>
          <CardContent>
            <LeaderboardTable entries={leaderboard} onExport={handleExport} />
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default QuizResults;

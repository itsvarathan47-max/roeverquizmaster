import { Calendar, Users, Play, Edit, Trash2, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Quiz } from '@/types/quiz';
import { useNavigate } from 'react-router-dom';

interface QuizCardProps {
  quiz: Quiz;
  onDelete?: (id: string) => void;
}

const QuizCard = ({ quiz, onDelete }: QuizCardProps) => {
  const navigate = useNavigate();

  const statusColors = {
    draft: 'bg-muted text-muted-foreground',
    published: 'bg-secondary text-secondary-foreground',
    active: 'bg-success text-success-foreground',
    completed: 'bg-primary text-primary-foreground',
  };

  const statusLabels = {
    draft: 'Draft',
    published: 'Ready',
    active: 'Live',
    completed: 'Completed',
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow border-2 hover:border-primary/20">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <h3 className="font-bold text-lg text-card-foreground line-clamp-1">{quiz.title}</h3>
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {quiz.description || 'No description'}
            </p>
          </div>
          <Badge className={statusColors[quiz.status]}>
            {statusLabels[quiz.status]}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="pb-2">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>{quiz.createdAt.toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            <span>{quiz.questions.length} questions</span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="pt-2 gap-2 flex-wrap">
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate(`/admin/quiz/${quiz.id}/edit`)}
        >
          <Edit className="h-4 w-4 mr-1" />
          Edit
        </Button>
        
        {quiz.status !== 'draft' && (
          <Button
            size="sm"
            onClick={() => navigate(`/admin/quiz/${quiz.id}/control`)}
            className="gradient-primary border-0"
          >
            <Play className="h-4 w-4 mr-1" />
            Control
          </Button>
        )}

        {quiz.status === 'completed' && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate(`/admin/quiz/${quiz.id}/results`)}
          >
            <ExternalLink className="h-4 w-4 mr-1" />
            Results
          </Button>
        )}

        <Button
          size="sm"
          variant="ghost"
          className="text-destructive hover:text-destructive hover:bg-destructive/10 ml-auto"
          onClick={() => onDelete?.(quiz.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
};

export default QuizCard;

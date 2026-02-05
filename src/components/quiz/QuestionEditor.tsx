import { useState } from 'react';
import { Trash2, GripVertical, Check, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Question, Option } from '@/types/quiz';
import { cn } from '@/lib/utils';

interface QuestionEditorProps {
  question: Question;
  index: number;
  onChange: (updates: Partial<Question>) => void;
  onDelete: () => void;
}

const optionColors = [
  'bg-quiz-red hover:bg-quiz-red/90',
  'bg-quiz-blue hover:bg-quiz-blue/90',
  'bg-quiz-yellow hover:bg-quiz-yellow/90',
  'bg-quiz-green hover:bg-quiz-green/90',
];

const optionLabels = ['A', 'B', 'C', 'D'];

const QuestionEditor = ({ question, index, onChange, onDelete }: QuestionEditorProps) => {
  const handleQuestionTextChange = (text: string) => {
    onChange({ text });
  };

  const handleOptionChange = (optionId: string, text: string) => {
    const updatedOptions = question.options.map(opt =>
      opt.id === optionId ? { ...opt, text } : opt
    );
    onChange({ options: updatedOptions });
  };

  const handleCorrectAnswerChange = (optionId: string) => {
    onChange({ correctOptionId: optionId });
  };

  const handleTimeLimitChange = (value: string) => {
    onChange({ timeLimit: parseInt(value) });
  };

  return (
    <Card className="border-2 hover:border-primary/20 transition-colors">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab" />
            <span className="font-bold text-lg text-primary">Q{index + 1}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <Select
                value={question.timeLimit.toString()}
                onValueChange={handleTimeLimitChange}
              >
                <SelectTrigger className="w-20 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10s</SelectItem>
                  <SelectItem value="15">15s</SelectItem>
                  <SelectItem value="20">20s</SelectItem>
                  <SelectItem value="30">30s</SelectItem>
                  <SelectItem value="45">45s</SelectItem>
                  <SelectItem value="60">60s</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={onDelete}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor={`question-${question.id}`} className="text-sm font-medium">
            Question Text
          </Label>
          <Input
            id={`question-${question.id}`}
            placeholder="Enter your question here..."
            value={question.text}
            onChange={(e) => handleQuestionTextChange(e.target.value)}
            className="mt-1 text-base"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {question.options.map((option, optionIndex) => (
            <div
              key={option.id}
              className={cn(
                'relative rounded-lg transition-all',
                question.correctOptionId === option.id && 'ring-2 ring-success ring-offset-2'
              )}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCorrectAnswerChange(option.id)}
                  className={cn(
                    'flex items-center justify-center w-10 h-10 rounded-lg text-primary-foreground font-bold text-lg shrink-0 transition-transform hover:scale-105',
                    optionColors[optionIndex]
                  )}
                >
                  {question.correctOptionId === option.id ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    optionLabels[optionIndex]
                  )}
                </button>
                <Input
                  placeholder={`Option ${optionLabels[optionIndex]}...`}
                  value={option.text}
                  onChange={(e) => handleOptionChange(option.id, e.target.value)}
                  className="flex-1"
                />
              </div>
            </div>
          ))}
        </div>

        {!question.correctOptionId && (
          <p className="text-sm text-warning flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-full bg-warning" />
            Click an option letter to mark it as correct
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default QuestionEditor;

import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Eye, Send, Upload, Download } from 'lucide-react';
import { getQuizById, updateQuiz, addQuestion, updateQuestion, deleteQuestion, createQuiz } from '@/services/quizService';
import { Quiz, Question } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import CollegeBranding from '@/components/CollegeBranding';
import ThemeToggle from '@/components/ThemeToggle';
import QuestionEditor from '@/components/quiz/QuestionEditor';
import { useToast } from '@/hooks/use-toast';
import Papa from 'papaparse';

const QuizCreate = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [defaultTimeLimit, setDefaultTimeLimit] = useState(20);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (isEditing && id) {
      loadQuiz(id);
    }
  }, [id, isEditing]);

  const loadQuiz = async (quizId: string) => {
    try {
      const data = await getQuizById(quizId);
      if (data) {
        setQuiz(data);
        setTitle(data.title);
        setDescription(data.description);
        setQuestions(data.questions);
        if (data.settings?.defaultTimeLimit) {
          setDefaultTimeLimit(data.settings.defaultTimeLimit);
        }
      }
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

  const handleDownloadTemplate = () => {
    const csvContent = "Question,Option A,Option B,Option C,Option D,Correct Answer,Time Limit\n" +
      "Example Question?,Option 1,Option 2,Option 3,Option 4,A,20";

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'quiz_template.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedQuestions: Question[] = [];
        let errorCount = 0;

        results.data.forEach((row: any) => {
          if (!row['Question'] || !row['Option A'] || !row['Option B'] || !row['Option C'] || !row['Option D'] || !row['Correct Answer']) {
            errorCount++;
            return;
          }

          const optionAId = `temp-a-${Date.now()}-${Math.random()}`;
          const optionBId = `temp-b-${Date.now()}-${Math.random()}`;
          const optionCId = `temp-c-${Date.now()}-${Math.random()}`;
          const optionDId = `temp-d-${Date.now()}-${Math.random()}`;

          const options = [
            { id: optionAId, text: row['Option A'], order: 0 },
            { id: optionBId, text: row['Option B'], order: 1 },
            { id: optionCId, text: row['Option C'], order: 2 },
            { id: optionDId, text: row['Option D'], order: 3 },
          ];

          let correctOptionId = '';
          const correctAnswer = row['Correct Answer'].toString().trim().toUpperCase();

          if (correctAnswer === 'A') correctOptionId = optionAId;
          else if (correctAnswer === 'B') correctOptionId = optionBId;
          else if (correctAnswer === 'C') correctOptionId = optionCId;
          else if (correctAnswer === 'D') correctOptionId = optionDId;

          if (correctOptionId) {
            parsedQuestions.push({
              id: `temp-${Date.now()}-${Math.random()}`,
              quizId: id || '',
              text: row['Question'],
              options,
              correctOptionId,
              timeLimit: parseInt(row['Time Limit']) || 20,
              order: questions.length + parsedQuestions.length,
            });
          } else {
            errorCount++;
          }
        });

        if (parsedQuestions.length > 0) {
          setQuestions((prev) => [...prev, ...parsedQuestions]);
          toast({
            title: 'Import Successful',
            description: `Imported ${parsedQuestions.length} questions.${errorCount > 0 ? ` Skipped ${errorCount} invalid rows.` : ''}`,
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Import Failed',
            description: 'No valid questions found in CSV.',
          });
        }

        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      },
      error: (error) => {
        toast({
          variant: 'destructive',
          title: 'Import Error',
          description: error.message,
        });
      }
    });
  };

  const handleAddQuestion = async () => {
    if (isEditing && id) {
      const newQuestion = await addQuestion(id);
      if (newQuestion) {
        setQuestions([...questions, newQuestion]);
      }
    } else {
      // For new quiz, just add locally
      const newQuestion: Question = {
        id: `temp-${Date.now()}`,
        quizId: '',
        text: '',
        options: [
          { id: `temp-a-${Date.now()}`, text: '', order: 0 },
          { id: `temp-b-${Date.now()}`, text: '', order: 1 },
          { id: `temp-c-${Date.now()}`, text: '', order: 2 },
          { id: `temp-d-${Date.now()}`, text: '', order: 3 },
        ],
        correctOptionId: '',
        timeLimit: defaultTimeLimit,
        order: questions.length,
      };
      setQuestions([...questions, newQuestion]);
    }
  };

  const handleApplyTimeToAll = () => {
    const updatedQuestions = questions.map(q => ({
      ...q,
      timeLimit: defaultTimeLimit
    }));
    setQuestions(updatedQuestions);
    toast({
      title: "Time Updated",
      description: `All questions set to ${defaultTimeLimit} seconds.`,
    });
  };

  const handleQuestionChange = async (index: number, updates: Partial<Question>) => {
    const updatedQuestions = [...questions];
    updatedQuestions[index] = { ...updatedQuestions[index], ...updates };
    setQuestions(updatedQuestions);
  };

  const handleDeleteQuestion = async (index: number) => {
    const question = questions[index];
    if (isEditing && id && !question.id.startsWith('temp-')) {
      await deleteQuestion(id, question.id);
    }
    const updatedQuestions = questions.filter((_, i) => i !== index);
    setQuestions(updatedQuestions);
  };

  const handleSave = async (): Promise<boolean> => {
    if (!title.trim()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Please enter a quiz title',
      });
      return false;
    }

    setIsSaving(true);

    try {
      if (isEditing && id) {
        // Update existing quiz
        console.log("Saving existing quiz...", { id, questions });
        await updateQuiz(id, {
          title,
          description,
          questions,
          settings: {
            ...quiz?.settings,
            defaultTimeLimit,
            shuffleQuestions: quiz?.settings?.shuffleQuestions ?? false,
            shuffleOptions: quiz?.settings?.shuffleOptions ?? false,
            showCorrectAnswer: quiz?.settings?.showCorrectAnswer ?? true,
            allowLateJoin: quiz?.settings?.allowLateJoin ?? true,
          }
        });
        toast({
          title: 'Quiz saved',
          description: 'Your changes have been saved.',
        });
        return true;
      } else {
        // Create new quiz
        console.log("Creating new quiz...");
        const newQuiz = await createQuiz(title, description);

        // Update default settings
        await updateQuiz(newQuiz.id, {
          settings: {
            defaultTimeLimit,
            shuffleQuestions: false,
            shuffleOptions: false,
            showCorrectAnswer: true,
            allowLateJoin: true
          }
        });

        console.log("New quiz created:", newQuiz.id);

        // Add questions
        for (const q of questions) {
          const addedQ = await addQuestion(newQuiz.id);
          if (addedQ) {
            await updateQuestion(newQuiz.id, addedQ.id, {
              text: q.text,
              options: q.options,
              correctOptionId: q.correctOptionId,
              timeLimit: q.timeLimit,
            });
          }
        }
        toast({
          title: 'Quiz created',
          description: 'Your quiz has been created successfully.',
          action: <div></div>
        });
        navigate(`/admin/quiz/${newQuiz.id}/edit`);
        return true;
      }
    } catch (error) {
      console.error("Save error:", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save quiz. Check console for details.',
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    // Validate all questions have content
    const incompleteQuestions = questions.filter(
      q => !q.text.trim() || !q.correctOptionId || q.options.some(o => !o.text.trim())
    );

    if (incompleteQuestions.length > 0) {
      const indices = incompleteQuestions.map(q => questions.indexOf(q) + 1).join(', ');
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: `Please complete questions: ${indices} before publishing.`,
      });
      return;
    }

    if (questions.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Add at least one question before publishing.',
      });
      return;
    }

    try {
      toast({ title: 'Step 1/2', description: 'Saving quiz data...' });
      const saved = await handleSave();

      if (!saved) {
        console.warn("Save failed, aborting publish");
        return; // handleSave already showed error toast
      }

      if (id) {
        toast({ title: 'Step 2/2', description: 'Publishing...' });
        console.log("Setting status to published for:", id);
        await updateQuiz(id, { status: 'published' });

        toast({
          title: 'Success!',
          description: 'Quiz published. Redirecting...',
        });
        setTimeout(() => navigate(`/admin/quiz/${id}/control`), 500);
      } else {
        throw new Error("Quiz ID mismatch during publish (not saved?)");
      }
    } catch (error) {
      console.error("Publish error:", error);
      toast({
        variant: 'destructive',
        title: 'Publish Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  };

  if (isLoading) {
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
            <Button variant="outline" onClick={handleSave} disabled={isSaving}>
              <Save className="h-4 w-4 mr-2" />
              Save Draft
            </Button>
            {isEditing && (
              <Button onClick={handlePublish} className="gradient-primary border-0">
                <Send className="h-4 w-4 mr-2" />
                Publish
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Quiz Details */}
        <Card className="mb-8 border-2">
          <CardHeader>
            <CardTitle>{isEditing ? 'Edit Quiz' : 'Create New Quiz'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="title">Quiz Title</Label>
              <Input
                id="title"
                placeholder="Enter quiz title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 text-lg"
              />
            </div>
            <div>
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                placeholder="Add a brief description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Questions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              Questions ({questions.length})
            </h2>
            <div className="flex items-center gap-4 bg-muted/30 p-2 rounded-lg border">
              <span className="text-sm font-medium whitespace-nowrap">Default Time:</span>
              <div className="flex items-center gap-2">
                <select
                  className="h-8 w-20 rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={defaultTimeLimit}
                  onChange={(e) => setDefaultTimeLimit(parseInt(e.target.value))}
                >
                  <option value="10">10s</option>
                  <option value="15">15s</option>
                  <option value="20">20s</option>
                  <option value="30">30s</option>
                  <option value="45">45s</option>
                  <option value="60">60s</option>
                </select>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleApplyTimeToAll}
                  title="Apply this time to all existing questions"
                >
                  Apply to All
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleDownloadTemplate}
                className="border-dashed"
              >
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>
              <input
                type="file"
                accept=".csv"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="border-dashed"
              >
                <Upload className="h-4 w-4 mr-2" />
                Import CSV
              </Button>
            </div>
          </div>

          {questions.map((question, index) => (
            <QuestionEditor
              key={question.id}
              question={question}
              index={index}
              onChange={(updates) => handleQuestionChange(index, updates)}
              onDelete={() => handleDeleteQuestion(index)}
            />
          ))}

          <Button
            variant="outline"
            onClick={handleAddQuestion}
            className="w-full h-20 border-2 border-dashed hover:border-primary hover:bg-primary/5"
          >
            <Plus className="h-6 w-6 mr-2" />
            Add Question
          </Button>
        </div>
      </main>
    </div>
  );
};

export default QuizCreate;

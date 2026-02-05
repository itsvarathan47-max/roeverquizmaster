export interface Quiz {
  id: string;
  title: string;
  description: string;
  code: string; // Unique code for students to join
  isActive: boolean; // Is the quiz currently accepting participants/live?
  createdAt: Date;
  updatedAt: Date;
  status: 'draft' | 'published' | 'active' | 'completed';
  settings: QuizSettings;
  questions: Question[];
}

export interface QuizSettings {
  defaultTimeLimit: number; // seconds
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showCorrectAnswer: boolean;
  allowLateJoin: boolean;
}

export interface Question {
  id: string;
  quizId: string;
  text: string;
  options: Option[];
  correctOptionId: string;
  timeLimit: number; // seconds
  order: number;
  imageUrl?: string;
}

export interface Option {
  id: string;
  text: string;
  order: number; // 0=A, 1=B, 2=C, 3=D
}

export interface Participant {
  id: string;
  quizId: string;
  name: string;
  registerNumber: string;
  collegeName: string;
  joinedAt: Date;
  score: number;
  totalTime: number; // milliseconds
  status: 'waiting' | 'playing' | 'finished' | 'disqualified';
  warningCount: number;
}

export interface Answer {
  id: string;
  participantId: string;
  questionId: string;
  quizId: string;
  selectedOptionId: string | null;
  isCorrect: boolean;
  responseTime: number; // milliseconds
  submittedAt: Date;
}

export interface QuizState {
  quizId: string;
  status: 'waiting' | 'playing' | 'paused' | 'showing_results' | 'completed';
  currentQuestionIndex: number;
  questionStartTime: Date | null;
  timeRemaining: number;
  participantCount: number;
}

export interface LeaderboardEntry {
  rank: number;
  participant: Participant;
  correctAnswers: number;
  totalQuestions: number;
  averageTime: number;
}

import { Quiz, Participant, Answer, QuizState } from '@/types/quiz';

// Generate unique IDs
const generateId = () => Math.random().toString(36).substring(2, 15);

// Mock quizzes
export const mockQuizzes: Quiz[] = [
  {
    id: 'quiz-1',
    title: 'Computer Science Fundamentals',
    description: 'Test your knowledge on basic CS concepts',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
    status: 'published',
    settings: {
      defaultTimeLimit: 20,
      shuffleQuestions: false,
      shuffleOptions: false,
      showCorrectAnswer: true,
      allowLateJoin: false,
    },
    questions: [
      {
        id: 'q1',
        quizId: 'quiz-1',
        text: 'What does CPU stand for?',
        options: [
          { id: 'q1-a', text: 'Central Processing Unit', order: 0 },
          { id: 'q1-b', text: 'Central Program Unit', order: 1 },
          { id: 'q1-c', text: 'Computer Personal Unit', order: 2 },
          { id: 'q1-d', text: 'Central Processor Utility', order: 3 },
        ],
        correctOptionId: 'q1-a',
        timeLimit: 20,
        order: 0,
      },
      {
        id: 'q2',
        quizId: 'quiz-1',
        text: 'Which data structure uses LIFO (Last In First Out)?',
        options: [
          { id: 'q2-a', text: 'Queue', order: 0 },
          { id: 'q2-b', text: 'Stack', order: 1 },
          { id: 'q2-c', text: 'Array', order: 2 },
          { id: 'q2-d', text: 'Linked List', order: 3 },
        ],
        correctOptionId: 'q2-b',
        timeLimit: 15,
        order: 1,
      },
      {
        id: 'q3',
        quizId: 'quiz-1',
        text: 'What is the time complexity of binary search?',
        options: [
          { id: 'q3-a', text: 'O(n)', order: 0 },
          { id: 'q3-b', text: 'O(n²)', order: 1 },
          { id: 'q3-c', text: 'O(log n)', order: 2 },
          { id: 'q3-d', text: 'O(1)', order: 3 },
        ],
        correctOptionId: 'q3-c',
        timeLimit: 20,
        order: 2,
      },
    ],
  },
  {
    id: 'quiz-2',
    title: 'Web Development Basics',
    description: 'HTML, CSS, and JavaScript fundamentals',
    createdAt: new Date('2024-01-20'),
    updatedAt: new Date('2024-01-20'),
    status: 'draft',
    settings: {
      defaultTimeLimit: 15,
      shuffleQuestions: true,
      shuffleOptions: false,
      showCorrectAnswer: true,
      allowLateJoin: true,
    },
    questions: [
      {
        id: 'q4',
        quizId: 'quiz-2',
        text: 'What does HTML stand for?',
        options: [
          { id: 'q4-a', text: 'Hyper Text Markup Language', order: 0 },
          { id: 'q4-b', text: 'High Tech Modern Language', order: 1 },
          { id: 'q4-c', text: 'Hyper Transfer Markup Language', order: 2 },
          { id: 'q4-d', text: 'Home Tool Markup Language', order: 3 },
        ],
        correctOptionId: 'q4-a',
        timeLimit: 15,
        order: 0,
      },
    ],
  },
];

// Mock participants
export const mockParticipants: Participant[] = [
  {
    id: 'p1',
    quizId: 'quiz-1',
    name: 'John Doe',
    registerNumber: '21CS001',
    joinedAt: new Date(),
    score: 80,
    totalTime: 35000,
    status: 'finished',
  },
  {
    id: 'p2',
    quizId: 'quiz-1',
    name: 'Jane Smith',
    registerNumber: '21CS002',
    joinedAt: new Date(),
    score: 100,
    totalTime: 28000,
    status: 'finished',
  },
  {
    id: 'p3',
    quizId: 'quiz-1',
    name: 'Bob Wilson',
    registerNumber: '21CS003',
    joinedAt: new Date(),
    score: 60,
    totalTime: 45000,
    status: 'finished',
  },
];

// Mock quiz state
export const createMockQuizState = (quizId: string): QuizState => ({
  quizId,
  status: 'waiting',
  currentQuestionIndex: 0,
  questionStartTime: null,
  timeRemaining: 0,
  participantCount: 0,
});

// Helper functions
export const getQuizById = (id: string): Quiz | undefined => {
  return mockQuizzes.find(q => q.id === id);
};

export const getParticipantsByQuizId = (quizId: string): Participant[] => {
  return mockParticipants.filter(p => p.quizId === quizId);
};

export const createNewQuiz = (title: string, description: string): Quiz => {
  return {
    id: `quiz-${generateId()}`,
    title,
    description,
    createdAt: new Date(),
    updatedAt: new Date(),
    status: 'draft',
    settings: {
      defaultTimeLimit: 20,
      shuffleQuestions: false,
      shuffleOptions: false,
      showCorrectAnswer: true,
      allowLateJoin: false,
    },
    questions: [],
  };
};

export const createNewQuestion = (quizId: string, order: number): Omit<import('@/types/quiz').Question, 'id'> & { id: string } => {
  const id = `q-${generateId()}`;
  return {
    id,
    quizId,
    text: '',
    options: [
      { id: `${id}-a`, text: '', order: 0 },
      { id: `${id}-b`, text: '', order: 1 },
      { id: `${id}-c`, text: '', order: 2 },
      { id: `${id}-d`, text: '', order: 3 },
    ],
    correctOptionId: '',
    timeLimit: 20,
    order,
  };
};

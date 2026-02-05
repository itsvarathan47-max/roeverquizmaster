import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Participant, QuizState, Question } from '@/types/quiz';

interface StudentQuizContextType {
  participant: Participant | null;
  setParticipant: (participant: Participant | null) => void;
  quizState: QuizState | null;
  setQuizState: (state: QuizState | null) => void;
  currentQuestion: Question | null;
  setCurrentQuestion: (question: Question | null) => void;
  selectedAnswer: string | null;
  setSelectedAnswer: (answerId: string | null) => void;
  hasAnswered: boolean;
  setHasAnswered: (answered: boolean) => void;
  isCorrect: boolean | null;
  setIsCorrect: (correct: boolean | null) => void;
}

const StudentQuizContext = createContext<StudentQuizContextType | undefined>(undefined);

export const StudentQuizProvider = ({ children }: { children: ReactNode }) => {
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  return (
    <StudentQuizContext.Provider
      value={{
        participant,
        setParticipant,
        quizState,
        setQuizState,
        currentQuestion,
        setCurrentQuestion,
        selectedAnswer,
        setSelectedAnswer,
        hasAnswered,
        setHasAnswered,
        isCorrect,
        setIsCorrect,
      }}
    >
      {children}
    </StudentQuizContext.Provider>
  );
};

export const useStudentQuiz = () => {
  const context = useContext(StudentQuizContext);
  if (context === undefined) {
    throw new Error('useStudentQuiz must be used within a StudentQuizProvider');
  }
  return context;
};

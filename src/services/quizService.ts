/**
 * Quiz Service - Firebase Implementation
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  setDoc,
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Quiz, Question, Participant, Answer, QuizState } from '@/types/quiz';

// Data Converters
const quizConverter = {
  toFirestore: (data: Quiz) => ({
    ...data,
    updatedAt: serverTimestamp() as any,
    createdAt: data.createdAt || serverTimestamp() as any,
  }),
  fromFirestore: (snapshot: any, options: any) => {
    const data = snapshot.data(options);
    return {
      ...data,
      id: snapshot.id,
      createdAt: data.createdAt?.toDate(),
      updatedAt: data.updatedAt?.toDate()
    } as Quiz;
  }
};

const participantConverter = {
  toFirestore: (data: Participant) => ({
    ...data,
    joinedAt: data.joinedAt ? (data.joinedAt instanceof Date ? data.joinedAt : new Date(data.joinedAt)) : serverTimestamp(),
  }),
  fromFirestore: (snapshot: any, options: any) => {
    const data = snapshot.data(options);
    return {
      ...data,
      id: snapshot.id,
      joinedAt: data.joinedAt?.toDate()
    } as Participant;
  }
};

// ============ QUIZ OPERATIONS ============

export const getAllQuizzes = async (): Promise<Quiz[]> => {
  const q = query(collection(db, 'quizzes').withConverter(quizConverter));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data());
};

export const getQuizById = async (id: string): Promise<Quiz | null> => {
  const docRef = doc(db, 'quizzes', id).withConverter(quizConverter);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? docSnap.data() : null;
};

export const getStudentQuizById = async (id: string): Promise<Quiz | null> => {
  const docRef = doc(db, 'quizzes', id).withConverter(quizConverter);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  // Strip correct answers for students
  const secureQuestions = data.questions.map(q => {
    const { correctOptionId, ...rest } = q;
    return rest as Question; // Cast back to Question or create a StudentQuestion type
  });

  return { ...data, questions: secureQuestions };
};

export const createQuiz = async (title: string, description: string): Promise<Quiz> => {
  const newQuizData: Omit<Quiz, 'id'> = {
    title,
    description,
    code: Math.random().toString(36).substring(2, 8).toUpperCase(),
    questions: [],
    isActive: false,
    status: 'draft',
    settings: {
      defaultTimeLimit: 30,
      shuffleQuestions: false,
      shuffleOptions: false,
      showCorrectAnswer: true,
      allowLateJoin: true
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const docRef = await addDoc(collection(db, 'quizzes').withConverter(quizConverter), newQuizData as Quiz);
  return { ...newQuizData, id: docRef.id } as Quiz;
};

export const updateQuiz = async (id: string, updates: Partial<Quiz>): Promise<Quiz | null> => {
  const docRef = doc(db, 'quizzes', id).withConverter(quizConverter);
  await updateDoc(docRef, updates);
  return getQuizById(id);
};

export const deleteQuiz = async (id: string): Promise<boolean> => {
  try {
    await deleteDoc(doc(db, 'quizzes', id));
    return true;
  } catch (error) {
    console.error("Error deleting quiz:", error);
    return false;
  }
};

// ============ QUESTION OPERATIONS ============
// Note: In this data model, questions are array inside quiz. 
// Ideally should be subcollection, but keeping structure same for now or updating local array.
// For robust solution, we should update the whole questions array.

export const addQuestion = async (quizId: string): Promise<Question | null> => {
  const quiz = await getQuizById(quizId);
  if (!quiz) return null;

  const newQuestion: Question = {
    id: `q-${Date.now()}`,
    quizId,
    text: 'New Question',
    options: [
      { id: 'opt1', text: 'Option 1', order: 0 },
      { id: 'opt2', text: 'Option 2', order: 1 },
    ],
    correctOptionId: 'opt1',
    timeLimit: 30,
    order: quiz.questions.length
  };

  const updatedQuestions = [...quiz.questions, newQuestion];
  // Cast serverTimestamp to any to avoid Partial<Quiz> type mismatch
  await updateDoc(doc(db, 'quizzes', quizId), { questions: updatedQuestions, updatedAt: serverTimestamp() as any });
  return newQuestion;
};

export const updateQuestion = async (quizId: string, questionId: string, updates: Partial<Question>): Promise<Question | null> => {
  const quiz = await getQuizById(quizId);
  if (!quiz) return null;

  const questionIndex = quiz.questions.findIndex(q => q.id === questionId);
  if (questionIndex === -1) return null;

  const updatedQuestions = [...quiz.questions];
  updatedQuestions[questionIndex] = { ...updatedQuestions[questionIndex], ...updates };

  await updateDoc(doc(db, 'quizzes', quizId), { questions: updatedQuestions, updatedAt: serverTimestamp() as any });
  return updatedQuestions[questionIndex];
};

export const deleteQuestion = async (quizId: string, questionId: string): Promise<boolean> => {
  const quiz = await getQuizById(quizId);
  if (!quiz) return false;

  const updatedQuestions = quiz.questions.filter(q => q.id !== questionId);
  // Re-index order
  updatedQuestions.forEach((q, i) => q.order = i);

  await updateDoc(doc(db, 'quizzes', quizId), { questions: updatedQuestions, updatedAt: serverTimestamp() as any });
  return true;
};

// ============ PARTICIPANT OPERATIONS ============

export const joinQuiz = async (quizId: string, teamName: string, collegeName: string): Promise<Participant> => {
  // Check if participant already exists for this quiz with same details? 
  // For simplicity, just add new.

  const newParticipant: Omit<Participant, 'id'> = {
    quizId,
    name: teamName, // Map Team Name to existing name field
    registerNumber: 'N/A', // Deprecated but kept for type compatibility
    collegeName,
    joinedAt: new Date(),
    score: 0,
    totalTime: 0,
    status: 'waiting',
    warningCount: 0,
  };

  const docRef = await addDoc(collection(db, 'participants').withConverter(participantConverter), newParticipant as Participant);

  // Real-time listener in student component will handle updates, 
  // but we might want to update participant count in quizState atomically.
  // Instead of manual count, we rely on querying 'participants' collection.

  return { ...newParticipant, id: docRef.id } as Participant;
};

export const getParticipants = async (quizId: string): Promise<Participant[]> => {
  const q = query(
    collection(db, 'participants').withConverter(participantConverter),
    where('quizId', '==', quizId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data());
};

export const updateParticipant = async (participantId: string, updates: Partial<Participant>): Promise<Participant | null> => {
  const docRef = doc(db, 'participants', participantId).withConverter(participantConverter);
  await updateDoc(docRef, updates);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? docSnap.data() : null;
};

export const getParticipantById = async (participantId: string): Promise<Participant | null> => {
  const docRef = doc(db, 'participants', participantId).withConverter(participantConverter);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? docSnap.data() : null;
};

export const updateParticipantStatus = async (participantId: string, status: Participant['status'], warningCount: number) => {
  const docRef = doc(db, 'participants', participantId);
  await updateDoc(docRef, { status, warningCount });
};

// Real-time listener for Participants
export const subscribeToParticipants = (quizId: string, callback: (participants: Participant[]) => void) => {
  const q = query(
    collection(db, 'participants').withConverter(participantConverter),
    where('quizId', '==', quizId)
  );

  return onSnapshot(q, (snapshot) => {
    const participants = snapshot.docs.map(doc => doc.data());
    callback(participants);
  });
};

// ============ ANSWER OPERATIONS ============

export const submitAnswer = async (
  participantId: string,
  questionId: string,
  quizId: string,
  selectedOptionId: string | null,
  responseTime: number
): Promise<Answer> => {
  // Check correctness on server side or secure way? 
  // Here we do it client side for speed, but ideally Cloud Functions.
  const quiz = await getQuizById(quizId);
  const question = quiz?.questions.find(q => q.id === questionId);
  const isCorrect = question?.correctOptionId === selectedOptionId;

  const newAnswer: Omit<Answer, 'id'> = {
    participantId,
    questionId,
    quizId,
    selectedOptionId,
    isCorrect: isCorrect || false,
    responseTime,
    submittedAt: new Date(),
  };

  const docRef = await addDoc(collection(db, 'answers'), newAnswer);

  // Update participant score directly
  if (isCorrect) {
    const participantRef = doc(db, 'participants', participantId);
    const participantSnap = await getDoc(participantRef);
    if (participantSnap.exists()) {
      const pData = participantSnap.data() as Participant;
      await updateDoc(participantRef, {
        score: (pData.score || 0) + 100,
        totalTime: (pData.totalTime || 0) + responseTime
      });
    }
  }

  return { ...newAnswer, id: docRef.id } as Answer;
};

export const getAnswers = async (quizId: string): Promise<Answer[]> => {
  const q = query(
    collection(db, 'answers'),
    where('quizId', '==', quizId)
  );
  const snapshot = await getDocs(q);
  // Need to cast date manually if we don't use converter for answers
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      ...data,
      id: doc.id,
      submittedAt: data.submittedAt?.toDate()
    } as Answer;
  });
};

export const getParticipantAnswers = async (participantId: string): Promise<Answer[]> => {
  const q = query(
    collection(db, 'answers'),
    where('participantId', '==', participantId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      ...data,
      id: doc.id,
      submittedAt: data.submittedAt?.toDate()
    } as Answer;
  });
};

// ============ QUIZ STATE OPERATIONS (Real-time) ============

export const initializeQuizState = async (quizId: string): Promise<QuizState> => {
  const initialState: QuizState = {
    quizId,
    status: 'waiting',
    currentQuestionIndex: -1,
    questionStartTime: null,
    timeRemaining: 0,
    participantCount: 0,
  };

  const docRef = doc(db, 'quizStates', quizId);
  await setDoc(docRef, initialState);
  return initialState;
};

export const getQuizState = async (quizId: string): Promise<QuizState | null> => {
  const docRef = doc(db, 'quizStates', quizId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return initializeQuizState(quizId);
  }

  const data = docSnap.data();
  return {
    ...data,
    questionStartTime: data.questionStartTime?.toDate() || null
  } as QuizState;
};

// Real-time subscription for Student
export const subscribeToQuizState = (quizId: string, callback: (state: QuizState | null) => void) => {
  return onSnapshot(doc(db, 'quizStates', quizId), (doc) => {
    if (doc.exists()) {
      // Need to handle timestamps properly
      const data = doc.data();
      const state = {
        ...data,
        questionStartTime: data.questionStartTime?.toDate() || null
      } as QuizState;
      callback(state);
    } else {
      callback(null);
    }
  });
};

export const updateQuizState = async (quizId: string, updates: Partial<QuizState>): Promise<QuizState | null> => {
  const docRef = doc(db, 'quizStates', quizId);
  await updateDoc(docRef, updates);
  return getQuizState(quizId);
};

export const startQuiz = async (quizId: string): Promise<QuizState | null> => {
  const quiz = await getQuizById(quizId);
  if (!quiz || quiz.questions.length === 0) return null;

  return updateQuizState(quizId, {
    status: 'playing',
    currentQuestionIndex: 0,
    questionStartTime: new Date(),
    timeRemaining: quiz.questions[0].timeLimit,
  });
};

export const nextQuestion = async (quizId: string): Promise<QuizState | null> => {
  const quiz = await getQuizById(quizId);
  const state = await getQuizState(quizId);
  if (!quiz || !state) return null;

  const nextIndex = state.currentQuestionIndex + 1;

  if (nextIndex >= quiz.questions.length) {
    return updateQuizState(quizId, {
      status: 'completed',
      currentQuestionIndex: nextIndex,
      questionStartTime: null,
      timeRemaining: 0,
    });
  }

  return updateQuizState(quizId, {
    currentQuestionIndex: nextIndex,
    questionStartTime: new Date(),
    timeRemaining: quiz.questions[nextIndex].timeLimit,
  });
};

export const pauseQuiz = async (quizId: string): Promise<QuizState | null> => {
  return updateQuizState(quizId, { status: 'paused' });
};

export const resumeQuiz = async (quizId: string): Promise<QuizState | null> => {
  return updateQuizState(quizId, { status: 'playing' });
};

export const endQuiz = async (quizId: string): Promise<QuizState | null> => {
  return updateQuizState(quizId, { status: 'completed' });
};

// ============ LEADERBOARD ============

export const getLeaderboard = async (quizId: string) => {
  // Complex queries might need composite indexes in Firestore
  // For now, doing in-memory sort after fetching all participants of a quiz
  const allParticipants = await getParticipants(quizId);

  const sorted = allParticipants.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.totalTime - b.totalTime;
  });

  const quiz = await getQuizById(quizId);
  const totalQuestions = quiz?.questions.length || 0;

  // Ideally we should also fetch aggregated answers count, but doing simple mapping for now
  return sorted.map((p, index) => ({
    rank: index + 1,
    participant: p,
    correctAnswers: Math.floor(p.score / 100), // Approximation if 100 pts per question
    totalQuestions,
    averageTime: p.totalTime / (Math.floor(p.score / 100) || 1) // Rough approx
  }));
};

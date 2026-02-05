import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { StudentQuizProvider } from "@/contexts/QuizContext";
import ProtectedRoute from "@/components/ProtectedRoute";

// Pages
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Admin Pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import QuizCreate from "./pages/admin/QuizCreate";
import QuizControl from "./pages/admin/QuizControl";
import QuizResults from "./pages/admin/QuizResults";

// Student Pages
import StudentJoin from "./pages/student/StudentJoin";
import StudentQuiz from "./pages/student/StudentQuiz";
import StudentResults from "./pages/student/StudentResults";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <StudentQuizProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Home - Redirect to admin */}
              <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />

              {/* Admin Routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/quiz/create"
                element={
                  <ProtectedRoute>
                    <QuizCreate />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/quiz/:id/edit"
                element={
                  <ProtectedRoute>
                    <QuizCreate />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/quiz/:id/control"
                element={
                  <ProtectedRoute>
                    <QuizControl />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/quiz/:id/results"
                element={
                  <ProtectedRoute>
                    <QuizResults />
                  </ProtectedRoute>
                }
              />

              {/* Student Routes */}
              <Route path="/join/:quizId" element={<StudentJoin />} />
              <Route path="/quiz/:quizId" element={<StudentQuiz />} />
              <Route path="/results/:quizId" element={<StudentResults />} />

              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </StudentQuizProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

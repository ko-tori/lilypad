import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import { AuthPage } from './pages/AuthPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { GroupPage } from './pages/GroupPage';
import { TopicPage } from './pages/TopicPage';
import { JoinGroupPage } from './pages/JoinGroupPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, isPasswordRecovery } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f4ee] text-[#5c6e64]">
        <Loader2 className="h-6 w-6 animate-spin text-[#316950] mr-2.5" />
        <span className="text-sm">Loading LilyPad...</span>
      </div>
    );
  }

  if (isPasswordRecovery) {
    return <Navigate to="/reset-password" replace />;
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth?next=${next}`} replace />;
  }

  return <>{children}</>;
}

function PublicOnlyAuthRoute() {
  const { user, loading, isPasswordRecovery } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f4ee] text-[#5c6e64]">
        <Loader2 className="h-6 w-6 animate-spin text-[#316950]" />
      </div>
    );
  }
  if (isPasswordRecovery) {
    return <Navigate to="/reset-password" replace />;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <AuthPage />;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <NotificationProvider>
            <Routes>
              <Route path="/auth" element={<PublicOnlyAuthRoute />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/join/:code" element={<JoinGroupPage />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/groups/:groupId"
                element={
                  <ProtectedRoute>
                    <GroupPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/groups/:groupId/topics/:topicId"
                element={
                  <ProtectedRoute>
                    <TopicPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </NotificationProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

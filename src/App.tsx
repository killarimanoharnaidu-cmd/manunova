import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth';
import AppShell from './components/AppShell';
import { Spinner } from './components/ui';
import Landing from './pages/Landing';
import AuthPage from './pages/AuthPage';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Tutor from './pages/Tutor';
import Speaking from './pages/Speaking';
import Lessons from './pages/Lessons';
import LessonDetail from './pages/LessonDetail';
import Grammar from './pages/Grammar';
import Vocabulary from './pages/Vocabulary';
import Pronunciation from './pages/Pronunciation';
import Translation from './pages/Translation';
import Listening from './pages/Listening';
import Reading from './pages/Reading';
import Writing from './pages/Writing';
import Progress from './pages/Progress';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Premium from './pages/Premium';
import Admin from './pages/Admin';

function FullScreenLoader() {
  return (
    <div className="app-gradient flex min-h-dvh flex-col items-center justify-center gap-3">
      <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500 to-mint-500 text-2xl text-white shadow-xl">
        ✦
      </div>
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
        <Spinner /> Loading NOVA…
      </p>
    </div>
  );
}

export default function App() {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;

  const needsOnboarding = session && !session.profile?.onboardingComplete;

  return (
    <Routes>
      <Route path="/" element={session ? <Navigate to={needsOnboarding ? '/onboarding' : '/app'} replace /> : <Landing />} />
      <Route path="/login" element={session ? <Navigate to={needsOnboarding ? '/onboarding' : '/app'} replace /> : <AuthPage mode="login" />} />
      <Route path="/signup" element={session ? <Navigate to={needsOnboarding ? '/onboarding' : '/app'} replace /> : <AuthPage mode="signup" />} />
      <Route path="/forgot" element={session ? <Navigate to="/app" replace /> : <AuthPage mode="forgot" />} />
      <Route
        path="/onboarding"
        element={
          !session ? (
            <Navigate to="/login" replace state={{ from: '/onboarding' }} />
          ) : session.profile?.onboardingComplete ? (
            <Navigate to="/app" replace />
          ) : (
            <Onboarding />
          )
        }
      />
      <Route
        path="/app"
        element={
          !session ? (
            <Navigate to="/login" replace state={{ from: location.pathname }} />
          ) : needsOnboarding ? (
            <Navigate to="/onboarding" replace />
          ) : (
            <AppShell />
          )
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="tutor" element={<Tutor />} />
        <Route path="speaking" element={<Speaking />} />
        <Route path="lessons" element={<Lessons />} />
        <Route path="lessons/:id" element={<LessonDetail />} />
        <Route path="grammar" element={<Grammar />} />
        <Route path="vocabulary" element={<Vocabulary />} />
        <Route path="pronunciation" element={<Pronunciation />} />
        <Route path="translation" element={<Translation />} />
        <Route path="listening" element={<Listening />} />
        <Route path="reading" element={<Reading />} />
        <Route path="writing" element={<Writing />} />
        <Route path="progress" element={<Progress />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="premium" element={<Premium />} />
        <Route path="admin" element={session.user.role === 'admin' ? <Admin /> : <Navigate to="/app" replace />} />
      </Route>
      <Route path="*" element={<Navigate to={session ? '/app' : '/'} replace />} />
    </Routes>
  );
}

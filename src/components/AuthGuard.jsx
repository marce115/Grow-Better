import { useAuth } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { Loader2 } from 'lucide-react';

export function AuthGuard({ children, theme, toggleTheme, accent }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-500" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Memeriksa sesi...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage theme={theme} toggleTheme={toggleTheme} accent={accent} />;
  }

  return children;
}


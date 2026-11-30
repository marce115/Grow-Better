import { useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AuthGuard } from './components/AuthGuard';
import { Layout } from './components/Layout';
import { useTheme } from './hooks/useTheme';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useHabitData } from './hooks/useHabitData';
import { DashboardPage } from './pages/DashboardPage';
import { HabitsPage } from './pages/HabitsPage';
import { TrackerPage } from './pages/TrackerPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { JournalPage } from './pages/JournalPage';
import { SettingsPage } from './pages/SettingsPage';

function WorkspaceApp({ theme, setTheme, toggleTheme, accent, setAccent }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [journalDate, setJournalDate] = useState(null);
  const isOnline = useOnlineStatus();
  const {
    habits,
    reasons,
    logs,
    reflections,
    categories,
    loading,
    saving,
    error,
    refresh,
    createHabit,
    updateHabit,
    deleteHabit,
    upsertDailyLog,
    createReason,
    updateReason,
    deleteReason,
    upsertReflection,
    createCategory,
    deleteCategory,
  } = useHabitData();

  const handleOpenJournalDate = (dateStr) => {
    setJournalDate(dateStr);
    setActiveTab('journal');
  };

  return (
    <Layout
      activeTab={activeTab}
      onNavigate={setActiveTab}
      theme={theme}
      toggleTheme={toggleTheme}
      accent={accent}
      isOnline={isOnline}
      saving={saving}
    >
      {loading ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-500" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Menyinkronkan data dari Supabase...
          </p>
        </div>
      ) : error ? (
        <div className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            Gagal memuat data
          </p>
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba Lagi
          </button>
        </div>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <DashboardPage
              habits={habits}
              logs={logs}
              reasons={reasons}
              onUpsertLog={upsertDailyLog}
              onCreateReason={createReason}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'habits' && (
            <HabitsPage
              habits={habits}
              categories={categories}
              onCreate={createHabit}
              onUpdate={updateHabit}
              onDelete={deleteHabit}
              accent={accent}
            />
          )}

          {activeTab === 'tracker' && (
            <TrackerPage
              habits={habits}
              logs={logs}
              reasons={reasons}
              onUpsertLog={upsertDailyLog}
              onCreateReason={createReason}
              onNavigateHabits={() => setActiveTab('habits')}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsPage
              habits={habits}
              logs={logs}
              reasons={reasons}
              onOpenJournalDate={handleOpenJournalDate}
            />
          )}

          {activeTab === 'journal' && (
            <JournalPage
              reflections={reflections}
              onUpsertReflection={upsertReflection}
              initialDate={journalDate}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              theme={theme}
              setTheme={setTheme}
              accent={accent}
              setAccent={setAccent}
              categories={categories}
              reasons={reasons}
              onCreateCategory={createCategory}
              onDeleteCategory={deleteCategory}
              onCreateReason={createReason}
              onUpdateReason={updateReason}
              onDeleteReason={deleteReason}
            />
          )}
        </>
      )}
    </Layout>
  );
}

export default function App() {
  const { theme, setTheme, toggleTheme, accent, setAccent } = useTheme();

  return (
    <ToastProvider>
      <AuthProvider>
        <AuthGuard theme={theme} toggleTheme={toggleTheme} accent={accent}>
          <WorkspaceApp
            theme={theme}
            setTheme={setTheme}
            toggleTheme={toggleTheme}
            accent={accent}
            setAccent={setAccent}
          />
        </AuthGuard>
      </AuthProvider>
    </ToastProvider>
  );
}


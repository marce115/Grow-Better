import { Suspense, lazy, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AuthGuard } from './components/AuthGuard';
import { Layout } from './components/Layout';
import { useTheme } from './hooks/useTheme';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useHabitData } from './hooks/useHabitData';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useReminder } from './hooks/useReminder';
import { DashboardPage } from './pages/DashboardPage';

const HabitsPage = lazy(() =>
  import('./pages/HabitsPage').then((m) => ({ default: m.HabitsPage }))
);
const TrackerPage = lazy(() =>
  import('./pages/TrackerPage').then((m) => ({ default: m.TrackerPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const JournalPage = lazy(() =>
  import('./pages/JournalPage').then((m) => ({ default: m.JournalPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function PageFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
    </div>
  );
}

function WorkspaceApp({ theme, setTheme, toggleTheme, accent, setAccent }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [journalDate, setJournalDate] = useState(null);
  const isOnline = useOnlineStatus();
  const pwaInstall = usePwaInstall();
  const reminderCtrl = useReminder();

  const {
    habits,
    reasons,
    logs,
    reflections,
    categories,
    loading,
    saving,
    error,
    allLogsLoaded,
    refresh,
    loadFullHistory,
    createHabit,
    updateHabit,
    deleteHabit,
    upsertDailyLog,
    deleteDailyLog,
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
      canInstall={pwaInstall.canInstall}
      onInstallApp={pwaInstall.promptInstall}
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
        <Suspense fallback={<PageFallback />}>
          {activeTab === 'dashboard' && (
            <DashboardPage
              habits={habits}
              logs={logs}
              reasons={reasons}
              onUpsertLog={upsertDailyLog}
              onDeleteLog={deleteDailyLog}
              onCreateReason={createReason}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'habits' && (
            <HabitsPage
              habits={habits}
              logs={logs}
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
              onDeleteLog={deleteDailyLog}
              onCreateReason={createReason}
              onNavigateHabits={() => setActiveTab('habits')}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsPage
              habits={habits}
              logs={logs}
              reasons={reasons}
              allLogsLoaded={allLogsLoaded}
              onLoadFullHistory={loadFullHistory}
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
              habits={habits}
              logs={logs}
              reflections={reflections}
              pwaInstall={pwaInstall}
              reminderCtrl={reminderCtrl}
              onCreateCategory={createCategory}
              onDeleteCategory={deleteCategory}
              onCreateReason={createReason}
              onUpdateReason={updateReason}
              onDeleteReason={deleteReason}
            />
          )}
        </Suspense>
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

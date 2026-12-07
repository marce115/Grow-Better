import { useMemo, useState } from 'react';
import {
  Flame,
  Trophy,
  CheckCircle2,
  XCircle,
  MinusCircle,
  TrendingUp,
  BarChart3,
  BookText,
  ArrowRight,
  ListChecks,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { formatDisplayDate, getTimeGreeting, getTodayString } from '../lib/dateUtils';
import {
  buildWeeklyPerformance,
  calculateCurrentStreak,
  calculateHabitStreak,
  calculateLongestStreak,
  calculateSuccessRate,
  isHabitScheduledForDate,
} from '../lib/analytics';
import { HabitChecklistItem } from '../components/HabitChecklistItem';
import { FailureTagModal } from '../components/FailureTagModal';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';

export function DashboardPage({
  habits,
  logs,
  reasons,
  onUpsertLog,
  onDeleteLog,
  onCreateReason,
  onNavigate,
}) {
  const { addToast } = useToast();
  const today = getTodayString();
  const [savingHabitId, setSavingHabitId] = useState(null);
  const [failureModalHabit, setFailureModalHabit] = useState(null);

  const activeHabits = useMemo(() => habits.filter((h) => h.is_active), [habits]);
  const todayHabits = useMemo(
    () => activeHabits.filter((h) => isHabitScheduledForDate(h, today)),
    [activeHabits, today]
  );

  const reasonMap = useMemo(() => new Map(reasons.map((r) => [r.id, r])), [reasons]);
  const streakMap = useMemo(() => {
    const map = new Map();
    for (const h of todayHabits) {
      map.set(h.id, calculateHabitStreak(h, logs));
    }
    return map;
  }, [todayHabits, logs]);

  const todayLogMap = useMemo(() => {
    const map = new Map();
    for (const l of logs) {
      if (l.log_date === today) {
        map.set(l.habit_id, l);
      }
    }
    return map;
  }, [logs, today]);

  const todayStats = useMemo(() => {
    let completed = 0;
    let failed = 0;
    let skipped = 0;
    for (const l of todayLogMap.values()) {
      if (l.status === 'completed') completed += 1;
      else if (l.status === 'failed') failed += 1;
      else if (l.status === 'skipped') skipped += 1;
    }
    return {
      totalHabits: todayHabits.length,
      completed,
      failed,
      skipped,
      successRate: calculateSuccessRate(completed, failed),
    };
  }, [todayHabits.length, todayLogMap]);

  const currentStreak = useMemo(() => calculateCurrentStreak(logs), [logs]);
  const longestStreak = useMemo(() => calculateLongestStreak(logs), [logs]);
  const weeklyData = useMemo(() => buildWeeklyPerformance(logs, today), [logs, today]);
  const hasWeeklyData = weeklyData.some((d) => d.completed + d.failed + d.skipped > 0);

  const handleStatusChange = async (habitId, status, reasonId = null, note = null) => {
    setSavingHabitId(habitId);
    try {
      await onUpsertLog({
        habitId,
        logDate: today,
        status,
        reasonId,
        note,
      });
      addToast(
        status === 'completed'
          ? 'Habit selesai dicatat!'
          : status === 'skipped'
          ? 'Habit ditandai izin.'
          : 'Kegagalan & alasan tersimpan.'
      );
    } catch (err) {
      addToast(err.message || 'Gagal menyimpan ke Supabase.', 'error');
      throw err;
    } finally {
      setSavingHabitId(null);
    }
  };

  const handleClearStatus = async (habitId) => {
    setSavingHabitId(habitId);
    try {
      await onDeleteLog({ habitId, logDate: today });
      addToast('Status hari ini direset.', 'info');
    } catch (err) {
      addToast(err.message || 'Gagal mereset status.', 'error');
    } finally {
      setSavingHabitId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Streaks */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {formatDisplayDate(today)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {getTimeGreeting()}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Current Streak</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Longest Streak</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {longestStreak} {longestStreak === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Summary Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Scheduled Today</span>
            <ListChecks className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">{todayStats.totalHabits}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed Today</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {todayStats.completed}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Failed Today</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
            {todayStats.failed}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Skipped Today</span>
            <MinusCircle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {todayStats.skipped}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Today&apos;s Success Rate
            </span>
            <TrendingUp className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {todayStats.successRate !== null ? `${todayStats.successRate}%` : '—'}
          </p>
        </div>
      </div>

      {/* Main Grid: Daily Checklist + Weekly Performance & Quick Access */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Daily Habit Checklist</h2>
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Buka Tracker Lengkap &rarr;
            </button>
          </div>

          {todayHabits.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title={activeHabits.length === 0 ? 'Belum ada habit aktif' : 'Tidak ada habit terjadwal hari ini'}
              description={
                activeHabits.length === 0
                  ? 'Buat kebiasaan pertamamu untuk mulai melacak konsistensi dan menganalisis penyebab kegagalan.'
                  : 'Semua habit aktif Anda tidak dijadwalkan untuk hari ini. Buka Tracker jika ingin mencatat di luar jadwal.'
              }
              action={
                <button
                  type="button"
                  onClick={() => onNavigate(activeHabits.length === 0 ? 'habits' : 'tracker')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  {activeHabits.length === 0 ? 'Tambah Habit' : 'Buka Tracker'}
                </button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {todayHabits.map((habit) => {
                const log = todayLogMap.get(habit.id);
                const reason = log?.reason_id ? reasonMap.get(log.reason_id) : null;
                return (
                  <HabitChecklistItem
                    key={habit.id}
                    habit={habit}
                    log={log}
                    reason={reason}
                    streak={streakMap.get(habit.id)}
                    isSaving={savingHabitId === habit.id}
                    onCompleted={() => handleStatusChange(habit.id, 'completed')}
                    onFailedClick={() => setFailureModalHabit(habit)}
                    onSkipped={() => handleStatusChange(habit.id, 'skipped')}
                    onClear={() => handleClearStatus(habit.id)}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Weekly Performance + Quick Access */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold">Weekly Performance (7 Hari)</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Completed vs Failed
            </p>

            {!hasWeeklyData ? (
              <div className="flex h-48 items-center justify-center text-center text-xs text-slate-400">
                Belum ada log aktivitas dalam 7 hari terakhir.
              </div>
            ) : (
              <div className="mt-4 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <Tooltip
                      cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Quick Access */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-emerald-400/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Failure Analytics</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Lihat pola kegagalan &amp; heatmap
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-emerald-400/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <BookText className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Daily Reflection</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Catat micro-journal hari ini
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Failure Tagging Modal */}
      <FailureTagModal
        open={Boolean(failureModalHabit)}
        habit={failureModalHabit}
        reasons={reasons}
        initialReasonId={failureModalHabit ? todayLogMap.get(failureModalHabit.id)?.reason_id : null}
        initialNote={failureModalHabit ? todayLogMap.get(failureModalHabit.id)?.note || '' : ''}
        onCreateReason={onCreateReason}
        onSelectReason={async (reasonId, note) => {
          await handleStatusChange(failureModalHabit.id, 'failed', reasonId, note);
          setFailureModalHabit(null);
        }}
        onCancel={() => setFailureModalHabit(null)}
      />
    </div>
  );
}

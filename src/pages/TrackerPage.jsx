import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarCheck2, Plus } from 'lucide-react';
import { addDays, formatDisplayDate, formatLocalDate, getTodayString } from '../lib/dateUtils';
import {
  calculateHabitStreak,
  calculateSuccessRate,
  isHabitScheduledForDate,
} from '../lib/analytics';
import { HabitChecklistItem } from '../components/HabitChecklistItem';
import { FailureTagModal } from '../components/FailureTagModal';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';

export function TrackerPage({
  habits,
  logs,
  reasons,
  onUpsertLog,
  onDeleteLog,
  onCreateReason,
  onNavigateHabits,
}) {
  const { addToast } = useToast();
  const today = getTodayString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [showUnscheduled, setShowUnscheduled] = useState(false);
  const [savingHabitId, setSavingHabitId] = useState(null);
  const [failureModalHabit, setFailureModalHabit] = useState(null);

  const activeHabits = useMemo(() => habits.filter((h) => h.is_active), [habits]);
  const scheduledHabits = useMemo(
    () =>
      showUnscheduled
        ? activeHabits
        : activeHabits.filter((h) => isHabitScheduledForDate(h, selectedDate)),
    [activeHabits, selectedDate, showUnscheduled]
  );

  const hasUnscheduled = useMemo(
    () => activeHabits.some((h) => !isHabitScheduledForDate(h, selectedDate)),
    [activeHabits, selectedDate]
  );

  const reasonMap = useMemo(() => new Map(reasons.map((r) => [r.id, r])), [reasons]);
  const streakMap = useMemo(() => {
    const map = new Map();
    for (const h of activeHabits) {
      map.set(h.id, calculateHabitStreak(h, logs));
    }
    return map;
  }, [activeHabits, logs]);

  const dateLogMap = useMemo(() => {
    const map = new Map();
    for (const l of logs) {
      if (l.log_date === selectedDate) {
        map.set(l.habit_id, l);
      }
    }
    return map;
  }, [logs, selectedDate]);

  const summary = useMemo(() => {
    let completed = 0;
    let failed = 0;
    let skipped = 0;
    for (const h of scheduledHabits) {
      const st = dateLogMap.get(h.id)?.status;
      if (st === 'completed') completed += 1;
      else if (st === 'failed') failed += 1;
      else if (st === 'skipped') skipped += 1;
    }
    return {
      completed,
      failed,
      skipped,
      rate: calculateSuccessRate(completed, failed),
    };
  }, [scheduledHabits, dateLogMap]);

  const handleStatusChange = async (habitId, status, reasonId = null, note = null) => {
    setSavingHabitId(habitId);
    try {
      await onUpsertLog({
        habitId,
        logDate: selectedDate,
        status,
        reasonId,
        note,
      });
      addToast(
        status === 'completed'
          ? 'Ditandai selesai!'
          : status === 'skipped'
          ? 'Ditandai izin (skipped).'
          : 'Kegagalan & alasan berhasil dicatat.'
      );
    } catch (err) {
      addToast(err.message || 'Gagal menyimpan status ke Supabase.', 'error');
      throw err;
    } finally {
      setSavingHabitId(null);
    }
  };

  const handleClearStatus = async (habitId) => {
    setSavingHabitId(habitId);
    try {
      await onDeleteLog({ habitId, logDate: selectedDate });
      addToast('Status hari ini direset.', 'info');
    } catch (err) {
      addToast(err.message || 'Gagal mereset status.', 'error');
    } finally {
      setSavingHabitId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daily Habit Tracker</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {formatDisplayDate(selectedDate)}
            {selectedDate === today && (
              <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                Hari Ini
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate(formatLocalDate(addDays(selectedDate, -1)))}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <input
            type="date"
            value={selectedDate}
            max={today}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          />

          <button
            type="button"
            disabled={selectedDate >= today}
            onClick={() => setSelectedDate(formatLocalDate(addDays(selectedDate, 1)))}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Completed</p>
          <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {summary.completed}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Failed</p>
          <p className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">{summary.failed}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Skipped</p>
          <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">
            {summary.skipped}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Success Rate</p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {summary.rate !== null ? `${summary.rate}%` : '—'}
          </p>
        </div>
      </div>

      {hasUnscheduled && (
        <div className="flex justify-end">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <input
              type="checkbox"
              checked={showUnscheduled}
              onChange={(e) => setShowUnscheduled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Tampilkan habit di luar jadwal hari ini
          </label>
        </div>
      )}

      {/* Checklist */}
      {scheduledHabits.length === 0 ? (
        <EmptyState
          icon={CalendarCheck2}
          title={activeHabits.length === 0 ? 'Belum ada habit aktif' : 'Tidak ada habit terjadwal hari ini'}
          description={
            activeHabits.length === 0
              ? 'Tambahkan atau aktifkan habit di menu My Habits untuk mulai melacak progres harianmu.'
              : 'Semua habit aktif Anda tidak dijadwalkan untuk hari ini. Aktifkan opsi di atas jika tetap ingin mencatat.'
          }
          action={
            activeHabits.length === 0 ? (
              <button
                type="button"
                onClick={onNavigateHabits}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Kelola Habits
              </button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          {scheduledHabits.map((habit) => {
            const log = dateLogMap.get(habit.id);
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

      {/* Quick Failure Tagging Modal */}
      <FailureTagModal
        open={Boolean(failureModalHabit)}
        habit={failureModalHabit}
        reasons={reasons}
        initialReasonId={failureModalHabit ? dateLogMap.get(failureModalHabit.id)?.reason_id : null}
        initialNote={failureModalHabit ? dateLogMap.get(failureModalHabit.id)?.note || '' : ''}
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

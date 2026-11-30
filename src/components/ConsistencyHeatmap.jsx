import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, XCircle, MinusCircle, BookText } from 'lucide-react';
import {
  addDays,
  formatDisplayDate,
  formatLocalDate,
  getTodayString,
  parseLocalDate,
} from '../lib/dateUtils';
import { calculateSuccessRate, groupLogsByDate } from '../lib/analytics';

const RANGE_OPTIONS = [
  { label: '1 Bulan', days: 30 },
  { label: '3 Bulan', days: 90 },
  { label: '6 Bulan', days: 180 },
  { label: '1 Tahun', days: 365 },
];

function getCellColor(rate, hasEvaluated) {
  if (!hasEvaluated) {
    return 'bg-slate-100 dark:bg-slate-800/80 border-slate-200/70 dark:border-slate-700/50';
  }
  if (rate >= 90) return 'bg-emerald-600 border-emerald-500';
  if (rate >= 70) return 'bg-emerald-500 border-emerald-400';
  if (rate >= 40) return 'bg-amber-400 border-amber-300 dark:bg-amber-500 dark:border-amber-400';
  return 'bg-rose-500 border-rose-400';
}

export function ConsistencyHeatmap({ habits, logs, reasons, onOpenJournalDate }) {
  const [rangeDays, setRangeDays] = useState(90);
  const [selectedDate, setSelectedDate] = useState(null);

  const byDate = useMemo(() => groupLogsByDate(logs), [logs]);
  const habitMap = useMemo(() => new Map(habits.map((h) => [h.id, h])), [habits]);
  const reasonMap = useMemo(() => new Map(reasons.map((r) => [r.id, r])), [reasons]);

  const weeks = useMemo(() => {
    const today = parseLocalDate(getTodayString());
    const rawStart = addDays(today, -(rangeDays - 1));
    // Align grid start to Sunday for clean GitHub-style columns
    const startOffset = rawStart.getDay();
    const gridStart = addDays(rawStart, -startOffset);

    const cols = [];
    let cursor = gridStart;
    while (cursor <= today) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        if (cursor <= today && cursor >= rawStart) {
          const dateStr = formatLocalDate(cursor);
          const entry = byDate.get(dateStr) ?? { completed: 0, failed: 0, skipped: 0, logs: [] };
          const rate = calculateSuccessRate(entry.completed, entry.failed);
          week.push({
            date: dateStr,
            inRange: true,
            completed: entry.completed,
            failed: entry.failed,
            skipped: entry.skipped,
            rate,
            hasEvaluated: entry.completed + entry.failed > 0,
            logs: entry.logs,
          });
        } else {
          week.push({ date: formatLocalDate(cursor), inRange: false });
        }
        cursor = addDays(cursor, 1);
      }
      cols.push(week);
    }
    return cols;
  }, [byDate, rangeDays]);

  const selectedEntry = useMemo(() => {
    if (!selectedDate) return null;
    const entry = byDate.get(selectedDate) ?? { completed: 0, failed: 0, skipped: 0, logs: [] };
    return {
      date: selectedDate,
      ...entry,
      rate: calculateSuccessRate(entry.completed, entry.failed),
    };
  }, [byDate, selectedDate]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-emerald-500" />
          <div>
            <h2 className="text-base font-semibold">Consistency Heatmap</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Success Rate = Completed / (Completed + Failed). Klik kotak tanggal untuk detail.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              type="button"
              onClick={() => setRangeDays(opt.days)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                rangeDays === opt.days
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="mt-5 overflow-x-auto pb-2">
        <div className="inline-flex gap-1">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1">
              {week.map((cell) => {
                if (!cell.inRange) {
                  return <div key={cell.date} className="h-3.5 w-3.5 rounded-[3px] opacity-0" />;
                }
                const isSelected = selectedDate === cell.date;
                const tooltip = cell.hasEvaluated
                  ? `${cell.date}: ${cell.rate}% (${cell.completed} selesai, ${cell.failed} gagal)`
                  : cell.skipped > 0
                  ? `${cell.date}: ${cell.skipped} izin (tidak dihitung)`
                  : `${cell.date}: Tidak ada aktivitas`;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    title={tooltip}
                    onClick={() => setSelectedDate(cell.date)}
                    className={`h-3.5 w-3.5 rounded-[3px] border transition-transform hover:scale-125 ${getCellColor(
                      cell.rate,
                      cell.hasEvaluated
                    )} ${isSelected ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-white dark:ring-offset-slate-900' : ''}`}
                    aria-label={tooltip}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>Kotak abu-abu = tidak ada aktivitas / hanya skipped</span>
        <div className="flex items-center gap-2">
          <span>Kurang</span>
          <span className="h-3 w-3 rounded-[2px] bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:border-slate-700" title="No activity" />
          <span className="h-3 w-3 rounded-[2px] bg-rose-500" title="< 40%" />
          <span className="h-3 w-3 rounded-[2px] bg-amber-400" title="40% - 69%" />
          <span className="h-3 w-3 rounded-[2px] bg-emerald-500" title="70% - 89%" />
          <span className="h-3 w-3 rounded-[2px] bg-emerald-600" title="90% - 100%" />
          <span>Konsisten</span>
        </div>
      </div>

      {/* Selected Day Detail Panel */}
      {selectedEntry && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">{formatDisplayDate(selectedEntry.date)}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Success Rate:{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedEntry.rate !== null ? `${selectedEntry.rate}%` : '—'}
                </span>{' '}
                &bull; {selectedEntry.completed} Completed, {selectedEntry.failed} Failed,{' '}
                {selectedEntry.skipped} Skipped
              </p>
            </div>
            {onOpenJournalDate && (
              <button
                type="button"
                onClick={() => onOpenJournalDate(selectedEntry.date)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <BookText className="h-3.5 w-3.5 text-emerald-500" />
                Buka Refleksi Tanggal Ini
              </button>
            )}
          </div>

          {selectedEntry.logs.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">Tidak ada catatan habit pada tanggal ini.</p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {selectedEntry.logs.map((l) => {
                const habit = habitMap.get(l.habit_id);
                const reason = l.reason_id ? reasonMap.get(l.reason_id) : null;
                return (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {habit?.name ?? 'Deleted Habit'}
                      </p>
                      {reason && (
                        <span
                          className="mt-0.5 inline-block rounded-full px-1.5 py-0.2 text-[10px] font-medium text-white"
                          style={{ backgroundColor: reason.color }}
                        >
                          {reason.label}
                        </span>
                      )}
                    </div>
                    {l.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : l.status === 'failed' ? (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    ) : (
                      <MinusCircle className="h-4 w-4 shrink-0 text-amber-500" />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


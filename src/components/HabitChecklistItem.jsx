import { Check, X, MinusCircle, Loader2, Flame, RotateCcw } from 'lucide-react';
import { HabitIcon } from './HabitIcon';

export function HabitChecklistItem({
  habit,
  log,
  reason,
  streak,
  isSaving,
  onCompleted,
  onFailedClick,
  onSkipped,
  onClear,
}) {
  const status = log?.status;

  return (
    <div className="group flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
            status === 'completed'
              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
              : status === 'failed'
              ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
              : status === 'skipped'
              ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          <HabitIcon name={habit.icon} className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {habit.name}
            </h4>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              {habit.category}
            </span>
            {streak?.current > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400"
                title={`Streak saat ini: ${streak.current} hari (Terpanjang: ${streak.longest} hari)`}
              >
                <Flame className="h-3 w-3" />
                {streak.current}d
              </span>
            )}
          </div>

          {status === 'failed' && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {reason ? (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                  style={{ backgroundColor: reason.color }}
                >
                  {reason.label}
                </span>
              ) : (
                <span className="text-xs text-rose-500">Gagal — klik Failed untuk pilih alasan</span>
              )}
              {log?.note && (
                <span className="truncate text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                  &ldquo;{log.note}&rdquo;
                </span>
              )}
              {onClear && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={onClear}
                  title="Reset status hari ini"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  Reset
                </button>
              )}
            </div>
          )}
        </div>

        {isSaving && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400 sm:hidden" />}
      </div>

      <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:items-center">
        {isSaving && <Loader2 className="hidden h-4 w-4 animate-spin text-slate-400 mr-1 sm:block" />}

        <button
          type="button"
          disabled={isSaving}
          onClick={status === 'completed' && onClear ? onClear : onCompleted}
          title={status === 'completed' && onClear ? 'Klik lagi untuk reset status' : 'Tandai selesai'}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all disabled:opacity-60 sm:px-3 ${
            status === 'completed'
              ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
              : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400'
          }`}
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Completed</span>
        </button>

        <button
          type="button"
          disabled={isSaving}
          onClick={onFailedClick}
          title="Tandai gagal & pilih alasan"
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all disabled:opacity-60 sm:px-3 ${
            status === 'failed'
              ? 'bg-rose-600 text-white shadow-xs hover:bg-rose-700'
              : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-400'
          }`}
        >
          <X className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Failed</span>
        </button>

        <button
          type="button"
          disabled={isSaving}
          onClick={status === 'skipped' && onClear ? onClear : onSkipped}
          title={status === 'skipped' && onClear ? 'Klik lagi untuk reset status' : 'Tandai izin'}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all disabled:opacity-60 sm:px-3 ${
            status === 'skipped'
              ? 'bg-amber-500 text-white shadow-xs hover:bg-amber-600'
              : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/15 dark:hover:text-amber-400'
          }`}
        >
          <MinusCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Skipped</span>
        </button>
      </div>
    </div>
  );
}

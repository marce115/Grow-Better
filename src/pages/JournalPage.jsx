import { useEffect, useMemo, useRef, useState } from 'react';
import { BookText, Check, Loader2, Sparkles } from 'lucide-react';
import { JOURNAL_PROMPTS } from '../lib/constants';
import { formatDisplayDate, getTodayString } from '../lib/dateUtils';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';

const MAX_CHARS = 500;

export function JournalPage({ reflections, onUpsertReflection, initialDate }) {
  const { addToast } = useToast();
  const today = getTodayString();
  const [selectedDate, setSelectedDate] = useState(initialDate || today);
  const [note, setNote] = useState('');
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
  const skipNextAutoSave = useRef(true);

  useEffect(() => {
    if (initialDate) setSelectedDate(initialDate);
  }, [initialDate]);

  const reflectionMap = useMemo(() => {
    const map = new Map();
    for (const r of reflections) {
      map.set(r.log_date, r);
    }
    return map;
  }, [reflections]);

  useEffect(() => {
    skipNextAutoSave.current = true;
    const existing = reflectionMap.get(selectedDate);
    setNote(existing?.note ?? '');
    setSaveState('idle');
  }, [selectedDate, reflectionMap]);

  // Debounced auto-save
  useEffect(() => {
    if (skipNextAutoSave.current) {
      skipNextAutoSave.current = false;
      return;
    }

    const existingNote = reflectionMap.get(selectedDate)?.note ?? '';
    if (note === existingNote) return;

    const timer = setTimeout(async () => {
      setSaveState('saving');
      try {
        await onUpsertReflection({ logDate: selectedDate, note });
        setSaveState('saved');
      } catch (err) {
        setSaveState('error');
        addToast(err.message || 'Gagal menyimpan refleksi.', 'error');
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [note, selectedDate, reflectionMap, onUpsertReflection, addToast]);

  const handleManualSave = async () => {
    setSaveState('saving');
    try {
      await onUpsertReflection({ logDate: selectedDate, note });
      setSaveState('saved');
      addToast('Refleksi harian tersimpan.');
    } catch (err) {
      setSaveState('error');
      addToast(err.message || 'Gagal menyimpan refleksi.', 'error');
    }
  };

  const insertPrompt = (promptText) => {
    const prefix = note.trim() ? `${note.trim()}\n` : '';
    const next = `${prefix}${promptText} `.slice(0, MAX_CHARS);
    setNote(next);
  };

  const sortedHistory = useMemo(
    () =>
      [...reflections]
        .filter((r) => r.note && r.note.trim().length > 0)
        .sort((a, b) => b.log_date.localeCompare(a.log_date)),
    [reflections]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daily Reflection</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Micro-journaling singkat (maksimal 500 karakter) yang tersimpan otomatis ke cloud.
          </p>
        </div>

        <input
          type="date"
          value={selectedDate}
          max={today}
          onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Editor */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">{formatDisplayDate(selectedDate)}</h2>
            <div className="flex items-center gap-2 text-xs">
              {saveState === 'saving' && (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Menyimpan...
                </span>
              )}
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5" />
                  Tersimpan
                </span>
              )}
              {saveState === 'error' && (
                <span className="text-rose-500">Gagal menyimpan</span>
              )}
            </div>
          </div>

          {/* Prompts */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Panduan refleksi (klik untuk menyisipkan):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {JOURNAL_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => insertPrompt(p)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  + {p}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={6}
            maxLength={MAX_CHARS}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Tulis 2-3 kalimat refleksi singkat hari ini..."
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
          />

          <div className="flex items-center justify-between">
            <span
              className={`text-xs ${
                note.length >= MAX_CHARS ? 'font-semibold text-rose-500' : 'text-slate-400'
              }`}
            >
              {note.length} / {MAX_CHARS} karakter
            </span>
            <button
              type="button"
              onClick={handleManualSave}
              disabled={saveState === 'saving'}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              Simpan Sekarang
            </button>
          </div>
        </div>

        {/* History */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Riwayat Refleksi</h2>
          {sortedHistory.length === 0 ? (
            <EmptyState
              icon={BookText}
              title="Belum ada refleksi"
              description="Catatan refleksi harianmu akan muncul di sini."
            />
          ) : (
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {sortedHistory.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedDate(item.log_date)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                    selectedDate === item.log_date
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatDisplayDate(item.log_date)}
                  </p>
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.note}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


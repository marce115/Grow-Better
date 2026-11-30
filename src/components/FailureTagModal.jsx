import { useState, useEffect } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { Modal } from './Modal';
import { REASON_COLORS } from '../lib/constants';

export function FailureTagModal({
  open,
  habit,
  reasons,
  initialReasonId = null,
  initialNote = '',
  onSelectReason,
  onCreateReason,
  onCancel,
}) {
  const [note, setNote] = useState(initialNote || '');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState(REASON_COLORS[0]);
  const [creating, setCreating] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setNote(initialNote || '');
      setShowAddForm(false);
      setNewLabel('');
      setError('');
      setSubmittingId(null);
    }
  }, [open, initialNote]);

  const handlePick = async (reasonId) => {
    setSubmittingId(reasonId);
    setError('');
    try {
      await onSelectReason(reasonId, note);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan alasan kegagalan.');
      setSubmittingId(null);
    }
  };

  const handleAddNew = async (e) => {
    e.preventDefault();
    if (!newLabel.trim()) {
      setError('Nama alasan wajib diisi.');
      return;
    }
    setCreating(true);
    setError('');
    try {
      const created = await onCreateReason({ label: newLabel.trim(), color: newColor });
      setNewLabel('');
      setShowAddForm(false);
      // Optionally immediately pick the newly created reason? Let user click or auto-pick:
      await handlePick(created.id);
    } catch (err) {
      setError(err.message || 'Gagal menambah alasan baru.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="Kenapa habit ini gagal?"
      subtitle={habit ? `Habit: ${habit.name} — Pilih satu alasan dengan sekali klik` : ''}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        {/* Optional note before 1-click selection */}
        <div>
          <label
            htmlFor="failure-note"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Catatan tambahan (opsional)
          </label>
          <input
            id="failure-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder="Misal: lembur sampai malam, lupa bawa perlengkapan..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
          />
        </div>

        {/* One-click reason buttons */}
        <div>
          <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            Pilih Alasan Kegagalan:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {reasons.map((r) => {
              const isSelected = initialReasonId === r.id;
              const isLoading = submittingId === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={Boolean(submittingId)}
                  onClick={() => handlePick(r.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-all hover:shadow-xs disabled:opacity-60 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900/5 dark:border-slate-200 dark:bg-slate-800'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: r.color }}
                    />
                    <span className="truncate text-slate-800 dark:text-slate-200">{r.label}</span>
                  </span>
                  {isLoading && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-slate-400" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Add new reason inline */}
        {!showAddForm ? (
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah alasan baru
          </button>
        ) : (
          <form
            onSubmit={handleAddNew}
            className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3 dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Nama alasan baru..."
                maxLength={40}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                autoFocus
              />
              <button
                type="submit"
                disabled={creating}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-700"
              >
                {creating ? 'Menyimpan...' : 'Simpan & Pilih'}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {REASON_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  className={`h-5 w-5 rounded-full transition-transform ${
                    newColor === c ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-950' : ''
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </form>
        )}

        {error && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Batal (Pertahankan Status Sebelumnya)
          </button>
        </div>
      </div>
    </Modal>
  );
}


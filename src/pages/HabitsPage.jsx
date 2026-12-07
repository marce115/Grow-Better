import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Power, PowerOff, ListChecks, Flame } from 'lucide-react';
import { HABIT_ICONS, DEFAULT_CATEGORIES } from '../lib/constants';
import { formatShortDate } from '../lib/dateUtils';
import { calculateHabitStreak } from '../lib/analytics';
import { HabitIcon } from '../components/HabitIcon';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';

const DAY_LABELS = [
  { idx: 1, short: 'Sen' },
  { idx: 2, short: 'Sel' },
  { idx: 3, short: 'Rab' },
  { idx: 4, short: 'Kam' },
  { idx: 5, short: 'Jum' },
  { idx: 6, short: 'Sab' },
  { idx: 0, short: 'Min' },
];

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

function formatScheduleLabel(targetDays) {
  const days = Array.isArray(targetDays) && targetDays.length > 0 ? targetDays : ALL_DAYS;
  if (days.length === 7) return 'Setiap Hari';
  const sorted = DAY_LABELS.filter((d) => days.includes(d.idx)).map((d) => d.short);
  return sorted.join(', ');
}

export function HabitsPage({
  habits,
  logs = [],
  categories,
  onCreate,
  onUpdate,
  onDelete,
  accent = 'emerald',
}) {
  const { addToast } = useToast();
  const [filterCat, setFilterCat] = useState('All');
  const [showInactive, setShowInactive] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Productivity');
  const [icon, setIcon] = useState('Target');
  const [targetDays, setTargetDays] = useState(ALL_DAYS);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const categoryNames = useMemo(() => {
    return categories?.length ? categories.map((c) => c.name) : DEFAULT_CATEGORIES;
  }, [categories]);

  const streakMap = useMemo(() => {
    const map = new Map();
    for (const h of habits) {
      map.set(h.id, calculateHabitStreak(h, logs));
    }
    return map;
  }, [habits, logs]);

  const filteredHabits = useMemo(() => {
    return habits.filter((h) => {
      if (!showInactive && !h.is_active) return false;
      if (filterCat !== 'All' && h.category !== filterCat) return false;
      return true;
    });
  }, [habits, filterCat, showInactive]);

  const openCreateModal = () => {
    setEditingHabit(null);
    setName('');
    setCategory(categoryNames[0] || 'Productivity');
    setIcon('Target');
    setTargetDays(ALL_DAYS);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (habit) => {
    setEditingHabit(habit);
    setName(habit.name);
    setCategory(habit.category);
    setIcon(habit.icon || 'Target');
    setTargetDays(
      Array.isArray(habit.target_days) && habit.target_days.length > 0
        ? habit.target_days
        : ALL_DAYS
    );
    setFormError('');
    setModalOpen(true);
  };

  const toggleDay = (dayIdx) => {
    setTargetDays((prev) => {
      if (prev.includes(dayIdx)) {
        if (prev.length === 1) return prev; // Keep at least 1 day
        return prev.filter((d) => d !== dayIdx);
      }
      return [...prev, dayIdx];
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Nama kebiasaan tidak boleh kosong.');
      return;
    }
    if (targetDays.length === 0) {
      setFormError('Pilih minimal 1 hari jadwal.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingHabit) {
        await onUpdate(editingHabit.id, { name, category, icon, target_days: targetDays });
        addToast('Habit berhasil diperbarui.');
      } else {
        await onCreate({ name, category, icon, target_days: targetDays });
        addToast('Habit baru berhasil ditambahkan.');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan habit.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (habit) => {
    try {
      await onUpdate(habit.id, { is_active: !habit.is_active });
      addToast(
        habit.is_active
          ? `"${habit.name}" dinonaktifkan (riwayat tetap tersimpan).`
          : `"${habit.name}" diaktifkan kembali.`
      );
    } catch (err) {
      addToast(err.message || 'Gagal mengubah status habit.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await onDelete(deleteTarget.id);
      addToast(`Habit "${deleteTarget.name}" telah dihapus.`);
      setDeleteTarget(null);
    } catch (err) {
      addToast(err.message || 'Gagal menghapus habit.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const primaryBtn =
    accent === 'indigo'
      ? 'bg-indigo-600 hover:bg-indigo-700'
      : 'bg-emerald-600 hover:bg-emerald-700';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Habits</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Kelola kebiasaan dan jadwal hari target. Habit nonaktif tetap menyimpan riwayatnya.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors ${primaryBtn}`}
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Habit</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...categoryNames].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                filterCat === cat
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          Tampilkan yang nonaktif
        </label>
      </div>

      {/* List */}
      {filteredHabits.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Belum ada habit"
          description="Tambahkan kebiasaan pertama yang ingin kamu bangun secara konsisten."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white ${primaryBtn}`}
            >
              <Plus className="h-4 w-4" />
              Buat Habit Pertama
            </button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredHabits.map((habit) => {
            const st = streakMap.get(habit.id) ?? { current: 0, longest: 0 };
            return (
              <div
                key={habit.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                  habit.is_active
                    ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    : 'border-slate-200/60 bg-slate-100/60 opacity-75 dark:border-slate-800/50 dark:bg-slate-900/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <HabitIcon name={habit.icon} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {habit.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {habit.category} &bull; {formatShortDate(habit.created_at.slice(0, 10))}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                        Jadwal: {formatScheduleLabel(habit.target_days)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      habit.is_active
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {habit.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                      <Flame className="h-3.5 w-3.5" />
                      {st.current}d
                    </span>
                    <span>&bull; Rekor {st.longest}d</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(habit)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      title={habit.is_active ? 'Nonaktifkan habit' : 'Aktifkan habit'}
                    >
                      {habit.is_active ? (
                        <PowerOff className="h-3.5 w-3.5" />
                      ) : (
                        <Power className="h-3.5 w-3.5 text-emerald-500" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(habit)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      aria-label={`Edit ${habit.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(habit)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      aria-label={`Delete ${habit.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingHabit ? 'Edit Habit' : 'Tambah Habit Baru'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nama Kebiasaan
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: Deep Work 90 Menit, Olahraga Pagi"
              maxLength={80}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Kategori
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            >
              {categoryNames.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Custom Frequency / Schedule */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Jadwal Hari
              </label>
              <div className="flex gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setTargetDays(ALL_DAYS)}
                  className="text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  Setiap Hari
                </button>
                <button
                  type="button"
                  onClick={() => setTargetDays([1, 2, 3, 4, 5])}
                  className="text-slate-500 hover:underline dark:text-slate-400"
                >
                  Sen–Jum
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_LABELS.map((d) => {
                const selected = targetDays.includes(d.idx);
                return (
                  <button
                    key={d.idx}
                    type="button"
                    onClick={() => toggleDay(d.idx)}
                    className={`rounded-xl py-2 text-xs font-semibold border transition-colors ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
                    }`}
                  >
                    {d.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Icon
            </label>
            <div className="grid grid-cols-8 gap-1.5">
              {HABIT_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${
                    icon === ic
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                  }`}
                >
                  <HabitIcon name={ic} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${primaryBtn}`}
            >
              {submitting ? 'Menyimpan...' : editingHabit ? 'Simpan Perubahan' : 'Tambah Habit'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Habit?"
        subtitle="Semua riwayat log untuk habit ini juga akan ikut terhapus secara permanen."
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Yakin ingin menghapus <span className="font-semibold">{deleteTarget?.name}</span>? Jika
            hanya ingin berhenti sementara tanpa menghapus riwayat, gunakan tombol{' '}
            <span className="font-semibold">Nonaktifkan</span>.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmDelete}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

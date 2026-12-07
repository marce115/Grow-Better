import { useState } from 'react';
import {
  Sun,
  Moon,
  LogOut,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  User,
  Download,
  Bell,
  Smartphone,
  CalendarPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { REASON_COLORS } from '../lib/constants';
import { exportDataAsJson, exportLogsAsCsv } from '../lib/exportUtils';

export function SettingsPage({
  theme,
  setTheme,
  accent,
  setAccent,
  categories,
  reasons,
  habits,
  logs,
  reflections,
  pwaInstall,
  reminderCtrl,
  onCreateCategory,
  onDeleteCategory,
  onCreateReason,
  onUpdateReason,
  onDeleteReason,
}) {
  const { user, signOut } = useAuth();
  const { addToast } = useToast();

  const [newCategory, setNewCategory] = useState('');
  const [newReasonLabel, setNewReasonLabel] = useState('');
  const [newReasonColor, setNewReasonColor] = useState(REASON_COLORS[0]);
  const [editingReasonId, setEditingReasonId] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [editColor, setEditColor] = useState(REASON_COLORS[0]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    try {
      await onCreateCategory(newCategory);
      setNewCategory('');
      addToast('Kategori berhasil ditambahkan.');
    } catch (err) {
      addToast(err.message || 'Gagal menambah kategori.', 'error');
    }
  };

  const handleAddReason = async (e) => {
    e.preventDefault();
    if (!newReasonLabel.trim()) return;
    try {
      await onCreateReason({ label: newReasonLabel, color: newReasonColor });
      setNewReasonLabel('');
      addToast('Alasan kegagalan berhasil ditambahkan.');
    } catch (err) {
      addToast(err.message || 'Gagal menambah alasan.', 'error');
    }
  };

  const startEditReason = (r) => {
    setEditingReasonId(r.id);
    setEditLabel(r.label);
    setEditColor(r.color);
  };

  const saveEditReason = async (id) => {
    if (!editLabel.trim()) return;
    try {
      await onUpdateReason(id, { label: editLabel, color: editColor });
      setEditingReasonId(null);
      addToast('Alasan kegagalan diperbarui.');
    } catch (err) {
      addToast(err.message || 'Gagal memperbarui alasan.', 'error');
    }
  };

  const handleToggleReminder = async () => {
    const next = !reminderCtrl.reminder.enabled;
    const ok = await reminderCtrl.requestPermissionAndEnable(next);
    if (next && !ok) {
      addToast(
        'Izin notifikasi browser ditolak atau tidak didukung. Anda bisa gunakan pengingat kalender (.ics).',
        'error'
      );
    } else if (next && ok) {
      addToast(`Pengingat harian aktif pukul ${reminderCtrl.reminder.time}.`);
    } else {
      addToast('Pengingat harian dimatikan.', 'info');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Pengaturan akun, tema, pengingat harian, ekspor data, kategori habit, dan alasan kegagalan.
        </p>
      </div>

      {/* Profile */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold">Profil Akun</h2>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium">{user?.email}</p>
              <p className="text-xs text-slate-400">Personal Workspace Account</p>
            </div>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-950/70"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </section>

      {/* PWA Install */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Install Aplikasi (PWA)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {pwaInstall.isInstalled
                  ? 'Aplikasi sudah terpasang dalam mode standalone.'
                  : pwaInstall.canInstall
                  ? 'Pasang ke layar utama HP atau desktop untuk akses cepat.'
                  : 'Gunakan menu browser ("Add to Home Screen" / "Install App") untuk memasang.'}
              </p>
            </div>
          </div>

          {pwaInstall.canInstall && (
            <button
              type="button"
              onClick={pwaInstall.promptInstall}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              Install Sekarang
            </button>
          )}
        </div>
      </section>

      {/* Daily Reminder */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm font-semibold">Pengingat Harian (Reminder)</h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Notifikasi Browser</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mengingatkan ceklis habit &amp; jurnal saat aplikasi terbuka melewati jam target.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={reminderCtrl.reminder.time}
              onChange={(e) => reminderCtrl.setReminderTime(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="button"
              onClick={handleToggleReminder}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                reminderCtrl.reminder.enabled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {reminderCtrl.reminder.enabled ? 'Aktif' : 'Aktifkan'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ingin pengingat muncul meski browser tertutup di HP? Unduh jadwal berulang ke kalender HP Anda.
          </p>
          <button
            type="button"
            onClick={() => {
              reminderCtrl.downloadCalendarReminder();
              addToast('File pengingat kalender (.ics) diunduh.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Unduh Pengingat (.ics)
          </button>
        </div>
      </section>

      {/* Export Data */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-semibold">Ekspor &amp; Backup Data</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Unduh seluruh catatan habit, log harian, dan refleksi pribadi Anda kapan saja.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              exportLogsAsCsv({ habits, reasons, logs });
              addToast('Riwayat log diekspor ke CSV.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export Logs (CSV)
          </button>
          <button
            type="button"
            onClick={() => {
              exportDataAsJson({ habits, reasons, logs, reflections, categories });
              addToast('Backup lengkap diekspor ke JSON.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export Full Backup (JSON)
          </button>
        </div>
      </section>

      {/* Appearance & Theme */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold">Tampilan &amp; Tema</h2>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Mode Tampilan</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pilihan tema tersimpan otomatis di perangkat
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
                theme === 'light'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
                theme === 'dark'
                  ? 'border-emerald-500 bg-emerald-600 text-white'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium">Warna Aksen</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Emerald atau Indigo</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAccent('emerald')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
                accent === 'emerald'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Emerald
            </button>
            <button
              type="button"
              onClick={() => setAccent('indigo')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
                accent === 'indigo'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
              Indigo
            </button>
          </div>
        </div>
      </section>

      {/* Habit Categories */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-semibold">Kategori Habit</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kelola daftar kategori yang muncul saat membuat atau mengedit habit.
          </p>
        </div>

        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Tambah kategori baru..."
            maxLength={40}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium dark:border-slate-800 dark:bg-slate-950"
            >
              <span>{cat.name}</span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await onDeleteCategory(cat.id);
                    addToast(`Kategori "${cat.name}" dihapus.`);
                  } catch (err) {
                    addToast(err.message || 'Gagal menghapus kategori.', 'error');
                  }
                }}
                className="text-slate-400 hover:text-rose-500"
                aria-label={`Hapus ${cat.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Failure Reasons */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-semibold">Failure Reasons</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Atur daftar alasan kegagalan dan warnanya untuk Quick Failure Tagging.
          </p>
        </div>

        <form onSubmit={handleAddReason} className="space-y-2.5">
          <div className="flex gap-2">
            <input
              type="text"
              value={newReasonLabel}
              onChange={(e) => setNewReasonLabel(e.target.value)}
              placeholder="Tambah alasan kegagalan..."
              maxLength={40}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            {REASON_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewReasonColor(c)}
                className={`h-5 w-5 rounded-full ${
                  newReasonColor === c ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900' : ''
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </form>

        <div className="space-y-2">
          {reasons.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
            >
              {editingReasonId === r.id ? (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center gap-1">
                    {REASON_COLORS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditColor(c)}
                        className={`h-4 w-4 rounded-full ${editColor === c ? 'ring-2 ring-slate-900 dark:ring-white' : ''}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => saveEditReason(r.id)}
                    className="rounded-lg bg-emerald-600 p-1.5 text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingReasonId(null)}
                    className="rounded-lg bg-slate-200 p-1.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: r.color }} />
                    <span className="text-xs font-medium">{r.label}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditReason(r)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label={`Edit ${r.label}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await onDeleteReason(r.id);
                          addToast(`Alasan "${r.label}" dihapus.`);
                        } catch (err) {
                          addToast(err.message || 'Gagal menghapus alasan.', 'error');
                        }
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                      aria-label={`Hapus ${r.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

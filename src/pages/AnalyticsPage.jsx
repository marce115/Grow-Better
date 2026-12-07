import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Lightbulb,
  BarChart3,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  History,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import {
  buildHabitPerformance,
  buildSuccessRateTrend,
  buildTopFailureReasons,
  buildWeekdayPerformance,
  buildWeeklyReview,
  generateImprovementInsight,
} from '../lib/analytics';
import { ConsistencyHeatmap } from '../components/ConsistencyHeatmap';
import { EmptyState } from '../components/EmptyState';

const TREND_RANGES = [
  { label: '7 Hari', days: 7 },
  { label: '30 Hari', days: 30 },
  { label: '90 Hari', days: 90 },
  { label: '1 Tahun', days: 365 },
];

export function AnalyticsPage({
  habits,
  logs,
  reasons,
  allLogsLoaded,
  onLoadFullHistory,
  onOpenJournalDate,
}) {
  const [trendDays, setTrendDays] = useState(30);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedHabitId, setSelectedHabitId] = useState('All');

  const categoryOptions = useMemo(() => {
    const set = new Set(habits.map((h) => h.category));
    return ['All', ...Array.from(set)];
  }, [habits]);

  const filteredHabits = useMemo(() => {
    return habits.filter((h) => {
      if (selectedCategory !== 'All' && h.category !== selectedCategory) return false;
      if (selectedHabitId !== 'All' && h.id !== selectedHabitId) return false;
      return true;
    });
  }, [habits, selectedCategory, selectedHabitId]);

  const filteredHabitIds = useMemo(
    () => new Set(filteredHabits.map((h) => h.id)),
    [filteredHabits]
  );

  const filteredLogs = useMemo(() => {
    if (selectedCategory === 'All' && selectedHabitId === 'All') return logs;
    return logs.filter((l) => filteredHabitIds.has(l.habit_id));
  }, [logs, filteredHabitIds, selectedCategory, selectedHabitId]);

  const topReasons = useMemo(
    () => buildTopFailureReasons(filteredLogs, reasons),
    [filteredLogs, reasons]
  );
  const { weekdays, mostVulnerable } = useMemo(
    () => buildWeekdayPerformance(filteredLogs),
    [filteredLogs]
  );
  const { habitStats, bestHabit } = useMemo(
    () => buildHabitPerformance(filteredHabits, filteredLogs),
    [filteredHabits, filteredLogs]
  );
  const trendData = useMemo(
    () => buildSuccessRateTrend(filteredLogs, trendDays),
    [filteredLogs, trendDays]
  );
  const weeklyReview = useMemo(
    () => buildWeeklyReview(filteredLogs, reasons),
    [filteredLogs, reasons]
  );
  const insight = useMemo(
    () => generateImprovementInsight({ habits: filteredHabits, logs: filteredLogs, reasons }),
    [filteredHabits, filteredLogs, reasons]
  );

  const hasTrendData = trendData.some((d) => d.successRate !== null);
  const activeWeekdays = weekdays.filter((w) => w.successRate !== null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Failure &amp; Consistency Analytics</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Analisis pola kegagalan, hari paling rentan, performa habit, dan tren keberhasilan dari data aktual.
          </p>
        </div>

        {!allLogsLoaded && onLoadFullHistory && (
          <button
            type="button"
            onClick={onLoadFullHistory}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <History className="h-3.5 w-3.5" />
            Muat Semua Riwayat (&gt;1 Tahun)
          </button>
        )}
      </div>

      {/* Filter Bar (Category & Specific Habit) */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Filter className="h-3.5 w-3.5" />
          <span>Filter:</span>
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setSelectedHabitId('All');
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          {categoryOptions.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'Semua Kategori' : cat}
            </option>
          ))}
        </select>

        <select
          value={selectedHabitId}
          onChange={(e) => setSelectedHabitId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="All">Semua Habit</option>
          {habits
            .filter((h) => selectedCategory === 'All' || h.category === selectedCategory)
            .map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
        </select>
      </div>

      {/* Weekly Review + Insight + Best Habit + Most Vulnerable Day */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Weekly Review */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Weekly Review (7d)
            </h2>
            {weeklyReview.rateDiff !== null && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  weeklyReview.rateDiff >= 0
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                }`}
              >
                {weeklyReview.rateDiff >= 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {weeklyReview.rateDiff >= 0 ? `+${weeklyReview.rateDiff}%` : `${weeklyReview.rateDiff}%`}
              </span>
            )}
          </div>
          <p className="mt-2 text-2xl font-bold">
            {weeklyReview.current.rate !== null ? `${weeklyReview.current.rate}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {weeklyReview.previous.rate !== null
              ? `Minggu lalu: ${weeklyReview.previous.rate}%`
              : 'Belum ada pembanding minggu lalu'}
          </p>
          {weeklyReview.topReasonThisWeek && (
            <p className="mt-1.5 text-[11px] text-rose-500">
              Kendala utama: {weeklyReview.topReasonThisWeek.label} ({weeklyReview.topReasonThisWeek.count}x)
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <Lightbulb className="h-4 w-4 shrink-0" />
            <h2 className="text-xs font-semibold uppercase tracking-wider">Improvement Insight</h2>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {insight}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <Award className="h-4 w-4 shrink-0" />
            <h2 className="text-xs font-semibold uppercase tracking-wider">Best Performing Habit</h2>
          </div>
          {bestHabit ? (
            <div className="mt-2.5">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{bestHabit.name}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {bestHabit.successRate}% success rate
                </span>{' '}
                ({bestHabit.completed} selesai, {bestHabit.failed} gagal)
              </p>
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-slate-400">Belum ada data evaluasi habit.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <h2 className="text-xs font-semibold uppercase tracking-wider">Most Vulnerable Day</h2>
          </div>
          {mostVulnerable ? (
            <div className="mt-2.5">
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {mostVulnerable.day}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  {mostVulnerable.successRate}% success rate
                </span>{' '}
                ({mostVulnerable.completed} selesai, {mostVulnerable.failed} gagal)
              </p>
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-slate-400">Belum ada hari dengan aktivitas tercatat.</p>
          )}
        </div>
      </div>

      {/* Consistency Heatmap */}
      <ConsistencyHeatmap
        habits={filteredHabits}
        logs={filteredLogs}
        reasons={reasons}
        onOpenJournalDate={onOpenJournalDate}
      />

      {filteredLogs.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Belum ada data analitik"
          description="Mulai catat habit harianmu di Daily Tracker (atau ubah filter) agar grafik pola kegagalan muncul di sini."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* A. Top Failure Reasons */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">Top Failure Reasons</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Alasan kegagalan paling sering (diurutkan terbanyak)
            </p>
            {topReasons.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-xs text-slate-400">
                Belum ada kegagalan yang tercatat.
              </div>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topReasons}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis
                      dataKey="label"
                      type="category"
                      width={130}
                      tick={{ fontSize: 11 }}
                      stroke="#94a3b8"
                    />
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
                    <Bar dataKey="count" name="Jumlah" radius={[0, 6, 6, 0]}>
                      {topReasons.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* B. Weekday Success Rate */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">Success Rate per Hari</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Hari tanpa aktivitas tidak dihitung
            </p>
            {activeWeekdays.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-xs text-slate-400">
                Belum ada data harian.
              </div>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={activeWeekdays}
                    margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                    <XAxis dataKey="shortDay" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <Tooltip
                      cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                      formatter={(val) => [`${val}%`, 'Success Rate']}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="successRate" name="Success Rate (%)" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* C. Habit Performance (Horizontal layout so long habit names are always readable) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">Habit Performance Comparison</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Perbandingan Completed, Failed, dan Skipped tiap habit
            </p>
            {habitStats.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-xs text-slate-400">
                Belum ada habit.
              </div>
            ) : (
              <div
                className="mt-4 w-full"
                style={{ height: Math.max(256, habitStats.length * 42) }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={habitStats}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis
                      dataKey="shortName"
                      type="category"
                      width={130}
                      tick={{ fontSize: 11 }}
                      stroke="#94a3b8"
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                      labelFormatter={(_label, payload) => payload?.[0]?.payload?.name ?? _label}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="skipped" name="Skipped" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* D. Success Rate Trend */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                <div>
                  <h2 className="text-base font-semibold">Success Rate Trend</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Perkembangan persentase keberhasilan
                  </p>
                </div>
              </div>
              <div className="flex gap-1">
                {TREND_RANGES.map((r) => (
                  <button
                    key={r.days}
                    type="button"
                    onClick={() => setTrendDays(r.days)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                      trendDays === r.days
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {!hasTrendData ? (
              <div className="flex h-56 items-center justify-center text-xs text-slate-400">
                Belum ada data pada rentang {trendDays} hari terakhir.
              </div>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={trendData}
                    margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <Tooltip
                      formatter={(val) => (val === null ? ['No data', 'Success Rate'] : [`${val}%`, 'Success Rate'])}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="successRate"
                      name="Success Rate (%)"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

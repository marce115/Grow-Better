import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Lightbulb,
  BarChart3,
  TrendingUp,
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

export function AnalyticsPage({ habits, logs, reasons, onOpenJournalDate }) {
  const [trendDays, setTrendDays] = useState(30);

  const topReasons = useMemo(() => buildTopFailureReasons(logs, reasons), [logs, reasons]);
  const { weekdays, mostVulnerable } = useMemo(() => buildWeekdayPerformance(logs), [logs]);
  const { habitStats, bestHabit } = useMemo(
    () => buildHabitPerformance(habits, logs),
    [habits, logs]
  );
  const trendData = useMemo(() => buildSuccessRateTrend(logs, trendDays), [logs, trendDays]);
  const insight = useMemo(
    () => generateImprovementInsight({ habits, logs, reasons }),
    [habits, logs, reasons]
  );

  const hasTrendData = trendData.some((d) => d.successRate !== null);
  const activeWeekdays = weekdays.filter((w) => w.successRate !== null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Failure &amp; Consistency Analytics</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Analisis pola kegagalan, hari paling rentan, performa habit, dan tren keberhasilan dari data aktual.
        </p>
      </div>

      {/* F. Improvement Insight + E. Best Habit + B. Most Vulnerable Day */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="md:col-span-1 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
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
        habits={habits}
        logs={logs}
        reasons={reasons}
        onOpenJournalDate={onOpenJournalDate}
      />

      {logs.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Belum ada data analitik"
          description="Mulai catat habit harianmu di Daily Tracker agar grafik pola kegagalan dan tren keberhasilan muncul di sini."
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
                      width={120}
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

          {/* C. Habit Performance */}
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
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={habitStats}
                    margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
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
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="skipped" name="Skipped" fill="#f59e0b" radius={[4, 4, 0, 0]} />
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


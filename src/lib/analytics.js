import {
  addDays,
  formatLocalDate,
  formatShortDate,
  getLastNDaysStrings,
  getTodayString,
  parseLocalDate,
  WEEKDAY_NAMES,
} from './dateUtils.js';

/**
 * Success Rate = Completed / (Completed + Failed) * 100
 * Skipped is excluded from denominator. Returns null if no completed/failed logs.
 */
export function calculateSuccessRate(completed, failed) {
  const denom = completed + failed;
  if (denom === 0) return null;
  return Math.round((completed / denom) * 100);
}

/**
 * Group logs by YYYY-MM-DD -> { completed, failed, skipped, logs[] }
 */
export function groupLogsByDate(logs) {
  const map = new Map();
  for (const log of logs) {
    if (!map.has(log.log_date)) {
      map.set(log.log_date, { completed: 0, failed: 0, skipped: 0, logs: [] });
    }
    const entry = map.get(log.log_date);
    if (log.status === 'completed') entry.completed += 1;
    else if (log.status === 'failed') entry.failed += 1;
    else if (log.status === 'skipped') entry.skipped += 1;
    entry.logs.push(log);
  }
  return map;
}

/**
 * Current Streak: consecutive days (ending today or yesterday if today has no logs yet)
 * where at least one habit was completed and zero habits failed.
 * Days with only skipped logs don't break the streak, nor do they extend it unless completed >= 1.
 */
export function calculateCurrentStreak(logs) {
  if (!logs || logs.length === 0) return 0;
  const byDate = groupLogsByDate(logs);
  const today = getTodayString();

  let cursor = parseLocalDate(today);
  const todayEntry = byDate.get(today);
  // If today has no completed/failed activity yet, allow streak to start from yesterday
  if (!todayEntry || (todayEntry.completed === 0 && todayEntry.failed === 0)) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  for (let i = 0; i < 3650; i++) {
    const key = formatLocalDate(cursor);
    const entry = byDate.get(key);
    if (!entry) break;
    if (entry.failed > 0) break;
    if (entry.completed > 0) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else if (entry.skipped > 0) {
      // Skipped-only day neither breaks nor increments streak
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Weekly Performance (last 7 days) for Dashboard Chart
 */
export function buildWeeklyPerformance(logs, endDateStr = getTodayString()) {
  const dates = getLastNDaysStrings(7, endDateStr);
  const byDate = groupLogsByDate(logs);
  return dates.map((dateStr) => {
    const entry = byDate.get(dateStr) ?? { completed: 0, failed: 0, skipped: 0 };
    const rate = calculateSuccessRate(entry.completed, entry.failed);
    return {
      date: dateStr,
      label: formatShortDate(dateStr),
      completed: entry.completed,
      failed: entry.failed,
      skipped: entry.skipped,
      successRate: rate ?? 0,
      hasData: entry.completed + entry.failed > 0,
    };
  });
}

/**
 * Top Failure Reasons sorted descending by count
 */
export function buildTopFailureReasons(logs, reasons) {
  const reasonMap = new Map(reasons.map((r) => [r.id, r]));
  const counts = new Map();

  for (const log of logs) {
    if (log.status !== 'failed') continue;
    const key = log.reason_id || 'unspecified';
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const result = [];
  for (const [key, count] of counts.entries()) {
    const reason = reasonMap.get(key);
    result.push({
      id: key,
      label: reason ? reason.label : 'Tanpa Alasan',
      color: reason ? reason.color : '#64748b',
      count,
    });
  }

  return result.sort((a, b) => b.count - a.count);
}

/**
 * Most Vulnerable Day: weekday with lowest success rate (excluding days with 0 completed+failed)
 */
export function buildWeekdayPerformance(logs) {
  const buckets = WEEKDAY_NAMES.map((name, idx) => ({
    dayIndex: idx,
    day: name,
    shortDay: name.slice(0, 3),
    completed: 0,
    failed: 0,
    skipped: 0,
  }));

  for (const log of logs) {
    const d = parseLocalDate(log.log_date);
    const bucket = buckets[d.getDay()];
    if (log.status === 'completed') bucket.completed += 1;
    else if (log.status === 'failed') bucket.failed += 1;
    else if (log.status === 'skipped') bucket.skipped += 1;
  }

  const enriched = buckets.map((b) => ({
    ...b,
    successRate: calculateSuccessRate(b.completed, b.failed),
  }));

  const activeDays = enriched.filter((b) => b.successRate !== null);
  const mostVulnerable =
    activeDays.length > 0
      ? activeDays.reduce((min, cur) => (cur.successRate < min.successRate ? cur : min))
      : null;

  return { weekdays: enriched, mostVulnerable };
}

/**
 * Habit Performance comparison + Best Performing Habit
 */
export function buildHabitPerformance(habits, logs) {
  const stats = new Map();
  for (const h of habits) {
    stats.set(h.id, {
      id: h.id,
      name: h.name,
      category: h.category,
      is_active: h.is_active,
      completed: 0,
      failed: 0,
      skipped: 0,
    });
  }

  for (const log of logs) {
    const entry = stats.get(log.habit_id);
    if (!entry) continue;
    if (log.status === 'completed') entry.completed += 1;
    else if (log.status === 'failed') entry.failed += 1;
    else if (log.status === 'skipped') entry.skipped += 1;
  }

  const list = Array.from(stats.values()).map((s) => ({
    ...s,
    successRate: calculateSuccessRate(s.completed, s.failed),
    totalEvaluated: s.completed + s.failed,
  }));

  const evaluated = list.filter((h) => h.totalEvaluated > 0);
  const bestHabit =
    evaluated.length > 0
      ? evaluated.reduce((best, cur) => {
          if (cur.successRate > best.successRate) return cur;
          if (cur.successRate === best.successRate && cur.completed > best.completed) return cur;
          return best;
        })
      : null;

  return {
    habitStats: list.sort((a, b) => (b.successRate ?? -1) - (a.successRate ?? -1)),
    bestHabit,
  };
}

/**
 * Success Rate Trend for 7, 30, 90, 365 days
 */
export function buildSuccessRateTrend(logs, days = 30) {
  const dates = getLastNDaysStrings(days);
  const byDate = groupLogsByDate(logs);
  return dates.map((dateStr) => {
    const entry = byDate.get(dateStr) ?? { completed: 0, failed: 0, skipped: 0 };
    const rate = calculateSuccessRate(entry.completed, entry.failed);
    return {
      date: dateStr,
      label: formatShortDate(dateStr),
      successRate: rate,
      completed: entry.completed,
      failed: entry.failed,
    };
  });
}

/**
 * Data-driven Improvement Insight (real data only, never random)
 */
export function generateImprovementInsight({ habits, logs, reasons }) {
  const failedLogs = logs.filter((l) => l.status === 'failed');
  if (logs.length === 0) {
    return 'Belum ada data aktivitas yang cukup. Mulai catat habit harianmu untuk melihat pola dan insight personal.';
  }
  if (failedLogs.length === 0) {
    const completedCount = logs.filter((l) => l.status === 'completed').length;
    return `Luar biasa! Dari ${completedCount} catatan selesai, belum ada kegagalan yang tercatat. Pertahankan konsistensi ini.`;
  }

  const habitMap = new Map(habits.map((h) => [h.id, h]));
  const reasonMap = new Map(reasons.map((r) => [r.id, r]));

  // Find habit + reason pair with highest failure count
  const pairCounts = new Map();
  for (const log of failedLogs) {
    const key = `${log.habit_id}::${log.reason_id || 'none'}`;
    pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
  }

  let topPairKey = null;
  let topPairCount = 0;
  for (const [k, c] of pairCounts.entries()) {
    if (c > topPairCount) {
      topPairCount = c;
      topPairKey = k;
    }
  }

  const [habitId, reasonId] = topPairKey.split('::');
  const habitName = habitMap.get(habitId)?.name ?? 'habit ini';
  const reasonLabel = reasonId !== 'none' ? reasonMap.get(reasonId)?.label : null;

  const { mostVulnerable } = buildWeekdayPerformance(logs);
  const dayPart = mostVulnerable
    ? ` Hari yang paling rentan adalah ${mostVulnerable.day} (${mostVulnerable.successRate}% success rate).`
    : '';

  if (reasonLabel) {
    return `Kamu paling sering gagal menjaga rutinitas "${habitName}" karena ${reasonLabel.toLowerCase()} (${topPairCount} kali).${dayPart}`;
  }
  return `Habit "${habitName}" memiliki frekuensi kegagalan tertinggi (${topPairCount} kali).${dayPart}`;
}


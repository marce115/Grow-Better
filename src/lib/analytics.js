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
 * Check if a habit is scheduled on a given YYYY-MM-DD date (defaults to all 7 days).
 */
export function isHabitScheduledForDate(habit, dateStr = getTodayString()) {
  const days = Array.isArray(habit?.target_days) && habit.target_days.length > 0
    ? habit.target_days
    : [0, 1, 2, 3, 4, 5, 6];
  const dayOfWeek = parseLocalDate(dateStr).getDay();
  return days.includes(dayOfWeek);
}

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
 */
export function calculateCurrentStreak(logs) {
  if (!logs || logs.length === 0) return 0;
  const byDate = groupLogsByDate(logs);
  const today = getTodayString();

  let cursor = parseLocalDate(today);
  const todayEntry = byDate.get(today);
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
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Longest Streak across all available logs
 */
export function calculateLongestStreak(logs) {
  if (!logs || logs.length === 0) return 0;
  const byDate = groupLogsByDate(logs);
  const dates = Array.from(byDate.keys()).sort();
  if (dates.length === 0) return 0;

  let longest = 0;
  let current = 0;
  let cursor = parseLocalDate(dates[0]);
  const end = parseLocalDate(dates[dates.length - 1]);

  while (cursor <= end) {
    const key = formatLocalDate(cursor);
    const entry = byDate.get(key);
    if (!entry || entry.failed > 0) {
      current = 0;
    } else if (entry.completed > 0) {
      current += 1;
      if (current > longest) longest = current;
    }
    // skipped-only day keeps current streak without incrementing
    cursor = addDays(cursor, 1);
  }
  return longest;
}

/**
 * Per-habit streak (respecting target_days schedule so unscheduled rest days don't break streak)
 */
export function calculateHabitStreak(habit, logs) {
  const habitLogs = logs.filter((l) => l.habit_id === habit.id);
  if (habitLogs.length === 0) return { current: 0, longest: 0 };

  const logByDate = new Map(habitLogs.map((l) => [l.log_date, l]));
  const today = getTodayString();

  // Current streak walking backwards
  let cursor = parseLocalDate(today);
  const todayLog = logByDate.get(today);
  if (!todayLog) {
    cursor = addDays(cursor, -1);
  }

  let current = 0;
  for (let i = 0; i < 3650; i++) {
    const key = formatLocalDate(cursor);
    const log = logByDate.get(key);
    const scheduled = isHabitScheduledForDate(habit, key);

    if (log) {
      if (log.status === 'completed') {
        current += 1;
      } else if (log.status === 'failed') {
        break;
      }
      // skipped does not break nor increment
    } else if (scheduled) {
      break;
    }
    cursor = addDays(cursor, -1);
  }

  // Longest streak walking forward
  const sortedDates = Array.from(logByDate.keys()).sort();
  let longest = 0;
  let run = 0;
  let fwd = parseLocalDate(sortedDates[0]);
  const end = parseLocalDate(sortedDates[sortedDates.length - 1]);

  while (fwd <= end) {
    const key = formatLocalDate(fwd);
    const log = logByDate.get(key);
    const scheduled = isHabitScheduledForDate(habit, key);

    if (log) {
      if (log.status === 'completed') {
        run += 1;
        if (run > longest) longest = run;
      } else if (log.status === 'failed') {
        run = 0;
      }
    } else if (scheduled) {
      run = 0;
    }
    fwd = addDays(fwd, 1);
  }

  return { current, longest };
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
 * Weekly Review: compare last 7 days vs previous 7 days
 */
export function buildWeeklyReview(logs, reasons, endDateStr = getTodayString()) {
  const last14 = getLastNDaysStrings(14, endDateStr);
  const prev7Set = new Set(last14.slice(0, 7));
  const cur7Set = new Set(last14.slice(7, 14));
  const reasonMap = new Map(reasons.map((r) => [r.id, r]));

  const sumPeriod = (dateSet) => {
    let completed = 0;
    let failed = 0;
    let skipped = 0;
    const reasonCounts = new Map();
    for (const log of logs) {
      if (!dateSet.has(log.log_date)) continue;
      if (log.status === 'completed') completed += 1;
      else if (log.status === 'failed') {
        failed += 1;
        if (log.reason_id) {
          reasonCounts.set(log.reason_id, (reasonCounts.get(log.reason_id) || 0) + 1);
        }
      } else if (log.status === 'skipped') skipped += 1;
    }
    return {
      completed,
      failed,
      skipped,
      rate: calculateSuccessRate(completed, failed),
      reasonCounts,
    };
  };

  const current = sumPeriod(cur7Set);
  const previous = sumPeriod(prev7Set);

  const rateDiff =
    current.rate !== null && previous.rate !== null ? current.rate - previous.rate : null;

  let topReasonThisWeek = null;
  let maxCount = 0;
  for (const [id, count] of current.reasonCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      const r = reasonMap.get(id);
      if (r) topReasonThisWeek = { label: r.label, color: r.color, count };
    }
  }

  return {
    current,
    previous,
    rateDiff,
    topReasonThisWeek,
  };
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
      shortName: h.name.length > 18 ? `${h.name.slice(0, 16)}…` : h.name,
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

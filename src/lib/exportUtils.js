function escapeCsv(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportDataAsJson({ habits, reasons, logs, reflections, categories }) {
  const payload = {
    exported_at: new Date().toISOString(),
    habits,
    habit_categories: categories,
    failure_reasons: reasons,
    daily_logs: logs,
    daily_reflections: reflections,
  };
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `smart-habit-backup-${dateTag}.json`,
    'application/json;charset=utf-8'
  );
}

export function exportLogsAsCsv({ habits, reasons, logs }) {
  const habitMap = new Map(habits.map((h) => [h.id, h]));
  const reasonMap = new Map(reasons.map((r) => [r.id, r]));

  const headers = ['log_date', 'habit_name', 'category', 'status', 'failure_reason', 'note'];
  const rows = logs.map((l) => {
    const habit = habitMap.get(l.habit_id);
    const reason = l.reason_id ? reasonMap.get(l.reason_id) : null;
    return [
      escapeCsv(l.log_date),
      escapeCsv(habit?.name ?? 'Unknown'),
      escapeCsv(habit?.category ?? ''),
      escapeCsv(l.status),
      escapeCsv(reason?.label ?? ''),
      escapeCsv(l.note ?? ''),
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(csvContent, `smart-habit-logs-${dateTag}.csv`, 'text/csv;charset=utf-8');
}

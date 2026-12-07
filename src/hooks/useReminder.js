import { useEffect, useState } from 'react';
import { getTodayString } from '../lib/dateUtils';

const REMINDER_KEY = 'shfa_reminder';
const LAST_NOTIFIED_KEY = 'shfa_reminder_last_date';

export function useReminder() {
  const [reminder, setReminder] = useState(() => {
    try {
      const raw = localStorage.getItem(REMINDER_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore invalid JSON
    }
    return { enabled: false, time: '20:00' };
  });

  const [permission, setPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    localStorage.setItem(REMINDER_KEY, JSON.stringify(reminder));
  }, [reminder]);

  useEffect(() => {
    if (!reminder.enabled || permission !== 'granted') return;

    const checkReminder = () => {
      const now = new Date();
      const today = getTodayString();
      if (localStorage.getItem(LAST_NOTIFIED_KEY) === today) return;

      const [targetH, targetM] = reminder.time.split(':').map(Number);
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = targetH * 60 + targetM;

      if (currentMinutes >= targetMinutes) {
        localStorage.setItem(LAST_NOTIFIED_KEY, today);
        new Notification('Smart Habit & Failure Analytics', {
          body: 'Waktunya ceklis habit harian dan tulis refleksi singkat hari ini!',
          icon: '/icons/pwa-192x192.png',
        });
      }
    };

    checkReminder();
    const timer = setInterval(checkReminder, 30000);
    return () => clearInterval(timer);
  }, [reminder.enabled, reminder.time, permission]);

  const requestPermissionAndEnable = async (enabled) => {
    if (!enabled) {
      setReminder((prev) => ({ ...prev, enabled: false }));
      return true;
    }

    if (typeof Notification === 'undefined') {
      return false;
    }

    let nextPerm = Notification.permission;
    if (nextPerm === 'default') {
      nextPerm = await Notification.requestPermission();
      setPermission(nextPerm);
    }

    if (nextPerm === 'granted') {
      setReminder((prev) => ({ ...prev, enabled: true }));
      return true;
    }
    return false;
  };

  const setReminderTime = (time) => {
    setReminder((prev) => ({ ...prev, time }));
  };

  const downloadCalendarReminder = () => {
    const [hh, mm] = (reminder.time || '20:00').split(':');
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dtStart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}T${hh}${mm}00`;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Smart Habit & Failure Analytics//ID',
      'BEGIN:VEVENT',
      `UID:shfa-daily-reminder@grow-better`,
      `DTSTART:${dtStart}`,
      'RRULE:FREQ=DAILY',
      'SUMMARY:Daily Habit Check-in & Reflection',
      'DESCRIPTION:Catat progres habit harian dan refleksi di Smart Habit & Failure Analytics.',
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Daily Habit Check-in',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'habit-daily-reminder.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  return {
    reminder,
    permission,
    requestPermissionAndEnable,
    setReminderTime,
    downloadCalendarReminder,
  };
}

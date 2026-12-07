import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { DEFAULT_CATEGORIES, DEFAULT_FAILURE_REASONS } from '../lib/constants';
import { addDays, formatLocalDate, getTodayString } from '../lib/dateUtils';
import { useAuth } from '../context/AuthContext';

export function useHabitData() {
  const { user } = useAuth();
  const [habits, setHabits] = useState([]);
  const [reasons, setReasons] = useState([]);
  const [logs, setLogs] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [allLogsLoaded, setAllLogsLoaded] = useState(false);

  const ensureOnline = () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error('Koneksi offline. Perubahan belum tersinkronisasi ke cloud.');
    }
  };

  const fetchAll = useCallback(async (loadFullHistory = false) => {
    if (!user?.id) {
      setHabits([]);
      setReasons([]);
      setLogs([]);
      setReflections([]);
      setCategories([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const oneYearAgo = formatLocalDate(addDays(getTodayString(), -365));

      let logsQuery = supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('log_date', { ascending: false });

      if (!loadFullHistory) {
        logsQuery = logsQuery.gte('log_date', oneYearAgo);
      }

      const [habitsRes, reasonsRes, logsRes, reflectionsRes, catsRes] = await Promise.all([
        supabase.from('habits').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
        supabase.from('failure_reasons').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
        logsQuery,
        supabase.from('daily_reflections').select('*').eq('user_id', user.id).order('log_date', { ascending: false }),
        supabase.from('habit_categories').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
      ]);

      if (habitsRes.error) throw habitsRes.error;
      if (reasonsRes.error) throw reasonsRes.error;
      if (logsRes.error) throw logsRes.error;
      if (reflectionsRes.error) throw reflectionsRes.error;
      if (catsRes.error) throw catsRes.error;

      let loadedReasons = reasonsRes.data ?? [];
      if (loadedReasons.length === 0) {
        const seedRows = DEFAULT_FAILURE_REASONS.map((r) => ({
          user_id: user.id,
          label: r.label,
          color: r.color,
        }));
        const { data: seeded, error: seedErr } = await supabase
          .from('failure_reasons')
          .upsert(seedRows, { onConflict: 'user_id,label', ignoreDuplicates: true })
          .select();
        if (!seedErr && seeded) {
          loadedReasons = seeded;
        }
      }

      let loadedCats = catsRes.data ?? [];
      if (loadedCats.length === 0) {
        const seedCats = DEFAULT_CATEGORIES.map((name) => ({
          user_id: user.id,
          name,
        }));
        const { data: seededCats, error: catSeedErr } = await supabase
          .from('habit_categories')
          .upsert(seedCats, { onConflict: 'user_id,name', ignoreDuplicates: true })
          .select();
        if (!catSeedErr && seededCats) {
          loadedCats = seededCats;
        }
      }

      setHabits(habitsRes.data ?? []);
      setReasons(loadedReasons);
      setLogs(logsRes.data ?? []);
      setReflections(reflectionsRes.data ?? []);
      setCategories(loadedCats);
      setAllLogsLoaded(loadFullHistory);
    } catch (err) {
      setError(err.message || 'Gagal memuat data dari Supabase.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  // Habit CRUD
  const createHabit = async ({ name, category, icon, target_days = [0, 1, 2, 3, 4, 5, 6] }) => {
    ensureOnline();
    setSaving(true);
    try {
      const { data, error: err } = await supabase
        .from('habits')
        .insert({
          user_id: user.id,
          name: name.trim(),
          category,
          icon,
          target_days,
          is_active: true,
        })
        .select()
        .single();
      if (err) throw err;
      setHabits((prev) => [...prev, data]);
      return data;
    } finally {
      setSaving(false);
    }
  };

  const updateHabit = async (id, updates) => {
    ensureOnline();
    setSaving(true);
    try {
      const payload = { ...updates };
      if (payload.name !== undefined) payload.name = payload.name.trim();
      const { data, error: err } = await supabase
        .from('habits')
        .update(payload)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();
      if (err) throw err;
      setHabits((prev) => prev.map((h) => (h.id === id ? data : h)));
      return data;
    } finally {
      setSaving(false);
    }
  };

  const deleteHabit = async (id) => {
    ensureOnline();
    setSaving(true);
    try {
      const { error: err } = await supabase
        .from('habits')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (err) throw err;
      setHabits((prev) => prev.filter((h) => h.id !== id));
      setLogs((prev) => prev.filter((l) => l.habit_id !== id));
    } finally {
      setSaving(false);
    }
  };

  // Daily Logs (1 log per habit per date)
  const upsertDailyLog = async ({ habitId, logDate, status, reasonId = null, note = null }) => {
    ensureOnline();
    setSaving(true);
    try {
      const payload = {
        user_id: user.id,
        habit_id: habitId,
        log_date: logDate,
        status,
        reason_id: status === 'failed' ? reasonId : null,
        note: status === 'failed' && note ? note.trim() : null,
      };
      const { data, error: err } = await supabase
        .from('daily_logs')
        .upsert(payload, { onConflict: 'habit_id,log_date' })
        .select()
        .single();
      if (err) throw err;
      setLogs((prev) => {
        const exists = prev.some((l) => l.habit_id === habitId && l.log_date === logDate);
        if (exists) {
          return prev.map((l) => (l.habit_id === habitId && l.log_date === logDate ? data : l));
        }
        return [data, ...prev];
      });
      return data;
    } finally {
      setSaving(false);
    }
  };

  const deleteDailyLog = async ({ habitId, logDate }) => {
    ensureOnline();
    setSaving(true);
    try {
      const { error: err } = await supabase
        .from('daily_logs')
        .delete()
        .eq('habit_id', habitId)
        .eq('log_date', logDate)
        .eq('user_id', user.id);
      if (err) throw err;
      setLogs((prev) => prev.filter((l) => !(l.habit_id === habitId && l.log_date === logDate)));
    } finally {
      setSaving(false);
    }
  };

  // Failure Reasons CRUD
  const createReason = async ({ label, color }) => {
    ensureOnline();
    setSaving(true);
    try {
      const { data, error: err } = await supabase
        .from('failure_reasons')
        .insert({
          user_id: user.id,
          label: label.trim(),
          color,
        })
        .select()
        .single();
      if (err) throw err;
      setReasons((prev) => [...prev, data]);
      return data;
    } finally {
      setSaving(false);
    }
  };

  const updateReason = async (id, { label, color }) => {
    ensureOnline();
    setSaving(true);
    try {
      const { data, error: err } = await supabase
        .from('failure_reasons')
        .update({ label: label.trim(), color })
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();
      if (err) throw err;
      setReasons((prev) => prev.map((r) => (r.id === id ? data : r)));
      return data;
    } finally {
      setSaving(false);
    }
  };

  const deleteReason = async (id) => {
    ensureOnline();
    setSaving(true);
    try {
      const { error: err } = await supabase
        .from('failure_reasons')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (err) throw err;
      setReasons((prev) => prev.filter((r) => r.id !== id));
      setLogs((prev) => prev.map((l) => (l.reason_id === id ? { ...l, reason_id: null } : l)));
    } finally {
      setSaving(false);
    }
  };

  // Daily Reflections CRUD
  const upsertReflection = async ({ logDate, note }) => {
    ensureOnline();
    setSaving(true);
    try {
      const { data, error: err } = await supabase
        .from('daily_reflections')
        .upsert(
          {
            user_id: user.id,
            log_date: logDate,
            note: note.slice(0, 500),
          },
          { onConflict: 'user_id,log_date' }
        )
        .select()
        .single();
      if (err) throw err;
      setReflections((prev) => {
        const exists = prev.some((r) => r.log_date === logDate);
        if (exists) return prev.map((r) => (r.log_date === logDate ? data : r));
        return [data, ...prev];
      });
      return data;
    } finally {
      setSaving(false);
    }
  };

  // Habit Categories CRUD
  const createCategory = async (name) => {
    ensureOnline();
    setSaving(true);
    try {
      const { data, error: err } = await supabase
        .from('habit_categories')
        .insert({ user_id: user.id, name: name.trim() })
        .select()
        .single();
      if (err) throw err;
      setCategories((prev) => [...prev, data]);
      return data;
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (id) => {
    ensureOnline();
    setSaving(true);
    try {
      const { error: err } = await supabase
        .from('habit_categories')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (err) throw err;
      setCategories((prev) => prev.filter((c) => c.id !== id));
    } finally {
      setSaving(false);
    }
  };

  return {
    habits,
    reasons,
    logs,
    reflections,
    categories,
    loading,
    saving,
    error,
    allLogsLoaded,
    refresh: () => fetchAll(allLogsLoaded),
    loadFullHistory: () => fetchAll(true),
    createHabit,
    updateHabit,
    deleteHabit,
    upsertDailyLog,
    deleteDailyLog,
    createReason,
    updateReason,
    deleteReason,
    upsertReflection,
    createCategory,
    deleteCategory,
  };
}

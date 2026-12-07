-- Grant explicit table privileges to authenticated role for Data API access
-- RLS policies still enforce per-user row ownership on every operation.

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.habits,
  public.failure_reasons,
  public.daily_logs,
  public.daily_reflections,
  public.habit_categories
TO authenticated;


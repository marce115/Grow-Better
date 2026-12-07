-- Add custom frequency (target_days: 0=Sunday .. 6=Saturday) to habits
ALTER TABLE public.habits
  ADD COLUMN IF NOT EXISTS target_days INTEGER[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6];

ALTER TABLE public.habits
  DROP CONSTRAINT IF EXISTS habits_target_days_nonempty;

ALTER TABLE public.habits
  ADD CONSTRAINT habits_target_days_nonempty
  CHECK (
    cardinality(target_days) >= 1
    AND target_days <@ ARRAY[0,1,2,3,4,5,6]
  );


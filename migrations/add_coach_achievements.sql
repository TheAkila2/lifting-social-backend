-- Add competitive_achievements and coaching_achievements arrays to the coaches table.
-- Run this once in the Supabase SQL editor.

ALTER TABLE coaches
  ADD COLUMN IF NOT EXISTS competitive_achievements JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE coaches
  ADD COLUMN IF NOT EXISTS coaching_achievements JSONB NOT NULL DEFAULT '[]'::jsonb;

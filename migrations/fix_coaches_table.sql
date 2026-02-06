-- Fix coaches table - add missing columns
-- This migration adds missing columns to the coaches table

-- Add slug column if it doesn't exist
ALTER TABLE IF EXISTS coaches 
ADD COLUMN IF NOT EXISTS slug VARCHAR(255) UNIQUE;

-- Add featured column if it doesn't exist
ALTER TABLE IF EXISTS coaches 
ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false;

-- Create indexes for coaches
CREATE INDEX IF NOT EXISTS idx_coaches_slug ON coaches(slug);
CREATE INDEX IF NOT EXISTS idx_coaches_featured ON coaches(featured);

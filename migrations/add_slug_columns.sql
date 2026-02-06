-- Add missing slug columns to tables
-- This migration adds slug columns to tables that need them for URL-friendly identifiers

-- Add slug to athletes table if it doesn't exist
ALTER TABLE IF EXISTS athletes 
ADD COLUMN IF NOT EXISTS slug VARCHAR(255) UNIQUE;

-- Add slug to coaches table if it doesn't exist
ALTER TABLE IF EXISTS coaches 
ADD COLUMN IF NOT EXISTS slug VARCHAR(255) UNIQUE;

-- Add slug to products table if it doesn't exist
ALTER TABLE IF EXISTS products 
ADD COLUMN IF NOT EXISTS slug VARCHAR(255) UNIQUE;

-- Add slug to stories table if it doesn't exist
ALTER TABLE IF EXISTS stories 
ADD COLUMN IF NOT EXISTS slug VARCHAR(500) UNIQUE;

-- Note: Events table creation is handled separately in supabase-schema.sql
-- Uncomment below if events table exists:
-- ALTER TABLE IF EXISTS events 
-- ADD COLUMN IF NOT EXISTS slug VARCHAR(500) UNIQUE;

-- Create indexes for slug columns for better query performance
CREATE INDEX IF NOT EXISTS idx_athletes_slug ON athletes(slug);
CREATE INDEX IF NOT EXISTS idx_coaches_slug ON coaches(slug);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_stories_slug ON stories(slug);

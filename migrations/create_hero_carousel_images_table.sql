-- Create hero_carousel_images table for the home page hero coverflow carousel
CREATE TABLE IF NOT EXISTS hero_carousel_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  image_url TEXT NOT NULL,
  public_id TEXT,
  link_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  uploaded_by UUID REFERENCES website_users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- If the table already exists from an earlier run, ensure the link_url column is present.
ALTER TABLE hero_carousel_images ADD COLUMN IF NOT EXISTS link_url TEXT;

CREATE INDEX IF NOT EXISTS idx_hero_carousel_display_order ON hero_carousel_images(display_order);
CREATE INDEX IF NOT EXISTS idx_hero_carousel_is_active ON hero_carousel_images(is_active);

-- The backend gates writes via the requireAdmin middleware before touching Supabase,
-- and the backend uses a single Supabase key for all queries (same pattern as gallery_images).
-- Disable RLS so inserts/updates/deletes from the API succeed.
ALTER TABLE hero_carousel_images DISABLE ROW LEVEL SECURITY;

-- Media section "Gallery" nav: each row is a gallery (nav tab) pointing to an
-- external link (Google Photos, Facebook album, etc), with its own ordered
-- list of caption/sub-content blocks shown when that tab is active.
CREATE TABLE IF NOT EXISTS media_galleries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  link TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  order_number INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_gallery_captions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gallery_id UUID NOT NULL REFERENCES media_galleries(id) ON DELETE CASCADE,
  caption VARCHAR(255) NOT NULL,
  sub_content TEXT,
  order_number INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_gallery_captions_gallery_id ON media_gallery_captions(gallery_id);
CREATE INDEX IF NOT EXISTS idx_media_galleries_order ON media_galleries(order_number);

-- This Supabase project auto-enables RLS on new tables, and the backend uses
-- a single anon key for all queries (same pattern as gallery_images /
-- hero_carousel_images). Disable RLS so inserts/updates/deletes from the API succeed.
ALTER TABLE media_galleries DISABLE ROW LEVEL SECURITY;
ALTER TABLE media_gallery_captions DISABLE ROW LEVEL SECURITY;

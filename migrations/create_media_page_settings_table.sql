-- Singleton row holding the explicitly-chosen cover photos for the two
-- service cards on the /sports-media page (Photography, Live Events),
-- separate from the category-tagged gallery_images collection so admins can
-- pin a specific cover without it being swapped by newly-uploaded images.
CREATE TABLE IF NOT EXISTS media_page_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  photography_cover_url TEXT,
  events_cover_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO media_page_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Same project default as media_galleries / hero_carousel_images: disable RLS
-- since the backend writes through a single anon key.
ALTER TABLE media_page_settings DISABLE ROW LEVEL SECURITY;

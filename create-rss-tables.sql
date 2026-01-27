-- RSS Feeds table - stores RSS feed sources
CREATE TABLE IF NOT EXISTS rss_feeds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  description TEXT,
  category TEXT DEFAULT 'Weightlifting',
  active BOOLEAN DEFAULT true,
  last_fetched_at TIMESTAMPTZ,
  fetch_interval_hours INTEGER DEFAULT 6,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Update stories table to support external posts
ALTER TABLE stories 
ADD COLUMN IF NOT EXISTS is_external BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS original_url TEXT,
ADD COLUMN IF NOT EXISTS source_name TEXT,
ADD COLUMN IF NOT EXISTS source_url TEXT,
ADD COLUMN IF NOT EXISTS external_author TEXT,
ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ DEFAULT NOW();

-- Create index for external posts
CREATE INDEX IF NOT EXISTS idx_stories_is_external ON stories(is_external);
CREATE INDEX IF NOT EXISTS idx_stories_published_at ON stories(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_rss_feeds_active ON rss_feeds(active);

-- Insert default RSS feeds
INSERT INTO rss_feeds (name, url, description, category, active) VALUES
('Weightlifting House', 'https://www.weighthouseblog.com/feed/', 'Weightlifting news, interviews, and analysis', 'Weightlifting', true),
('Catalyst Athletics', 'https://www.catalystathletics.com/rss.xml', 'Olympic weightlifting training resources', 'Training', true),
('All Things Gym', 'https://www.allthingsgym.com/feed/', 'Weightlifting videos and articles', 'Weightlifting', true),
('BarBend', 'https://barbend.com/feed/', 'Strength sports news and training', 'Strength', true)
ON CONFLICT (url) DO NOTHING;

-- Comment on tables
COMMENT ON TABLE rss_feeds IS 'RSS feed sources for aggregating external blog content';
COMMENT ON COLUMN stories.is_external IS 'True if story is from external RSS feed';
COMMENT ON COLUMN stories.original_url IS 'URL of the original external post';
COMMENT ON COLUMN stories.source_name IS 'Name of the external source (e.g., Weightlifting House)';

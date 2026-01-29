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
('BarBend', 'https://barbend.com/feed/', 'Strength sports news and training', 'Strength', true),
('USA Weightlifting', 'https://www.teamusa.org/usa-weightlifting/features/rss', 'Official news from USA Weightlifting', 'Weightlifting', true),
('Juggernaut Training Systems', 'https://www.jtsstrength.com/feed/', 'Strength training and sports performance', 'Training', true),
('Starting Strength', 'https://startingstrength.com/feed', 'Barbell training and strength methodology', 'Strength', true),
('Stronger by Science', 'https://www.strongerbyscience.com/feed/', 'Evidence-based strength training and research', 'Science', true),
('Breaking Muscle', 'https://breakingmuscle.com/feed/', 'Fitness, nutrition, and training articles', 'Training', true),
('The Box Magazine', 'https://theboxmag.com/feed/', 'CrossFit and functional fitness content', 'CrossFit', true),
('Lift Big Eat Big', 'https://www.liftbigeatbig.com/feed/', 'Powerlifting and strength sports', 'Powerlifting', true),
('Elite FTS', 'https://www.elitefts.com/feed/', 'Powerlifting equipment and training', 'Powerlifting', true),
('T-Nation', 'https://www.t-nation.com/latest-articles/feed/', 'Bodybuilding and strength training', 'Bodybuilding', true),
('The Barbell Spin', 'https://thebarbellspin.com/feed/', 'Functional fitness and competition news', 'CrossFit', true),
('WOD Talk', 'https://wodtalk.com/feed/', 'CrossFit news and athlete interviews', 'CrossFit', true),
('International Weightlifting Federation', 'https://iwf.net/feed/', 'Official news from the IWF', 'Weightlifting', true)
ON CONFLICT (url) DO NOTHING;

-- Comment on tables
COMMENT ON TABLE rss_feeds IS 'RSS feed sources for aggregating external blog content';
COMMENT ON COLUMN stories.is_external IS 'True if story is from external RSS feed';
COMMENT ON COLUMN stories.original_url IS 'URL of the original external post';
COMMENT ON COLUMN stories.source_name IS 'Name of the external source (e.g., Weightlifting House)';

-- Add Facebook sync fields to stories table (mirrors add_rss_columns_to_stories.sql)

ALTER TABLE stories ADD COLUMN IF NOT EXISTS facebook_post_id TEXT;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS source_platform TEXT DEFAULT 'manual'; -- manual | rss | facebook
ALTER TABLE stories ADD COLUMN IF NOT EXISTS media_gallery JSONB DEFAULT '[]';
ALTER TABLE stories ADD COLUMN IF NOT EXISTS publication_status TEXT DEFAULT 'published'; -- pending | published | hidden
ALTER TABLE stories ADD COLUMN IF NOT EXISTS content_type TEXT DEFAULT 'post'; -- post | video | announcement
ALTER TABLE stories ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS facebook_published_at TIMESTAMPTZ;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS imported_at TIMESTAMPTZ DEFAULT NOW();

-- facebook_post_id must be unique among Facebook-sourced rows, but existing
-- manual/RSS rows (NULL) must not collide with each other.
CREATE UNIQUE INDEX IF NOT EXISTS idx_stories_facebook_post_id ON stories(facebook_post_id) WHERE facebook_post_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_stories_publication_status ON stories(publication_status);
CREATE INDEX IF NOT EXISTS idx_stories_source_platform ON stories(source_platform);

COMMENT ON COLUMN stories.facebook_post_id IS 'Facebook Graph API post id, e.g. {page_id}_{post_id}. Unique per post, prevents duplicate imports.';
COMMENT ON COLUMN stories.source_platform IS 'Where the story originated: manual, rss, or facebook.';
COMMENT ON COLUMN stories.media_gallery IS 'Array of additional image/video URLs beyond cover_image, as JSON.';
COMMENT ON COLUMN stories.publication_status IS 'pending = awaiting admin approval, published = live, hidden = admin-hidden.';

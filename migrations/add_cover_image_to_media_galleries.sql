-- Optional cover photo per gallery nav card, shown at YouTube thumbnail
-- ratio (16:9) like the two main media service cards.
ALTER TABLE media_galleries ADD COLUMN IF NOT EXISTS cover_image_url TEXT;

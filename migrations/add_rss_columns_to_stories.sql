-- Add RSS-related columns to stories table for external feed content

ALTER TABLE stories ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT true;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS is_external BOOLEAN DEFAULT false;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS original_url TEXT;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS source_name VARCHAR(255);
ALTER TABLE stories ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS external_author VARCHAR(255);

-- Create index for faster queries on external content
CREATE INDEX IF NOT EXISTS idx_stories_is_external ON stories(is_external);
CREATE INDEX IF NOT EXISTS idx_stories_original_url ON stories(original_url);
CREATE INDEX IF NOT EXISTS idx_stories_source_name ON stories(source_name);

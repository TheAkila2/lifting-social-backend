-- Add visible flag to products table for admin show/hide control
ALTER TABLE products ADD COLUMN IF NOT EXISTS visible BOOLEAN DEFAULT true;

-- Backfill any NULL values so the column is consistent
UPDATE products SET visible = true WHERE visible IS NULL;

-- Index for fast filtering on the public shop
CREATE INDEX IF NOT EXISTS idx_products_visible ON products(visible) WHERE visible = true;

-- Add bundle_offer flag to products table
ALTER TABLE products ADD COLUMN IF NOT EXISTS bundle_offer BOOLEAN DEFAULT false;

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS idx_products_bundle_offer ON products(bundle_offer) WHERE bundle_offer = true;

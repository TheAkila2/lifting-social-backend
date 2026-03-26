-- Create bundle_products table (completely independent from products)
CREATE TABLE IF NOT EXISTS bundle_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  price DECIMAL(10, 2) NOT NULL,
  compare_price DECIMAL(10, 2),
  image TEXT,
  images JSONB,
  description TEXT,
  category VARCHAR(255),
  subcategory VARCHAR(255),
  inventory INTEGER DEFAULT 0,
  in_stock BOOLEAN DEFAULT TRUE,
  featured BOOLEAN DEFAULT FALSE,
  sizes JSONB,
  colors JSONB,
  material VARCHAR(255),
  care TEXT,
  servings VARCHAR(255),
  features JSONB,
  shipping_type VARCHAR(50) DEFAULT 'free',
  shipping_amount DECIMAL(10, 2) DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for display_order to optimize sorting
CREATE INDEX IF NOT EXISTS idx_bundle_products_display_order ON bundle_products(display_order);

-- Create index for slug to optimize lookups
CREATE INDEX IF NOT EXISTS idx_bundle_products_slug ON bundle_products(slug);

-- Create index for category to optimize filtering
CREATE INDEX IF NOT EXISTS idx_bundle_products_category ON bundle_products(category);

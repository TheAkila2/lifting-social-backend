-- Add servings column to products table for supplement products
ALTER TABLE products ADD COLUMN IF NOT EXISTS servings VARCHAR(100);

-- Add comment to explain the column
COMMENT ON COLUMN products.servings IS 'Number of servings for supplement products (e.g., 30 servings, 60 servings)';

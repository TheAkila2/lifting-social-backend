-- Add shipping_method column to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS shipping_method VARCHAR(50) DEFAULT 'standard';

-- Update schema to remove tax from calculation (if needed)
-- Note: Remove the tax constraint if it exists and update the schema

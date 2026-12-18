"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listProducts = listProducts;
exports.getProduct = getProduct;
exports.createProduct = createProduct;
exports.updateProduct = updateProduct;
exports.deleteProduct = deleteProduct;
exports.searchProducts = searchProducts;
exports.getRelatedProducts = getRelatedProducts;
exports.fixProductsStock = fixProductsStock;
const db_1 = require("../utils/db");
// Helper function to convert snake_case to camelCase
function toCamelCase(obj) {
    if (Array.isArray(obj)) {
        return obj.map(toCamelCase);
    }
    if (obj !== null && obj.constructor === Object) {
        return Object.keys(obj).reduce((acc, key) => {
            const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
            acc[camelKey] = toCamelCase(obj[key]);
            return acc;
        }, {});
    }
    return obj;
}
async function listProducts(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const includeHidden = req.query.includeHidden === 'true';
        let query = supabase.from('products').select('*').limit(50);
        if (!includeHidden) {
            query = query.neq('visible', false);
        }
        const { data: products, error } = await query;
        if (error)
            throw error;
        return res.json(toCamelCase(products || []));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function getProduct(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: product, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', id)
            .single();
        if (error || !product)
            return res.status(404).json({ message: 'Not found' });
        return res.json(toCamelCase(product));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function createProduct(req, res) {
    try {
        const { name, slug, price, comparePrice, image, images, description, category, subcategory, inventory, inStock, featured, visible, sizes, colors, material, care, servings, features, shippingType, shippingAmount } = req.body;
        if (!name || !slug || !price) {
            return res.status(400).json({ message: 'Name, slug, and price are required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if slug already exists
        const { data: existing } = await supabase
            .from('products')
            .select('id')
            .eq('slug', slug)
            .single();
        if (existing) {
            return res.status(400).json({ message: 'Product with this slug already exists' });
        }
        const { data: product, error } = await supabase
            .from('products')
            .insert([{
                name,
                slug,
                price,
                compare_price: comparePrice,
                image,
                images,
                description,
                category,
                subcategory,
                inventory: inventory || 0,
                in_stock: inStock !== undefined ? inStock : true,
                featured: featured || false,
                visible: visible !== undefined ? visible : true,
                sizes,
                colors,
                material,
                care,
                servings,
                features,
                shipping_type: shippingType || 'free',
                shipping_amount: shippingAmount || 0,
            }])
            .select()
            .single();
        if (error) {
            console.error('Create product error:', error);
            return res.status(500).json({ message: 'Failed to create product' });
        }
        return res.status(201).json(toCamelCase(product));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function updateProduct(req, res) {
    try {
        const { id } = req.params;
        const updates = req.body;
        // Convert camelCase to snake_case for database columns
        const dbUpdates = {};
        if (updates.comparePrice !== undefined)
            dbUpdates.compare_price = updates.comparePrice;
        if (updates.inStock !== undefined)
            dbUpdates.in_stock = updates.inStock;
        if (updates.shippingType !== undefined)
            dbUpdates.shipping_type = updates.shippingType;
        if (updates.shippingAmount !== undefined)
            dbUpdates.shipping_amount = updates.shippingAmount;
        // Copy over other fields
        Object.keys(updates).forEach(key => {
            if (!['comparePrice', 'inStock', 'shippingType', 'shippingAmount'].includes(key)) {
                dbUpdates[key] = updates[key];
            }
        });
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: product, error } = await supabase
            .from('products')
            .update(dbUpdates)
            .eq('id', id)
            .select()
            .single();
        if (error || !product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        return res.json(toCamelCase(product));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function deleteProduct(req, res) {
    try {
        const { id } = req.params;
        console.log('Attempting to delete product with ID:', id);
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: product, error } = await supabase
            .from('products')
            .delete()
            .eq('id', id)
            .select()
            .single();
        if (error || !product) {
            console.log('Product not found:', id);
            return res.status(404).json({ message: 'Product not found' });
        }
        console.log('Product deleted successfully:', product.name);
        return res.json({ message: 'Product deleted successfully', product: toCamelCase(product) });
    }
    catch (err) {
        console.error('Delete error:', err);
        return res.status(500).json({ message: 'Server error', error: String(err) });
    }
}
async function searchProducts(req, res) {
    try {
        const { q } = req.query;
        if (!q || typeof q !== 'string') {
            return res.status(400).json({ message: 'Search query is required' });
        }
        const searchTerm = q.toLowerCase().trim();
        const supabase = (0, db_1.getSupabaseClient)();
        // Search in name, description, and category — hide products flagged as not visible
        const { data: products, error } = await supabase
            .from('products')
            .select('*')
            .neq('visible', false)
            .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,category.ilike.%${searchTerm}%`)
            .limit(20);
        if (error) {
            console.error('Search error:', error);
            throw error;
        }
        return res.json(toCamelCase(products || []));
    }
    catch (err) {
        console.error('Search error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
/**
 * Get related products based on category
 * Excludes the current product and returns random products from same category
 */
async function getRelatedProducts(req, res) {
    try {
        const { productId } = req.params;
        const limit = parseInt(req.query.limit) || 6;
        const supabase = (0, db_1.getSupabaseClient)();
        // First, get the current product to know its category
        const { data: currentProduct, error: productError } = await supabase
            .from('products')
            .select('category')
            .eq('id', productId)
            .single();
        if (productError || !currentProduct) {
            return res.status(404).json({ message: 'Product not found' });
        }
        // Get related products from same category, excluding current product
        const { data: relatedProducts, error: relatedError } = await supabase
            .from('products')
            .select('*')
            .eq('category', currentProduct.category)
            .neq('id', productId)
            .eq('in_stock', true)
            .neq('visible', false)
            .limit(limit * 2); // Get more than needed for randomization
        if (relatedError) {
            console.error('Related products error:', relatedError);
            throw relatedError;
        }
        // Shuffle and limit the results
        const shuffled = (relatedProducts || []).sort(() => Math.random() - 0.5);
        const limited = shuffled.slice(0, limit);
        return res.json(toCamelCase(limited));
    }
    catch (err) {
        console.error('Related products error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
/**
 * Admin endpoint to fix all products to be in stock
 * Used when products are accidentally marked as out of stock
 */
async function fixProductsStock(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        // Get all products
        const { data: allProducts, error: fetchError } = await supabase
            .from('products')
            .select('id, in_stock');
        if (fetchError)
            throw fetchError;
        const outOfStock = allProducts?.filter(p => !p.in_stock).length || 0;
        const total = allProducts?.length || 0;
        console.log(`📊 Products: ${total} total, ${outOfStock} out of stock`);
        if (outOfStock === 0) {
            return res.json({
                message: 'All products already in stock',
                total,
                outOfStock: 0
            });
        }
        // Only re-flag out-of-stock products as in stock. Do NOT overwrite the
        // `inventory` counts — those are the source of truth for oversell protection.
        const { error: updateError } = await supabase
            .from('products')
            .update({ in_stock: true })
            .eq('in_stock', false);
        if (updateError)
            throw updateError;
        console.log(`✅ Updated ${outOfStock} products to in stock`);
        return res.json({
            message: `Fixed ${outOfStock} products - all now in stock`,
            total,
            fixed: outOfStock
        });
    }
    catch (err) {
        console.error('Fix products stock error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listBundleProducts = listBundleProducts;
exports.getBundleProduct = getBundleProduct;
exports.createBundleProduct = createBundleProduct;
exports.updateBundleProduct = updateBundleProduct;
exports.deleteBundleProduct = deleteBundleProduct;
exports.searchBundleProducts = searchBundleProducts;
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
async function listBundleProducts(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: products, error } = await supabase
            .from('bundle_products')
            .select('*')
            .order('display_order', { ascending: true });
        if (error)
            throw error;
        return res.json(toCamelCase(products || []));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function getBundleProduct(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: product, error } = await supabase
            .from('bundle_products')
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
async function createBundleProduct(req, res) {
    try {
        const { name, slug, price, comparePrice, image, images, description, category, subcategory, inventory, inStock, featured, sizes, colors, material, care, servings, features, shippingType, shippingAmount, displayOrder } = req.body;
        if (!name || !slug || !price) {
            return res.status(400).json({ message: 'Name, slug, and price are required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if slug already exists
        const { data: existing } = await supabase
            .from('bundle_products')
            .select('id')
            .eq('slug', slug)
            .single();
        if (existing) {
            return res.status(400).json({ message: 'Product with this slug already exists' });
        }
        const { data: product, error } = await supabase
            .from('bundle_products')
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
                sizes,
                colors,
                material,
                care,
                servings,
                features,
                shipping_type: shippingType || 'free',
                shipping_amount: shippingAmount || 0,
                display_order: displayOrder || 0,
            }])
            .select()
            .single();
        if (error) {
            console.error('Create bundle product error:', error);
            return res.status(500).json({ message: 'Failed to create product' });
        }
        return res.status(201).json(toCamelCase(product));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function updateBundleProduct(req, res) {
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
        if (updates.displayOrder !== undefined)
            dbUpdates.display_order = updates.displayOrder;
        // Copy over other fields
        Object.keys(updates).forEach(key => {
            if (!['comparePrice', 'inStock', 'shippingType', 'shippingAmount', 'displayOrder'].includes(key)) {
                dbUpdates[key] = updates[key];
            }
        });
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: product, error } = await supabase
            .from('bundle_products')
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
async function deleteBundleProduct(req, res) {
    try {
        const { id } = req.params;
        console.log('Attempting to delete bundle product with ID:', id);
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: product, error } = await supabase
            .from('bundle_products')
            .delete()
            .eq('id', id)
            .select()
            .single();
        if (error || !product) {
            console.log('Bundle product not found:', id);
            return res.status(404).json({ message: 'Product not found' });
        }
        console.log('Bundle product deleted successfully:', product.name);
        return res.json({ message: 'Product deleted successfully', product: toCamelCase(product) });
    }
    catch (err) {
        console.error('Delete error:', err);
        return res.status(500).json({ message: 'Server error', error: String(err) });
    }
}
async function searchBundleProducts(req, res) {
    try {
        const { q } = req.query;
        if (!q || typeof q !== 'string') {
            return res.status(400).json({ message: 'Search query is required' });
        }
        const searchTerm = q.toLowerCase().trim();
        const supabase = (0, db_1.getSupabaseClient)();
        // Search in name, description, and category
        const { data: products, error } = await supabase
            .from('bundle_products')
            .select('*')
            .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,category.ilike.%${searchTerm}%`)
            .limit(20);
        if (error) {
            console.error('Search error:', error);
            throw error;
        }
        return res.json(toCamelCase(products || []));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}

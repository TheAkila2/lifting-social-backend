"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listBundleOffers = listBundleOffers;
exports.addToBundleOffers = addToBundleOffers;
exports.removeFromBundleOffers = removeFromBundleOffers;
exports.updateBundleOfferOrder = updateBundleOfferOrder;
exports.getAvailableProducts = getAvailableProducts;
exports.listBundles = listBundles;
exports.getBundle = getBundle;
exports.createBundle = createBundle;
exports.updateBundle = updateBundle;
exports.deleteBundle = deleteBundle;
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
// ============ BUNDLE OFFERS (Simplified - just product selection) ============
async function listBundleOffers(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        // Get all bundle offers with product details, ordered by display_order
        const { data: bundleOffers, error: error1 } = await supabase
            .from('bundle_offers')
            .select('id, product_id, display_order')
            .order('display_order', { ascending: true });
        if (error1)
            throw error1;
        if (!bundleOffers || bundleOffers.length === 0) {
            return res.json([]);
        }
        // Get product details for each bundle offer
        const productIds = bundleOffers.map(bo => bo.product_id);
        const { data: products, error: error2 } = await supabase
            .from('products')
            .select('*')
            .in('id', productIds);
        if (error2)
            throw error2;
        // Merge bundle offer metadata with product details
        const result = bundleOffers.map(bo => {
            const product = products?.find(p => p.id === bo.product_id);
            return {
                ...toCamelCase(product),
                bundleOfferId: bo.id,
                displayOrder: bo.display_order,
            };
        });
        return res.json(result);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function addToBundleOffers(req, res) {
    try {
        const { productId, displayOrder } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        if (!productId) {
            return res.status(400).json({ message: 'productId is required' });
        }
        // Verify product exists
        const { data: product, error: error1 } = await supabase
            .from('products')
            .select('id')
            .eq('id', productId)
            .single();
        if (error1 || !product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        // Check if already in bundle offers
        const { data: existing, error: error2 } = await supabase
            .from('bundle_offers')
            .select('id')
            .eq('product_id', productId)
            .single();
        if (existing) {
            return res.status(400).json({ message: 'Product already in bundle offers' });
        }
        // Add to bundle offers
        const { data: bundleOffer, error: error3 } = await supabase
            .from('bundle_offers')
            .insert({
            product_id: productId,
            display_order: displayOrder || 0,
        })
            .select()
            .single();
        if (error3)
            throw error3;
        return res.status(201).json(toCamelCase(bundleOffer));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function removeFromBundleOffers(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { error } = await supabase
            .from('bundle_offers')
            .delete()
            .eq('id', id);
        if (error)
            throw error;
        return res.json({ message: 'Product removed from bundle offers' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function updateBundleOfferOrder(req, res) {
    try {
        const { bundles } = req.body; // Array of {id, displayOrder}
        const supabase = (0, db_1.getSupabaseClient)();
        if (!Array.isArray(bundles)) {
            return res.status(400).json({ message: 'bundles must be an array' });
        }
        // Update each bundle offer's display order
        for (const bundle of bundles) {
            const { error } = await supabase
                .from('bundle_offers')
                .update({ display_order: bundle.displayOrder })
                .eq('id', bundle.id);
            if (error)
                throw error;
        }
        return res.json({ message: 'Bundle offer order updated' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function getAvailableProducts(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        // Get products already in bundle offers
        const { data: bundleOffers } = await supabase
            .from('bundle_offers')
            .select('product_id');
        const bundleProductIds = bundleOffers?.map(bo => bo.product_id) || [];
        // Get all products not in bundle offers
        let query = supabase
            .from('products')
            .select('id, name, category, price, image, in_stock');
        if (bundleProductIds.length > 0) {
            query = query.not('id', 'in', `(${bundleProductIds.join(',')})`);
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
// ============ LEGACY BUNDLES (Complex bundle system) ============
// Keep these functions for backward compatibility if needed
async function listBundles(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        // Get all bundles with their items
        const { data: bundles, error } = await supabase
            .from('bundles')
            .select('*')
            .eq('is_active', true);
        if (error)
            throw error;
        // For each bundle, fetch its items with product details
        const bundlesWithItems = await Promise.all((bundles || []).map(async (bundle) => {
            const { data: items } = await supabase
                .from('bundle_items')
                .select(`
            id,
            quantity,
            discounted_price,
            product_id,
            products (
              id,
              name,
              price,
              image,
              category
            )
          `)
                .eq('bundle_id', bundle.id);
            return {
                ...bundle,
                items: (items || []).map((item) => ({
                    id: item.id,
                    productId: item.product_id,
                    productName: item.products?.name,
                    price: item.products?.price,
                    image: item.products?.image,
                    quantity: item.quantity,
                    discountedPrice: item.discounted_price || item.products?.price,
                }))
            };
        }));
        return res.json(toCamelCase(bundlesWithItems || []));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function getBundle(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: bundle, error } = await supabase
            .from('bundles')
            .select('*')
            .eq('id', id)
            .single();
        if (error || !bundle)
            return res.status(404).json({ message: 'Bundle not found' });
        // Get bundle items with product details
        const { data: items } = await supabase
            .from('bundle_items')
            .select(`
        id,
        quantity,
        discounted_price,
        product_id,
        products (
          id,
          name,
          price,
          image,
          category
        )
      `)
            .eq('bundle_id', id);
        const bundleData = {
            ...bundle,
            items: (items || []).map((item) => ({
                id: item.id,
                productId: item.product_id,
                productName: item.products?.name,
                price: item.products?.price,
                image: item.products?.image,
                quantity: item.quantity,
                discountedPrice: item.discounted_price || item.products?.price,
            }))
        };
        return res.json(toCamelCase(bundleData));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function createBundle(req, res) {
    try {
        const { name, slug, description, bundlePrice, originalPrice, isActive, items } = req.body;
        if (!name || !slug || !bundlePrice) {
            return res.status(400).json({ message: 'Name, slug, and bundlePrice are required' });
        }
        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'Bundle must have at least one item' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if slug already exists
        const { data: existing } = await supabase
            .from('bundles')
            .select('id')
            .eq('slug', slug)
            .single();
        if (existing) {
            return res.status(400).json({ message: 'Bundle with this slug already exists' });
        }
        // Create bundle
        const { data: bundle, error: bundleError } = await supabase
            .from('bundles')
            .insert([{
                name,
                slug,
                description,
                bundle_price: bundlePrice,
                original_price: originalPrice,
                is_active: isActive !== undefined ? isActive : true,
            }])
            .select()
            .single();
        if (bundleError)
            throw bundleError;
        // Add bundle items
        const bundleItems = items.map((item) => ({
            bundle_id: bundle.id,
            product_id: item.productId,
            quantity: item.quantity || 1,
            discounted_price: item.discountedPrice || item.price,
        }));
        const { error: itemsError } = await supabase
            .from('bundle_items')
            .insert(bundleItems);
        if (itemsError)
            throw itemsError;
        // Return bundle with items
        const { data: createdBundle } = await supabase
            .from('bundle_items')
            .select(`
        id,
        quantity,
        discounted_price,
        product_id,
        products (
          id,
          name,
          price,
          image
        )
      `)
            .eq('bundle_id', bundle.id);
        const result = {
            ...bundle,
            items: (createdBundle || []).map((item) => ({
                id: item.id,
                productId: item.product_id,
                productName: item.products?.name,
                price: item.products?.price,
                image: item.products?.image,
                quantity: item.quantity,
                discountedPrice: item.discounted_price,
            }))
        };
        return res.status(201).json(toCamelCase(result));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function updateBundle(req, res) {
    try {
        const { id } = req.params;
        const { name, slug, description, bundlePrice, originalPrice, isActive, items } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        // Update bundle
        const { error: updateError } = await supabase
            .from('bundles')
            .update({
            name,
            slug,
            description,
            bundle_price: bundlePrice,
            original_price: originalPrice,
            is_active: isActive,
            updated_at: new Date().toISOString(),
        })
            .eq('id', id);
        if (updateError)
            throw updateError;
        // Delete existing items
        const { error: deleteError } = await supabase
            .from('bundle_items')
            .delete()
            .eq('bundle_id', id);
        if (deleteError)
            throw deleteError;
        // Add new items
        if (items && items.length > 0) {
            const bundleItems = items.map((item) => ({
                bundle_id: id,
                product_id: item.productId,
                quantity: item.quantity || 1,
                discounted_price: item.discountedPrice || item.price,
            }));
            const { error: itemsError } = await supabase
                .from('bundle_items')
                .insert(bundleItems);
            if (itemsError)
                throw itemsError;
        }
        // Fetch and return updated bundle
        const { data: bundle } = await supabase
            .from('bundles')
            .select('*')
            .eq('id', id)
            .single();
        const { data: updatedItems } = await supabase
            .from('bundle_items')
            .select(`
        id,
        quantity,
        discounted_price,
        product_id,
        products (
          id,
          name,
          price,
          image
        )
      `)
            .eq('bundle_id', id);
        const result = {
            ...bundle,
            items: (updatedItems || []).map((item) => ({
                id: item.id,
                productId: item.product_id,
                productName: item.products?.name,
                price: item.products?.price,
                image: item.products?.image,
                quantity: item.quantity,
                discountedPrice: item.discounted_price,
            }))
        };
        return res.json(toCamelCase(result));
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function deleteBundle(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        // Delete bundle items first (cascade handled by DB but being explicit)
        await supabase
            .from('bundle_items')
            .delete()
            .eq('bundle_id', id);
        // Delete bundle
        const { error } = await supabase
            .from('bundles')
            .delete()
            .eq('id', id);
        if (error)
            throw error;
        return res.json({ message: 'Bundle deleted successfully' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}

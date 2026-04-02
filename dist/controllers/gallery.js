"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reorderGalleryImages = exports.deleteGalleryImage = exports.updateGalleryImage = exports.createGalleryImage = exports.getGalleryImage = exports.listGalleryImages = void 0;
const supabase_1 = require("../lib/supabase");
const listGalleryImages = async (req, res) => {
    try {
        const { category, featured, limit = 100, offset = 0 } = req.query;
        let query = supabase_1.supabase.from('gallery_images').select('*');
        if (category && category !== 'All') {
            query = query.eq('category', category);
        }
        if (featured === 'true') {
            query = query.eq('is_featured', true);
        }
        const { data, error, count } = await query
            .order('order_number', { ascending: true })
            .order('created_at', { ascending: false })
            .range(Number(offset), Number(offset) + Number(limit) - 1);
        if (error)
            throw error;
        res.json({
            data,
            total: count,
            limit: Number(limit),
            offset: Number(offset),
        });
    }
    catch (error) {
        console.error('Error fetching gallery images:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.listGalleryImages = listGalleryImages;
const getGalleryImage = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase_1.supabase
            .from('gallery_images')
            .select('*')
            .eq('id', id)
            .single();
        if (error)
            throw error;
        if (!data)
            return res.status(404).json({ error: 'Gallery image not found' });
        res.json(data);
    }
    catch (error) {
        console.error('Error fetching gallery image:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.getGalleryImage = getGalleryImage;
const createGalleryImage = async (req, res) => {
    try {
        const { title, description, image_url, thumbnail_url, category, alt_text, is_featured } = req.body;
        const userId = req.user?.id;
        if (!image_url) {
            return res.status(400).json({ error: 'Image URL is required' });
        }
        // Get the highest order number
        const { data: lastImage } = await supabase_1.supabase
            .from('gallery_images')
            .select('order_number')
            .order('order_number', { ascending: false })
            .limit(1);
        const nextOrderNumber = (lastImage?.[0]?.order_number ?? -1) + 1;
        const { data, error } = await supabase_1.supabase
            .from('gallery_images')
            .insert({
            title: title || 'Untitled',
            description,
            image_url,
            thumbnail_url: thumbnail_url || image_url,
            category: category || 'Competition',
            alt_text: alt_text || title || 'Gallery image',
            uploaded_by: userId,
            is_featured: is_featured || false,
            order_number: nextOrderNumber,
        })
            .select()
            .single();
        if (error)
            throw error;
        res.status(201).json(data);
    }
    catch (error) {
        console.error('Error creating gallery image:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.createGalleryImage = createGalleryImage;
const updateGalleryImage = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, category, alt_text, is_featured, order_number } = req.body;
        const updateData = {};
        if (title !== undefined)
            updateData.title = title;
        if (description !== undefined)
            updateData.description = description;
        if (category !== undefined)
            updateData.category = category;
        if (alt_text !== undefined)
            updateData.alt_text = alt_text;
        if (is_featured !== undefined)
            updateData.is_featured = is_featured;
        if (order_number !== undefined)
            updateData.order_number = order_number;
        const { data, error } = await supabase_1.supabase
            .from('gallery_images')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        console.error('Error updating gallery image:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.updateGalleryImage = updateGalleryImage;
const deleteGalleryImage = async (req, res) => {
    try {
        const { id } = req.params;
        const { error } = await supabase_1.supabase.from('gallery_images').delete().eq('id', id);
        if (error)
            throw error;
        res.json({ message: 'Gallery image deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting gallery image:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.deleteGalleryImage = deleteGalleryImage;
const reorderGalleryImages = async (req, res) => {
    try {
        const { images } = req.body; // Array of { id, order_number }
        if (!Array.isArray(images)) {
            return res.status(400).json({ error: 'Images array is required' });
        }
        // Update each image's order number
        for (const image of images) {
            await supabase_1.supabase
                .from('gallery_images')
                .update({ order_number: image.order_number })
                .eq('id', image.id);
        }
        res.json({ message: 'Gallery images reordered successfully' });
    }
    catch (error) {
        console.error('Error reordering gallery images:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.reorderGalleryImages = reorderGalleryImages;

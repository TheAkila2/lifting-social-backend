"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reorderGalleries = exports.deleteGallery = exports.updateGallery = exports.createGallery = exports.listAdminGalleries = exports.listPublicGalleries = void 0;
const supabase_1 = require("../lib/supabase");
async function replaceCaptions(galleryId, captions) {
    await supabase_1.supabase.from('media_gallery_captions').delete().eq('gallery_id', galleryId);
    const validCaptions = (captions || []).filter((c) => c.caption?.trim());
    if (validCaptions.length === 0)
        return;
    const rows = validCaptions.map((c, index) => ({
        gallery_id: galleryId,
        caption: c.caption,
        sub_content: c.sub_content || null,
        order_number: c.order_number ?? index,
    }));
    const { error } = await supabase_1.supabase.from('media_gallery_captions').insert(rows);
    if (error)
        throw error;
}
const listPublicGalleries = async (_req, res) => {
    try {
        const { data: galleries, error } = await supabase_1.supabase
            .from('media_galleries')
            .select('id, title, link, cover_image_url, order_number')
            .eq('is_active', true)
            .order('order_number', { ascending: true });
        if (error)
            throw error;
        const { data: captions, error: captionsError } = await supabase_1.supabase
            .from('media_gallery_captions')
            .select('id, gallery_id, caption, sub_content, order_number')
            .order('order_number', { ascending: true });
        if (captionsError)
            throw captionsError;
        const result = (galleries || []).map((gallery) => ({
            ...gallery,
            captions: (captions || []).filter((c) => c.gallery_id === gallery.id),
        }));
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching media galleries:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.listPublicGalleries = listPublicGalleries;
const listAdminGalleries = async (_req, res) => {
    try {
        const { data: galleries, error } = await supabase_1.supabase
            .from('media_galleries')
            .select('*')
            .order('order_number', { ascending: true });
        if (error)
            throw error;
        const { data: captions, error: captionsError } = await supabase_1.supabase
            .from('media_gallery_captions')
            .select('*')
            .order('order_number', { ascending: true });
        if (captionsError)
            throw captionsError;
        const result = (galleries || []).map((gallery) => ({
            ...gallery,
            captions: (captions || []).filter((c) => c.gallery_id === gallery.id),
        }));
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching admin media galleries:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.listAdminGalleries = listAdminGalleries;
const createGallery = async (req, res) => {
    try {
        const { title, link, is_active, cover_image_url, captions } = req.body;
        if (!title || !link) {
            return res.status(400).json({ error: 'Title and link are required' });
        }
        const { data: lastGallery } = await supabase_1.supabase
            .from('media_galleries')
            .select('order_number')
            .order('order_number', { ascending: false })
            .limit(1);
        const nextOrderNumber = (lastGallery?.[0]?.order_number ?? -1) + 1;
        const { data, error } = await supabase_1.supabase
            .from('media_galleries')
            .insert({
            title,
            link,
            is_active: is_active ?? true,
            cover_image_url: cover_image_url || null,
            order_number: nextOrderNumber,
        })
            .select()
            .single();
        if (error)
            throw error;
        await replaceCaptions(data.id, captions);
        res.status(201).json({ ...data, captions: captions || [] });
    }
    catch (error) {
        console.error('Error creating media gallery:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.createGallery = createGallery;
const updateGallery = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, link, is_active, order_number, cover_image_url, captions } = req.body;
        const updateData = {};
        if (title !== undefined)
            updateData.title = title;
        if (link !== undefined)
            updateData.link = link;
        if (is_active !== undefined)
            updateData.is_active = is_active;
        if (order_number !== undefined)
            updateData.order_number = order_number;
        if (cover_image_url !== undefined)
            updateData.cover_image_url = cover_image_url;
        const { data, error } = await supabase_1.supabase
            .from('media_galleries')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        if (captions !== undefined) {
            await replaceCaptions(id, captions);
        }
        res.json(data);
    }
    catch (error) {
        console.error('Error updating media gallery:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.updateGallery = updateGallery;
const deleteGallery = async (req, res) => {
    try {
        const { id } = req.params;
        const { error } = await supabase_1.supabase.from('media_galleries').delete().eq('id', id);
        if (error)
            throw error;
        res.json({ message: 'Gallery deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting media gallery:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.deleteGallery = deleteGallery;
const reorderGalleries = async (req, res) => {
    try {
        const { galleries } = req.body; // Array of { id, order_number }
        if (!Array.isArray(galleries)) {
            return res.status(400).json({ error: 'Galleries array is required' });
        }
        for (const gallery of galleries) {
            await supabase_1.supabase
                .from('media_galleries')
                .update({ order_number: gallery.order_number })
                .eq('id', gallery.id);
        }
        res.json({ message: 'Galleries reordered successfully' });
    }
    catch (error) {
        console.error('Error reordering media galleries:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.reorderGalleries = reorderGalleries;

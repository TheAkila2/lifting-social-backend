"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateMediaPageSettings = exports.getMediaPageSettings = void 0;
const supabase_1 = require("../lib/supabase");
const getMediaPageSettings = async (_req, res) => {
    try {
        const { data, error } = await supabase_1.supabase
            .from('media_page_settings')
            .select('photography_cover_url, events_cover_url')
            .eq('id', 1)
            .single();
        if (error)
            throw error;
        res.json(data || { photography_cover_url: null, events_cover_url: null });
    }
    catch (error) {
        console.error('Error fetching media page settings:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.getMediaPageSettings = getMediaPageSettings;
const updateMediaPageSettings = async (req, res) => {
    try {
        const { photography_cover_url, events_cover_url } = req.body;
        const updateData = { updated_at: new Date().toISOString() };
        if (photography_cover_url !== undefined)
            updateData.photography_cover_url = photography_cover_url;
        if (events_cover_url !== undefined)
            updateData.events_cover_url = events_cover_url;
        const { data, error } = await supabase_1.supabase
            .from('media_page_settings')
            .upsert({ id: 1, ...updateData })
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        console.error('Error updating media page settings:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.updateMediaPageSettings = updateMediaPageSettings;

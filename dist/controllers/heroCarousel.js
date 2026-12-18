"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.toggleHeroSlide = exports.updateHeroSlide = exports.reorderHeroSlides = exports.deleteHeroSlide = exports.createHeroSlide = exports.listHeroSlides = exports.heroUploadMiddleware = void 0;
const multer_1 = __importDefault(require("multer"));
const cloudinary_1 = require("cloudinary");
const stream_1 = require("stream");
const config_1 = require("../config");
const supabase_1 = require("../lib/supabase");
if (config_1.CLOUDINARY_API_KEY && config_1.CLOUDINARY_API_SECRET && config_1.CLOUDINARY_CLOUD_NAME) {
    cloudinary_1.v2.config({
        cloud_name: config_1.CLOUDINARY_CLOUD_NAME,
        api_key: config_1.CLOUDINARY_API_KEY,
        api_secret: config_1.CLOUDINARY_API_SECRET,
    });
}
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype.startsWith('image/'))
            cb(null, true);
        else
            cb(new Error('Only image files are allowed'));
    },
});
exports.heroUploadMiddleware = upload.single('file');
const listHeroSlides = async (req, res) => {
    try {
        const { all } = req.query;
        let query = supabase_1.supabase.from('hero_carousel_images').select('*');
        if (all !== 'true') {
            query = query.eq('is_active', true);
        }
        const { data, error } = await query
            .order('display_order', { ascending: true })
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        res.json({ data: data || [] });
    }
    catch (error) {
        console.error('Error fetching hero slides:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.listHeroSlides = listHeroSlides;
const createHeroSlide = async (req, res) => {
    try {
        const file = req.file;
        if (!file)
            return res.status(400).json({ error: 'No file uploaded' });
        const cloudinaryConfigured = !!(config_1.CLOUDINARY_API_KEY && config_1.CLOUDINARY_API_SECRET && config_1.CLOUDINARY_CLOUD_NAME);
        if (!cloudinaryConfigured) {
            return res.status(501).json({ error: 'Image upload service not configured' });
        }
        const userId = req.user?.id;
        const linkUrl = typeof req.body?.link_url === 'string' ? req.body.link_url.trim() : '';
        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary_1.v2.uploader.upload_stream({
                folder: 'lifting-social/hero-carousel',
                resource_type: 'image',
                transformation: [
                    { width: 1080, height: 1080, crop: 'limit' },
                    { quality: 'auto' },
                    { fetch_format: 'auto' },
                ],
            }, (err, result) => {
                if (err)
                    return reject(err);
                resolve(result);
            });
            const readStream = new stream_1.Readable();
            readStream.push(file.buffer);
            readStream.push(null);
            readStream.pipe(stream);
        });
        const { data: lastSlide } = await supabase_1.supabase
            .from('hero_carousel_images')
            .select('display_order')
            .order('display_order', { ascending: false })
            .limit(1);
        const nextOrder = (lastSlide?.[0]?.display_order ?? -1) + 1;
        const { data, error } = await supabase_1.supabase
            .from('hero_carousel_images')
            .insert({
            image_url: uploadResult.secure_url,
            public_id: uploadResult.public_id,
            link_url: linkUrl || null,
            display_order: nextOrder,
            is_active: true,
            uploaded_by: userId,
        })
            .select()
            .single();
        if (error)
            throw error;
        res.status(201).json(data);
    }
    catch (error) {
        console.error('Error creating hero slide:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.createHeroSlide = createHeroSlide;
const deleteHeroSlide = async (req, res) => {
    try {
        const { id } = req.params;
        const { data: slide } = await supabase_1.supabase
            .from('hero_carousel_images')
            .select('public_id')
            .eq('id', id)
            .single();
        if (slide?.public_id) {
            try {
                await cloudinary_1.v2.uploader.destroy(slide.public_id);
            }
            catch (cloudErr) {
                console.warn('Cloudinary destroy failed (continuing):', cloudErr);
            }
        }
        const { error } = await supabase_1.supabase.from('hero_carousel_images').delete().eq('id', id);
        if (error)
            throw error;
        res.json({ message: 'Hero slide deleted' });
    }
    catch (error) {
        console.error('Error deleting hero slide:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.deleteHeroSlide = deleteHeroSlide;
const reorderHeroSlides = async (req, res) => {
    try {
        const { slides } = req.body;
        if (!Array.isArray(slides)) {
            return res.status(400).json({ error: 'slides array is required' });
        }
        for (const s of slides) {
            await supabase_1.supabase
                .from('hero_carousel_images')
                .update({ display_order: s.display_order })
                .eq('id', s.id);
        }
        res.json({ message: 'Hero slides reordered' });
    }
    catch (error) {
        console.error('Error reordering hero slides:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.reorderHeroSlides = reorderHeroSlides;
const updateHeroSlide = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = {};
        if (req.body?.link_url !== undefined) {
            const link = typeof req.body.link_url === 'string' ? req.body.link_url.trim() : '';
            updates.link_url = link || null;
        }
        if (req.body?.is_active !== undefined) {
            updates.is_active = !!req.body.is_active;
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No updatable fields provided' });
        }
        const { data, error } = await supabase_1.supabase
            .from('hero_carousel_images')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        console.error('Error updating hero slide:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.updateHeroSlide = updateHeroSlide;
const toggleHeroSlide = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_active } = req.body;
        const { data, error } = await supabase_1.supabase
            .from('hero_carousel_images')
            .update({ is_active: !!is_active })
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        console.error('Error toggling hero slide:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.toggleHeroSlide = toggleHeroSlide;

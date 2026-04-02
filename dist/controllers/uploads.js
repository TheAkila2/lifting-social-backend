"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadMiddleware = void 0;
exports.uploadHandler = uploadHandler;
const multer_1 = __importDefault(require("multer"));
const cloudinary_1 = require("cloudinary");
const stream_1 = require("stream");
const config_1 = require("../config");
const supabase_1 = require("../lib/supabase");
// Configure cloudinary if keys present
if (config_1.CLOUDINARY_API_KEY && config_1.CLOUDINARY_API_SECRET && config_1.CLOUDINARY_CLOUD_NAME) {
    cloudinary_1.v2.config({
        cloud_name: config_1.CLOUDINARY_CLOUD_NAME,
        api_key: config_1.CLOUDINARY_API_KEY,
        api_secret: config_1.CLOUDINARY_API_SECRET,
    });
}
// Configure multer for file upload (max 10MB)
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(), // Store files in memory as buffer
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
    },
    fileFilter: (req, file, cb) => {
        // Accept only image files
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        }
        else {
            cb(new Error('Only image files are allowed'));
        }
    }
});
exports.uploadMiddleware = upload.single('file');
async function uploadHandler(req, res) {
    try {
        const file = req.file;
        console.log('📤 Upload request received');
        console.log('File present:', !!file);
        if (!file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }
        // Get optional metadata from request body
        const { category = 'Other', title, alt_text } = req.body;
        console.log('Upload metadata:', { category, title: title || 'auto-generated', alt_text: alt_text || 'auto-generated' });
        // Check if Cloudinary is configured
        const cloudinaryConfigured = !!(config_1.CLOUDINARY_API_KEY && config_1.CLOUDINARY_API_SECRET && config_1.CLOUDINARY_CLOUD_NAME);
        console.log('Cloudinary configured:', cloudinaryConfigured);
        console.log('Cloudinary cloud name:', config_1.CLOUDINARY_CLOUD_NAME || 'NOT SET');
        if (!cloudinaryConfigured) {
            console.error('❌ Cloudinary credentials not configured');
            // Fallback: return a placeholder or save locally
            return res.status(501).json({
                message: 'Image upload service not configured. Please configure Cloudinary credentials in .env.local',
                url: '/placeholder-image.jpg'
            });
        }
        // Upload to Cloudinary
        return new Promise((resolve, reject) => {
            const uploadStream = cloudinary_1.v2.uploader.upload_stream({
                folder: 'lifting-social',
                resource_type: 'image',
                transformation: [
                    { width: 1920, height: 1080, crop: 'limit' }, // Max dimensions
                    { quality: 'auto' }, // Automatic quality optimization
                    { fetch_format: 'auto' } // Automatic format optimization
                ]
            }, async (error, result) => {
                if (error) {
                    console.error('Cloudinary upload error:', error);
                    return res.status(500).json({
                        message: 'Failed to upload image',
                        error: error.message
                    });
                }
                // Save to gallery_images table
                try {
                    const imageTitle = title || `Image ${Date.now()}`;
                    const imageAltText = alt_text || imageTitle;
                    console.log('💾 Saving to database...');
                    console.log('Image data:', {
                        title: imageTitle,
                        category,
                        url: result?.secure_url
                    });
                    const { data: galleryImage, error: dbError } = await supabase_1.supabase
                        .from('gallery_images')
                        .insert({
                        title: imageTitle,
                        image_url: result?.secure_url,
                        alt_text: imageAltText,
                        category: category,
                        is_featured: false,
                        order_number: 0
                    })
                        .select()
                        .single();
                    if (dbError) {
                        console.error('❌ Database save error:', dbError.message);
                        console.error('Error details:', dbError);
                        // Still return success since Cloudinary upload worked
                        return res.json({
                            url: result?.secure_url,
                            public_id: result?.public_id,
                            width: result?.width,
                            height: result?.height,
                            format: result?.format,
                            warning: 'Image uploaded but not saved to gallery database',
                            error: dbError.message
                        });
                    }
                    console.log('✅ Image saved to database:', galleryImage.id);
                    return res.json({
                        url: result?.secure_url,
                        public_id: result?.public_id,
                        width: result?.width,
                        height: result?.height,
                        format: result?.format,
                        gallery_image: galleryImage,
                        success: true
                    });
                }
                catch (dbError) {
                    console.error('❌ Database exception:', dbError.message);
                    console.error('Exception details:', dbError);
                    return res.json({
                        url: result?.secure_url,
                        public_id: result?.public_id,
                        width: result?.width,
                        height: result?.height,
                        format: result?.format,
                        warning: 'Image uploaded but database save failed'
                    });
                }
            });
            const readStream = new stream_1.Readable();
            readStream.push(file.buffer);
            readStream.push(null);
            readStream.pipe(uploadStream);
        });
    }
    catch (error) {
        console.error('Upload exception:', error);
        return res.status(500).json({
            message: 'Upload failed',
            error: error.message
        });
    }
}

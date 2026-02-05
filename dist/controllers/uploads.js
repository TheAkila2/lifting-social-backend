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
        if (!file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }
        // Check if Cloudinary is configured
        if (!config_1.CLOUDINARY_API_KEY || !config_1.CLOUDINARY_API_SECRET || !config_1.CLOUDINARY_CLOUD_NAME) {
            // Fallback: return a placeholder or save locally
            return res.status(501).json({
                message: 'Image upload service not configured. Please configure Cloudinary credentials.',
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
            }, (error, result) => {
                if (error) {
                    console.error('Cloudinary upload error:', error);
                    return res.status(500).json({
                        message: 'Failed to upload image',
                        error: error.message
                    });
                }
                return res.json({
                    url: result?.secure_url,
                    public_id: result?.public_id,
                    width: result?.width,
                    height: result?.height,
                    format: result?.format
                });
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

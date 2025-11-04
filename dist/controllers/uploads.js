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
// configure cloudinary if keys present
if (config_1.CLOUDINARY_API_KEY && config_1.CLOUDINARY_API_SECRET && config_1.CLOUDINARY_CLOUD_NAME) {
    cloudinary_1.v2.config({
        cloud_name: config_1.CLOUDINARY_CLOUD_NAME,
        api_key: config_1.CLOUDINARY_API_KEY,
        api_secret: config_1.CLOUDINARY_API_SECRET,
    });
}
const upload = (0, multer_1.default)();
exports.uploadMiddleware = upload.single('file');
function uploadHandler(req, res) {
    // This handler accepts a multipart file under 'file' and uploads to Cloudinary
    (0, exports.uploadMiddleware)(req, res, async (err) => {
        if (err)
            return res.status(400).json({ message: 'Upload error', err });
        const file = req.file;
        if (!file)
            return res.status(400).json({ message: 'No file uploaded' });
        try {
            const uploadStream = cloudinary_1.v2.uploader.upload_stream({ folder: 'lifting-social' }, (error, result) => {
                if (error)
                    return res.status(500).json({ message: 'Upload failed', error });
                return res.json({ url: result?.secure_url, public_id: result?.public_id });
            });
            const readStream = new stream_1.Readable();
            readStream.push(file.buffer);
            readStream.push(null);
            readStream.pipe(uploadStream);
        }
        catch (e) {
            return res.status(500).json({ message: 'Upload exception', e });
        }
    });
}

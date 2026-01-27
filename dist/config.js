"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLOUDINARY_API_SECRET = exports.CLOUDINARY_API_KEY = exports.CLOUDINARY_CLOUD_NAME = exports.PORT = exports.JWT_SECRET = exports.SUPABASE_KEY = exports.SUPABASE_URL = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
// Load .env file from the project root
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../.env') });
exports.SUPABASE_URL = process.env.SUPABASE_URL || '';
exports.SUPABASE_KEY = process.env.SUPABASE_KEY || '';
exports.JWT_SECRET = process.env.JWT_SECRET || 'change_me';
exports.PORT = process.env.PORT ? Number(process.env.PORT) : 5000;
exports.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || '';
exports.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || '';
exports.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || '';

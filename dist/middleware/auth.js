"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireAdmin = requireAdmin;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    // Debug logging
    console.log('🔐 Auth middleware - checking request...');
    console.log('Authorization header present:', !!authHeader);
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        console.log('❌ No Bearer token in Authorization header');
        return res.status(401).json({ message: 'Unauthorized' });
    }
    const token = authHeader.split(' ')[1];
    console.log('Token length:', token.length);
    console.log('Token preview:', token.substring(0, 50) + '...');
    try {
        const payload = jsonwebtoken_1.default.verify(token, config_1.JWT_SECRET);
        console.log('✅ Token verified successfully. User:', payload.email);
        req.user = payload;
        next();
    }
    catch (err) {
        console.log('❌ Token verification failed:', err.message);
        console.log('JWT_SECRET length:', config_1.JWT_SECRET.length);
        return res.status(401).json({ message: 'Invalid token' });
    }
}
// Admin-only middleware
function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const payload = jsonwebtoken_1.default.verify(token, config_1.JWT_SECRET);
        req.user = payload;
        // Check if user is admin
        if (payload.role !== 'admin') {
            return res.status(403).json({ message: 'Forbidden: Admin access required' });
        }
        next();
    }
    catch (err) {
        return res.status(401).json({ message: 'Invalid token' });
    }
}

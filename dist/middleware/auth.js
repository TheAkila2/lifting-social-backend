"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireSyncKey = requireSyncKey;
exports.requireAdmin = requireAdmin;
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const payload = jsonwebtoken_1.default.verify(token, config_1.JWT_SECRET);
        req.user = payload;
        next();
    }
    catch (err) {
        return res.status(401).json({ message: 'Invalid token' });
    }
}
// Authenticates inbound WL-System sync webhooks via a shared secret sent as
// `Authorization: Bearer <SYNC_API_KEY>`. Without this, anyone could POST fake
// competition state / live results to the public-facing sync endpoints.
function requireSyncKey(req, res, next) {
    if (!config_1.SYNC_API_KEY) {
        console.error('SYNC_API_KEY is not configured; rejecting WL-System sync request');
        return res.status(503).json({ message: 'Sync not configured' });
    }
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const provided = Buffer.from(token);
    const expected = Buffer.from(config_1.SYNC_API_KEY);
    if (provided.length !== expected.length || !crypto_1.default.timingSafeEqual(provided, expected)) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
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

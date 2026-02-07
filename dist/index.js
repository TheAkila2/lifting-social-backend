"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const http_1 = require("http");
const routes_1 = __importDefault(require("./routes"));
const config_1 = require("./config");
const db_1 = require("./utils/db");
// import { startRSSCronJob } from './services/cron'
const websocket_1 = require("./services/websocket");
async function main() {
    try {
        const connected = await (0, db_1.testConnection)();
        if (connected) {
            console.log('Connected to Supabase');
        }
        else {
            console.warn('Supabase connection test failed');
        }
    }
    catch (err) {
        console.warn('Supabase connection warning:', err);
    }
    const app = (0, express_1.default)();
    const httpServer = (0, http_1.createServer)(app);
    app.use((0, cors_1.default)());
    app.use(express_1.default.json());
    // Request logging middleware
    app.use((req, res, next) => {
        console.log(`📥 ${req.method} ${req.path}`);
        next();
    });
    app.use(routes_1.default);
    // Global error handler
    app.use((err, req, res, next) => {
        console.error('🚨 Unhandled error:', err);
        res.status(500).json({ error: 'Internal server error', details: err.message });
    });
    // Initialize WebSocket server for live competition updates
    (0, websocket_1.initializeWebSocket)(httpServer);
    console.log('WebSocket server initialized for live competitions');
    httpServer.listen(config_1.PORT, () => {
        console.log(`API listening on http://localhost:${config_1.PORT}`);
        console.log(`WebSocket available at ws://localhost:${config_1.PORT}`);
        // Start RSS feed cron job (every 30 minutes)
        // startRSSCronJob('*/30 * * * *')
    });
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});

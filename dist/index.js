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
const cron_1 = require("./services/cron");
const websocket_1 = require("./services/websocket");
const payments_1 = require("./controllers/payments");
const payhere_1 = require("./controllers/payhere");
const facebook_1 = require("./controllers/facebook");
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
    // Behind Railway/Vercel proxies, trust the first proxy so req.ip reflects the
    // real client (needed for rate limiting).
    app.set('trust proxy', 1);
    // Restrict CORS to known browser origins. Requests with no Origin header
    // (server-to-server, curl, the WL-System sync) are allowed through.
    const allowedOrigins = (process.env.CORS_ORIGINS ||
        [
            process.env.FRONTEND_URL,
            'http://localhost:3001',
            'http://localhost:4173',
            'https://www.theliftingsocial.com',
            'https://theliftingsocial.com',
            'https://store.theliftingsocial.com',
            // The standalone LiftSync marketing/download site (apps/website),
            // separate Vercel project from the main site.
            'https://liftsync.theliftingsocial.com',
            // The LiftSync desktop app's renderer is served by its own local
            // Express server on this fixed port (apps/desktop/src/server/config),
            // so requests to /api/liftsync/* genuinely originate from this origin
            // in every installation, not a web page.
            'http://localhost:47293',
        ]
            .filter(Boolean)
            .join(','))
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    app.use((0, cors_1.default)({
        origin: (origin, cb) => {
            if (!origin || allowedOrigins.includes(origin))
                return cb(null, true);
            return cb(new Error('Not allowed by CORS'));
        },
        credentials: true,
    }));
    // Stripe webhook: must receive the exact raw bytes to verify its
    // signature, so it's mounted ahead of the global JSON body parser below.
    app.post('/api/payments/webhook', express_1.default.raw({ type: 'application/json' }), payments_1.paymentWebhook);
    // Facebook webhook: Meta signs the exact raw bytes with X-Hub-Signature-256,
    // so this must also be mounted ahead of the global JSON body parser.
    app.post('/api/facebook/webhook', express_1.default.raw({ type: 'application/json' }), facebook_1.handleWebhook);
    // PayHere IPN: posted as application/x-www-form-urlencoded, not JSON - its
    // signature is computed over discrete field values (not raw bytes), so a
    // normal parsed body is fine, just needs its own urlencoded parser since
    // there's no global one for the rest of the app.
    app.post('/api/payments/payhere/notify', express_1.default.urlencoded({ extended: true }), payhere_1.payhereNotify);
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
        const isProd = process.env.NODE_ENV === 'production';
        res.status(500).json({ error: 'Internal server error', ...(isProd ? {} : { details: err.message }) });
    });
    // Initialize WebSocket server for live competition updates
    (0, websocket_1.initializeWebSocket)(httpServer);
    console.log('WebSocket server initialized for live competitions');
    httpServer.listen(config_1.PORT, () => {
        console.log(`API listening on http://localhost:${config_1.PORT}`);
        console.log(`WebSocket available at ws://localhost:${config_1.PORT}`);
        // Start RSS feed cron job if enabled
        const rssCronEnabled = process.env.ENABLE_RSS_CRON !== 'false';
        if (rssCronEnabled) {
            const schedule = process.env.RSS_CRON_SCHEDULE || '0 */6 * * *';
            (0, cron_1.startRSSCronJob)(schedule);
        }
        else {
            console.log('RSS cron job disabled (set ENABLE_RSS_CRON to enable)');
        }
        // Start Facebook Page sync cron job if enabled (backup to the webhook path)
        const fbCronEnabled = process.env.ENABLE_FB_SYNC_CRON !== 'false';
        if (fbCronEnabled) {
            const fbSchedule = process.env.FB_SYNC_CRON_SCHEDULE || '*/30 * * * *';
            (0, cron_1.startFacebookSyncCronJob)(fbSchedule);
        }
        else {
            console.log('Facebook sync cron job disabled (set ENABLE_FB_SYNC_CRON to enable)');
        }
    });
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});

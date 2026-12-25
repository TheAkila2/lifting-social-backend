"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authCtrl = __importStar(require("./controllers/auth"));
const productsCtrl = __importStar(require("./controllers/products"));
const bundlesCtrl = __importStar(require("./controllers/bundles"));
const bundleProductsCtrl = __importStar(require("./controllers/bundleProducts"));
const uploadsCtrl = __importStar(require("./controllers/uploads"));
const paymentsCtrl = __importStar(require("./controllers/payments"));
const payhereCtrl = __importStar(require("./controllers/payhere"));
const appSettingsCtrl = __importStar(require("./controllers/appSettings"));
const eventsCtrl = __importStar(require("./controllers/events"));
const coachesCtrl = __importStar(require("./controllers/coaches"));
const statsCtrl = __importStar(require("./controllers/stats"));
const profileCtrl = __importStar(require("./controllers/profile"));
const ordersCtrl = __importStar(require("./controllers/orders"));
const programsCtrl = __importStar(require("./controllers/programs"));
const chatCtrl = __importStar(require("./controllers/chat"));
const eventRegCtrl = __importStar(require("./controllers/eventRegistrations"));
const wlSystemCtrl = __importStar(require("./controllers/wlSystemSync"));
const reviewsCtrl = __importStar(require("./controllers/reviews"));
const galleryCtrl = __importStar(require("./controllers/gallery"));
const mediaGalleriesCtrl = __importStar(require("./controllers/mediaGalleries"));
const mediaPageSettingsCtrl = __importStar(require("./controllers/mediaPageSettings"));
const heroCarouselCtrl = __importStar(require("./controllers/heroCarousel"));
const facebookCtrl = __importStar(require("./controllers/facebook"));
const liftsyncCtrl = __importStar(require("./controllers/liftsync"));
const auth_1 = require("./middleware/auth");
const rateLimit_1 = require("./middleware/rateLimit");
const router = (0, express_1.Router)();
// Throttle auth + payment endpoints to limit brute-force / abuse.
const authLimiter = (0, rateLimit_1.rateLimit)({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many attempts, please try again later.' });
const paymentLimiter = (0, rateLimit_1.rateLimit)({ windowMs: 15 * 60 * 1000, max: 30, key: (req) => req.user?.id || req.ip || 'unknown' });
// Keyed by IP (not an authenticated user yet) - prevents brute-forcing
// activation codes by guessing.
const liftsyncActivateLimiter = (0, rateLimit_1.rateLimit)({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many attempts, please try again later.' });
// Auth
router.post('/api/auth/signup', authLimiter, authCtrl.signup);
router.post('/api/auth/login', authLimiter, authCtrl.login);
router.post('/api/auth/google/callback', authLimiter, authCtrl.googleCallback);
// LiftSync desktop app licensing (Google sign-in + activation code)
router.post('/api/liftsync/auth/google', authLimiter, liftsyncCtrl.googleAuth);
router.post('/api/liftsync/activate', liftsyncActivateLimiter, liftsyncCtrl.activate);
router.post('/api/liftsync/renew', liftsyncActivateLimiter, liftsyncCtrl.renew);
router.post('/api/liftsync/verify', liftsyncCtrl.verifyLicense);
router.get('/api/liftsync/latest-release', liftsyncCtrl.getLatestRelease);
router.post('/api/liftsync/self-serve/generate-code', auth_1.requireAuth, liftsyncActivateLimiter, liftsyncCtrl.generateSelfServeCode);
router.get('/api/admin/liftsync/codes', auth_1.requireAdmin, liftsyncCtrl.adminListCodes);
router.post('/api/admin/liftsync/codes', auth_1.requireAdmin, liftsyncCtrl.adminCreateCodes);
router.patch('/api/admin/liftsync/codes/:id', auth_1.requireAdmin, liftsyncCtrl.adminUpdateCode);
router.get('/api/admin/liftsync/users', auth_1.requireAdmin, liftsyncCtrl.adminListUsers);
// Products (public reads, admin-only writes)
router.get('/api/products', productsCtrl.listProducts);
router.get('/api/products/search', productsCtrl.searchProducts);
router.get('/api/products/:id', productsCtrl.getProduct);
router.get('/api/products/:productId/related', productsCtrl.getRelatedProducts);
router.post('/api/products', auth_1.requireAdmin, productsCtrl.createProduct);
router.put('/api/products/:id', auth_1.requireAdmin, productsCtrl.updateProduct);
router.delete('/api/products/:id', auth_1.requireAdmin, productsCtrl.deleteProduct);
router.post('/api/admin/fix-products-stock', auth_1.requireAdmin, productsCtrl.fixProductsStock);
// Bundles (public reads, admin-only writes)
router.get('/api/bundles', bundlesCtrl.listBundles);
router.get('/api/bundles/:id', bundlesCtrl.getBundle);
router.post('/api/bundles', auth_1.requireAdmin, bundlesCtrl.createBundle);
router.put('/api/bundles/:id', auth_1.requireAdmin, bundlesCtrl.updateBundle);
router.delete('/api/bundles/:id', auth_1.requireAdmin, bundlesCtrl.deleteBundle);
// Bundle Products (independent section - separate products just for bundles)
router.get('/api/bundle-products', bundleProductsCtrl.listBundleProducts);
router.get('/api/bundle-products/search', bundleProductsCtrl.searchBundleProducts);
router.get('/api/bundle-products/:id', bundleProductsCtrl.getBundleProduct);
router.post('/api/bundle-products', auth_1.requireAdmin, bundleProductsCtrl.createBundleProduct);
router.put('/api/bundle-products/:id', auth_1.requireAdmin, bundleProductsCtrl.updateBundleProduct);
router.delete('/api/bundle-products/:id', auth_1.requireAdmin, bundleProductsCtrl.deleteBundleProduct);
// Events (public reads, admin writes, authenticated users can register)
router.get('/api/events', eventsCtrl.listEvents);
router.get('/api/events/:slug', eventsCtrl.getEvent);
router.post('/api/events', auth_1.requireAdmin, eventsCtrl.createEvent);
router.put('/api/events/:id', auth_1.requireAdmin, eventsCtrl.updateEvent);
router.delete('/api/events/:id', auth_1.requireAdmin, eventsCtrl.deleteEvent);
router.get('/api/events/:eventId/preliminary-entries', eventRegCtrl.getPreliminaryEntries);
router.get('/api/events/:eventId/final-entries', eventRegCtrl.getFinalEntries);
// Event Registrations (authenticated users)
router.get('/api/registrations', auth_1.requireAuth, eventRegCtrl.getMyRegistrations);
router.get('/api/registrations/:id', auth_1.requireAuth, eventRegCtrl.getRegistration);
router.post('/api/registrations', auth_1.requireAuth, eventRegCtrl.registerForEvent);
router.put('/api/registrations/:id', auth_1.requireAuth, eventRegCtrl.updateRegistration);
router.delete('/api/registrations/:id', auth_1.requireAuth, eventRegCtrl.deleteRegistration);
router.get('/api/registrations/check/:eventId', auth_1.requireAuth, eventRegCtrl.checkEventRegistration);
router.post('/api/registrations/:id/preliminary', auth_1.requireAuth, eventRegCtrl.submitPreliminaryEntry);
router.get('/api/registrations/:id/preliminary-athletes', auth_1.requireAuth, eventRegCtrl.getPreliminaryAthletes);
router.post('/api/registrations/:id/final', auth_1.requireAuth, eventRegCtrl.submitFinalEntry);
router.post('/api/registrations/:id/pay', auth_1.requireAuth, eventRegCtrl.payEntryFee);
// Team Management (authenticated team managers)
router.get('/api/registrations/:id/members', auth_1.requireAuth, eventRegCtrl.getTeamMembers);
router.post('/api/registrations/:id/members', auth_1.requireAuth, eventRegCtrl.addTeamMember);
router.delete('/api/registrations/:id/members/:memberId', auth_1.requireAuth, eventRegCtrl.removeTeamMember);
// Event Registrations (admin)
router.get('/api/admin/events/:eventId/registrations', auth_1.requireAdmin, eventRegCtrl.getEventRegistrations);
router.get('/api/admin/events/:eventId/registrations/stats', auth_1.requireAdmin, eventRegCtrl.getEventRegistrationStats);
router.put('/api/admin/registrations/:id/status', auth_1.requireAdmin, eventRegCtrl.updateRegistrationStatus);
router.post('/api/admin/registrations/approve-preliminary', auth_1.requireAdmin, eventRegCtrl.bulkApprovePreliminary);
router.post('/api/admin/registrations/approve-final', auth_1.requireAdmin, eventRegCtrl.bulkApproveFinal);
router.post('/api/admin/events/:eventId/assign-lots', auth_1.requireAdmin, eventRegCtrl.assignLotNumbers);
// Coaches (public reads, admin-only writes)
router.get('/api/coaches', coachesCtrl.listCoaches);
router.get('/api/coaches/:id', coachesCtrl.getCoach);
router.post('/api/coaches', auth_1.requireAdmin, coachesCtrl.createCoach);
router.put('/api/coaches/:id', auth_1.requireAdmin, coachesCtrl.updateCoach);
router.delete('/api/coaches/:id', auth_1.requireAdmin, coachesCtrl.deleteCoach);
// Health
router.get('/api/health', (_req, res) => res.json({ ok: true, now: Date.now() }));
// Test email endpoint (for debugging)
router.post('/api/test-email', async (req, res) => {
    try {
        const { sendEmail } = await Promise.resolve().then(() => __importStar(require('./services/email')));
        const { sendRegistrationConfirmation, sendRegistrationApproval } = await Promise.resolve().then(() => __importStar(require('./services/competitionEmails')));
        console.log('🧪 Testing email functions...');
        // Test 1: Basic email
        const result1 = await sendEmail({
            to: process.env.EMAIL_USER || 'test@example.com',
            subject: 'Test Email from Backend',
            html: '<h1>Backend Email Test</h1><p>If you see this, the email system is working!</p>'
        });
        console.log('✅ Basic email result:', result1);
        // Test 2: Registration confirmation
        const result2 = await sendRegistrationConfirmation({
            userEmail: process.env.EMAIL_USER || 'test@example.com',
            athleteName: 'Test Athlete',
            competitionName: 'Test Competition 2026',
            competitionDate: 'Saturday, February 15, 2026',
            competitionLocation: 'Colombo, Sri Lanka',
            registrationType: 'individual',
            weightCategory: '73kg',
            ageCategory: 'Senior'
        });
        console.log('✅ Registration confirmation result:', result2);
        // Test 3: Registration approval
        const result3 = await sendRegistrationApproval({
            userEmail: process.env.EMAIL_USER || 'test@example.com',
            athleteName: 'Test Athlete',
            competitionName: 'Test Competition 2026',
            competitionDate: 'Saturday, February 15, 2026',
            preliminaryEntryOpen: true,
            preliminaryStartDate: 'February 8, 2026'
        });
        console.log('✅ Registration approval result:', result3);
        res.json({ success: true, results: { basic: result1, confirmation: result2, approval: result3 } });
    }
    catch (error) {
        console.error('❌ Test email error:', error);
        res.status(500).json({ success: false, error: error.message, stack: error.stack });
    }
});
// Stats (public endpoint)
router.get('/api/stats', statsCtrl.getStats);
router.get('/api/admin/stats/shop', auth_1.requireAdmin, statsCtrl.getShopStats);
// Uploads (authenticated users can upload images)
router.post('/api/uploads', auth_1.requireAuth, uploadsCtrl.uploadMiddleware, uploadsCtrl.uploadHandler);
// Payments (authenticated users can create; the webhook is mounted directly
// on the app in index.ts, ahead of express.json(), so it gets the raw body
// its signature verification needs)
router.post('/api/payments/create-intent', auth_1.requireAuth, paymentLimiter, paymentsCtrl.createPaymentIntent);
router.post('/api/payments/payhere/checkout', auth_1.requireAuth, paymentLimiter, payhereCtrl.createPayHereCheckout);
// Note: POST /api/payments/payhere/notify (the IPN webhook) is mounted
// directly in index.ts, ahead of express.json(), since it needs its own
// urlencoded body parser instead of JSON - see the comment there.
router.get('/api/settings/payment-gateway', appSettingsCtrl.getPaymentGateway);
router.put('/api/admin/settings/payment-gateway', auth_1.requireAdmin, appSettingsCtrl.updatePaymentGateway);
// Profile (authenticated users only)
router.get('/api/profile', auth_1.requireAuth, profileCtrl.getProfile);
router.put('/api/profile', auth_1.requireAuth, profileCtrl.updateProfile);
router.put('/api/profile/shipping', auth_1.requireAuth, profileCtrl.updateShippingAddress);
router.put('/api/profile/billing', auth_1.requireAuth, profileCtrl.updateBillingAddress);
router.put('/api/profile/notifications', auth_1.requireAuth, profileCtrl.updateNotifications);
router.post('/api/profile/password', auth_1.requireAuth, profileCtrl.changePassword);
// Orders (authenticated users)
router.post('/api/orders', auth_1.requireAuth, ordersCtrl.createOrder);
router.get('/api/orders', auth_1.requireAuth, ordersCtrl.getUserOrders);
router.get('/api/orders/:id', auth_1.requireAuth, ordersCtrl.getOrder);
router.post('/api/orders/:id/reorder', auth_1.requireAuth, ordersCtrl.reorder);
router.post('/api/orders/:id/cancel', auth_1.requireAuth, ordersCtrl.cancelOrder);
// Reviews (public reads, authenticated writes)
router.get('/api/reviews/top', reviewsCtrl.getTopReviews);
router.get('/api/reviews/product/:productId', reviewsCtrl.getProductReviews);
router.get('/api/reviews/product/:productId/stats', reviewsCtrl.getProductReviewStats);
router.post('/api/reviews', auth_1.requireAuth, reviewsCtrl.createReview);
router.put('/api/reviews/:reviewId', auth_1.requireAuth, reviewsCtrl.updateReview);
router.delete('/api/reviews/:reviewId', auth_1.requireAuth, reviewsCtrl.deleteReview);
router.get('/api/reviews/check/:productId', reviewsCtrl.checkUserReview);
// Orders (admin)
router.get('/api/admin/orders', auth_1.requireAdmin, ordersCtrl.getAllOrders);
router.put('/api/admin/orders/:id/status', auth_1.requireAdmin, ordersCtrl.updateOrderStatus);
router.post('/api/admin/orders/:id/resend-notification', auth_1.requireAdmin, ordersCtrl.resendOrderNotification);
router.delete('/api/admin/orders/:id', auth_1.requireAdmin, ordersCtrl.deleteOrder);
// Reviews (admin)
router.get('/api/admin/reviews', auth_1.requireAdmin, reviewsCtrl.getAllReviews);
router.delete('/api/admin/reviews/:reviewId', auth_1.requireAdmin, reviewsCtrl.adminDeleteReview);
router.get('/api/admin/reviews/stats', auth_1.requireAdmin, reviewsCtrl.getReviewStats);
// Programs (public reads, authenticated users can enroll)
router.get('/api/programs', programsCtrl.getPrograms);
router.get('/api/programs/:id', programsCtrl.getProgram);
router.post('/api/programs/enroll', auth_1.requireAuth, programsCtrl.enrollProgram);
router.get('/api/programs/enrolled', auth_1.requireAuth, programsCtrl.getEnrolledPrograms);
router.put('/api/programs/progress', auth_1.requireAuth, programsCtrl.updateProgress);
router.post('/api/programs/cancel', auth_1.requireAuth, programsCtrl.cancelEnrollment);
// Chat (proxies to Python AI service)
router.post('/api/chat', chatCtrl.handleChat);
// WL-System Integration (inbound webhooks from WL-System - authenticated via shared SYNC_API_KEY)
router.post('/api/wl-system/sync/competition', auth_1.requireSyncKey, wlSystemCtrl.syncCompetitionFromWLSystem);
router.patch('/api/wl-system/sync/competition/:wlCompetitionId/status', auth_1.requireSyncKey, wlSystemCtrl.updateCompetitionStatus);
router.post('/api/wl-system/sync/results/live', auth_1.requireSyncKey, wlSystemCtrl.receiveLiveResults);
router.post('/api/wl-system/sync/results/final', auth_1.requireSyncKey, wlSystemCtrl.receiveFinalResults);
router.post('/api/wl-system/sync/live-state', auth_1.requireSyncKey, wlSystemCtrl.updateLiveCompetitionState);
router.post('/api/wl-system/sync/athlete-status', auth_1.requireSyncKey, wlSystemCtrl.receiveAthleteStatusUpdate);
router.post('/api/wl-system/sync/sessions', auth_1.requireSyncKey, wlSystemCtrl.syncCompetitionSessions);
// WL-System Integration (outgoing sync from website - admin only)
router.post('/api/wl-system/sync/registrations', auth_1.requireAdmin, wlSystemCtrl.syncRegistrationsToWLSystem);
// WL-System Query Endpoints (public/authenticated)
router.get('/api/wl-system/sync/status/:eventId', auth_1.requireAuth, wlSystemCtrl.getSyncStatus);
router.get('/api/wl-system/scoreboard/:eventId', wlSystemCtrl.getLiveScoreboard);
router.get('/api/wl-system/live/events', wlSystemCtrl.getLiveEventsFeed);
// Gallery Images (public reads, admin-only writes)
router.get('/api/gallery', galleryCtrl.listGalleryImages);
router.get('/api/gallery/:id', galleryCtrl.getGalleryImage);
router.post('/api/gallery', auth_1.requireAdmin, galleryCtrl.createGalleryImage);
router.put('/api/gallery/:id', auth_1.requireAdmin, galleryCtrl.updateGalleryImage);
router.delete('/api/gallery/:id', auth_1.requireAdmin, galleryCtrl.deleteGalleryImage);
router.post('/api/gallery/reorder', auth_1.requireAdmin, galleryCtrl.reorderGalleryImages);
// Media section galleries (nav tabs -> external link + multiple captions)
router.get('/api/media-galleries', mediaGalleriesCtrl.listPublicGalleries);
router.get('/api/admin/media-galleries', auth_1.requireAdmin, mediaGalleriesCtrl.listAdminGalleries);
router.post('/api/admin/media-galleries', auth_1.requireAdmin, mediaGalleriesCtrl.createGallery);
router.put('/api/admin/media-galleries/:id', auth_1.requireAdmin, mediaGalleriesCtrl.updateGallery);
router.delete('/api/admin/media-galleries/:id', auth_1.requireAdmin, mediaGalleriesCtrl.deleteGallery);
router.post('/api/admin/media-galleries/reorder', auth_1.requireAdmin, mediaGalleriesCtrl.reorderGalleries);
// Media page card cover photos (singleton settings row)
router.get('/api/media-page-settings', mediaPageSettingsCtrl.getMediaPageSettings);
router.put('/api/admin/media-page-settings', auth_1.requireAdmin, mediaPageSettingsCtrl.updateMediaPageSettings);
// Hero Carousel (public read of active slides, admin-only writes)
router.get('/api/hero-carousel', heroCarouselCtrl.listHeroSlides);
router.post('/api/hero-carousel', auth_1.requireAdmin, heroCarouselCtrl.heroUploadMiddleware, heroCarouselCtrl.createHeroSlide);
router.patch('/api/hero-carousel/:id', auth_1.requireAdmin, heroCarouselCtrl.updateHeroSlide);
router.delete('/api/hero-carousel/:id', auth_1.requireAdmin, heroCarouselCtrl.deleteHeroSlide);
router.post('/api/hero-carousel/reorder', auth_1.requireAdmin, heroCarouselCtrl.reorderHeroSlides);
router.patch('/api/hero-carousel/:id/active', auth_1.requireAdmin, heroCarouselCtrl.toggleHeroSlide);
// Facebook webhook verification (the POST handler is mounted directly in
// index.ts ahead of express.json(), since it needs the raw request body).
router.get('/api/facebook/webhook', facebookCtrl.verifyWebhook);
// Facebook Integration admin (connection status, manual sync, article queue)
router.get('/api/admin/facebook/status', auth_1.requireAdmin, facebookCtrl.getStatus);
router.post('/api/admin/facebook/sync-now', auth_1.requireAdmin, facebookCtrl.triggerSync);
router.get('/api/admin/facebook/articles', auth_1.requireAdmin, facebookCtrl.listAdminArticles);
router.patch('/api/admin/facebook/articles/:id', auth_1.requireAdmin, facebookCtrl.updateAdminArticle);
router.delete('/api/admin/facebook/articles/:id', auth_1.requireAdmin, facebookCtrl.deleteAdminArticle);
// Articles (public reads of published Facebook-sourced stories)
router.get('/api/articles', facebookCtrl.listPublicArticles);
router.get('/api/articles/:slug', facebookCtrl.getPublicArticleBySlug);
router.get('/api/articles/:slug/related', facebookCtrl.getRelatedArticles);
exports.default = router;

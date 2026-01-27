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
const uploadsCtrl = __importStar(require("./controllers/uploads"));
const paymentsCtrl = __importStar(require("./controllers/payments"));
const storiesCtrl = __importStar(require("./controllers/stories"));
const athletesCtrl = __importStar(require("./controllers/athletes"));
const eventsCtrl = __importStar(require("./controllers/events"));
const coachesCtrl = __importStar(require("./controllers/coaches"));
const statsCtrl = __importStar(require("./controllers/stats"));
const profileCtrl = __importStar(require("./controllers/profile"));
const ordersCtrl = __importStar(require("./controllers/orders"));
const programsCtrl = __importStar(require("./controllers/programs"));
const chatCtrl = __importStar(require("./controllers/chat"));
const auth_1 = require("./middleware/auth");
const router = (0, express_1.Router)();
// Auth
router.post('/api/auth/signup', authCtrl.signup);
router.post('/api/auth/login', authCtrl.login);
// Products (public reads, admin-only writes)
router.get('/api/products', productsCtrl.listProducts);
router.get('/api/products/:id', productsCtrl.getProduct);
router.post('/api/products', auth_1.requireAdmin, productsCtrl.createProduct);
router.put('/api/products/:id', auth_1.requireAdmin, productsCtrl.updateProduct);
router.delete('/api/products/:id', auth_1.requireAdmin, productsCtrl.deleteProduct);
// Stories (public reads, admin-only writes)
router.get('/api/stories', storiesCtrl.listStories);
router.get('/api/stories/:slug', storiesCtrl.getStory);
router.post('/api/stories', auth_1.requireAdmin, storiesCtrl.createStory);
router.put('/api/stories/:id', auth_1.requireAdmin, storiesCtrl.updateStory);
router.delete('/api/stories/:id', auth_1.requireAdmin, storiesCtrl.deleteStory);
// Athletes (public reads, admin-only writes)
router.get('/api/athletes', athletesCtrl.listAthletes);
router.get('/api/athletes/:slug', athletesCtrl.getAthlete);
router.post('/api/athletes', auth_1.requireAdmin, athletesCtrl.createAthlete);
router.put('/api/athletes/:id', auth_1.requireAdmin, athletesCtrl.updateAthlete);
router.delete('/api/athletes/:id', auth_1.requireAdmin, athletesCtrl.deleteAthlete);
// Events (public reads, admin writes, authenticated users can register)
router.get('/api/events', eventsCtrl.listEvents);
router.get('/api/events/:slug', eventsCtrl.getEvent);
router.post('/api/events', auth_1.requireAdmin, eventsCtrl.createEvent);
router.put('/api/events/:id', auth_1.requireAdmin, eventsCtrl.updateEvent);
router.delete('/api/events/:id', auth_1.requireAdmin, eventsCtrl.deleteEvent);
router.post('/api/events/:id/register', auth_1.requireAuth, eventsCtrl.registerForEvent);
// Coaches (public reads, admin-only writes)
router.get('/api/coaches', coachesCtrl.listCoaches);
router.get('/api/coaches/:id', coachesCtrl.getCoach);
router.post('/api/coaches', auth_1.requireAdmin, coachesCtrl.createCoach);
router.put('/api/coaches/:id', auth_1.requireAdmin, coachesCtrl.updateCoach);
router.delete('/api/coaches/:id', auth_1.requireAdmin, coachesCtrl.deleteCoach);
// Health
router.get('/api/health', (_req, res) => res.json({ ok: true, now: Date.now() }));
// Stats (public endpoint)
router.get('/api/stats', statsCtrl.getStats);
// Uploads (admin-only)
router.post('/api/uploads', auth_1.requireAdmin, uploadsCtrl.uploadHandler);
// Payments (authenticated users can create, webhook is public)
router.post('/api/payments/create', auth_1.requireAuth, paymentsCtrl.createPayment);
router.post('/api/payments/webhook', paymentsCtrl.paymentWebhook);
// Profile (authenticated users only)
router.get('/api/profile', auth_1.requireAuth, profileCtrl.getProfile);
router.put('/api/profile', auth_1.requireAuth, profileCtrl.updateProfile);
router.put('/api/profile/shipping', auth_1.requireAuth, profileCtrl.updateShippingAddress);
router.put('/api/profile/billing', auth_1.requireAuth, profileCtrl.updateBillingAddress);
router.put('/api/profile/notifications', auth_1.requireAuth, profileCtrl.updateNotifications);
router.post('/api/profile/password', auth_1.requireAuth, profileCtrl.changePassword);
router.post('/api/profile/wishlist', auth_1.requireAuth, profileCtrl.toggleWishlist);
router.get('/api/profile/wishlist', auth_1.requireAuth, profileCtrl.getWishlist);
// Orders (authenticated users)
router.post('/api/orders', auth_1.requireAuth, ordersCtrl.createOrder);
router.get('/api/orders', auth_1.requireAuth, ordersCtrl.getUserOrders);
router.get('/api/orders/:id', auth_1.requireAuth, ordersCtrl.getOrder);
router.post('/api/orders/:id/reorder', auth_1.requireAuth, ordersCtrl.reorder);
router.post('/api/orders/:id/cancel', auth_1.requireAuth, ordersCtrl.cancelOrder);
// Orders (admin)
router.get('/api/admin/orders', auth_1.requireAdmin, ordersCtrl.getAllOrders);
router.put('/api/admin/orders/:id/status', auth_1.requireAdmin, ordersCtrl.updateOrderStatus);
// Programs (public reads, authenticated users can enroll)
router.get('/api/programs', programsCtrl.getPrograms);
router.get('/api/programs/:id', programsCtrl.getProgram);
router.post('/api/programs/enroll', auth_1.requireAuth, programsCtrl.enrollProgram);
router.get('/api/programs/enrolled', auth_1.requireAuth, programsCtrl.getEnrolledPrograms);
router.put('/api/programs/progress', auth_1.requireAuth, programsCtrl.updateProgress);
router.post('/api/programs/cancel', auth_1.requireAuth, programsCtrl.cancelEnrollment);
// Chat (proxies to Python AI service)
router.post('/api/chat', chatCtrl.handleChat);
exports.default = router;

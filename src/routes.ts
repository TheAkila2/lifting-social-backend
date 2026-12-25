import { Router } from 'express'
import * as authCtrl from './controllers/auth'
import * as productsCtrl from './controllers/products'
import * as bundlesCtrl from './controllers/bundles'
import * as bundleProductsCtrl from './controllers/bundleProducts'
import * as uploadsCtrl from './controllers/uploads'
import * as paymentsCtrl from './controllers/payments'
import * as payhereCtrl from './controllers/payhere'
import * as appSettingsCtrl from './controllers/appSettings'
import * as eventsCtrl from './controllers/events'
import * as coachesCtrl from './controllers/coaches'
import * as statsCtrl from './controllers/stats'
import * as profileCtrl from './controllers/profile'
import * as ordersCtrl from './controllers/orders'
import * as programsCtrl from './controllers/programs'
import * as chatCtrl from './controllers/chat'
import * as eventRegCtrl from './controllers/eventRegistrations'
import * as wlSystemCtrl from './controllers/wlSystemSync'
import * as reviewsCtrl from './controllers/reviews'
import * as galleryCtrl from './controllers/gallery'
import * as mediaGalleriesCtrl from './controllers/mediaGalleries'
import * as mediaPageSettingsCtrl from './controllers/mediaPageSettings'
import * as heroCarouselCtrl from './controllers/heroCarousel'
import * as facebookCtrl from './controllers/facebook'
import * as liftsyncCtrl from './controllers/liftsync'
import { requireAuth, requireAdmin, requireSyncKey } from './middleware/auth'
import { rateLimit } from './middleware/rateLimit'

const router = Router()

// Throttle auth + payment endpoints to limit brute-force / abuse.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many attempts, please try again later.' })
const paymentLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, key: (req) => (req as any).user?.id || req.ip || 'unknown' })
// Keyed by IP (not an authenticated user yet) - prevents brute-forcing
// activation codes by guessing.
const liftsyncActivateLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many attempts, please try again later.' })

// Auth
router.post('/api/auth/signup', authLimiter, authCtrl.signup)
router.post('/api/auth/login', authLimiter, authCtrl.login)
router.post('/api/auth/google/callback', authLimiter, authCtrl.googleCallback)

// LiftSync desktop app licensing (Google sign-in + activation code)
router.post('/api/liftsync/auth/google', authLimiter, liftsyncCtrl.googleAuth)
router.post('/api/liftsync/activate', liftsyncActivateLimiter, liftsyncCtrl.activate)
router.post('/api/liftsync/renew', liftsyncActivateLimiter, liftsyncCtrl.renew)
router.post('/api/liftsync/verify', liftsyncCtrl.verifyLicense)
router.get('/api/liftsync/latest-release', liftsyncCtrl.getLatestRelease)
router.post('/api/liftsync/self-serve/generate-code', requireAuth, liftsyncActivateLimiter, liftsyncCtrl.generateSelfServeCode)
router.get('/api/admin/liftsync/codes', requireAdmin, liftsyncCtrl.adminListCodes)
router.post('/api/admin/liftsync/codes', requireAdmin, liftsyncCtrl.adminCreateCodes)
router.patch('/api/admin/liftsync/codes/:id', requireAdmin, liftsyncCtrl.adminUpdateCode)
router.get('/api/admin/liftsync/users', requireAdmin, liftsyncCtrl.adminListUsers)

// Products (public reads, admin-only writes)
router.get('/api/products', productsCtrl.listProducts)
router.get('/api/products/search', productsCtrl.searchProducts)
router.get('/api/products/:id', productsCtrl.getProduct)
router.get('/api/products/:productId/related', productsCtrl.getRelatedProducts)
router.post('/api/products', requireAdmin, productsCtrl.createProduct)
router.put('/api/products/:id', requireAdmin, productsCtrl.updateProduct)
router.delete('/api/products/:id', requireAdmin, productsCtrl.deleteProduct)
router.post('/api/admin/fix-products-stock', requireAdmin, productsCtrl.fixProductsStock)

// Bundles (public reads, admin-only writes)
router.get('/api/bundles', bundlesCtrl.listBundles)
router.get('/api/bundles/:id', bundlesCtrl.getBundle)
router.post('/api/bundles', requireAdmin, bundlesCtrl.createBundle)
router.put('/api/bundles/:id', requireAdmin, bundlesCtrl.updateBundle)
router.delete('/api/bundles/:id', requireAdmin, bundlesCtrl.deleteBundle)

// Bundle Products (independent section - separate products just for bundles)
router.get('/api/bundle-products', bundleProductsCtrl.listBundleProducts)
router.get('/api/bundle-products/search', bundleProductsCtrl.searchBundleProducts)
router.get('/api/bundle-products/:id', bundleProductsCtrl.getBundleProduct)
router.post('/api/bundle-products', requireAdmin, bundleProductsCtrl.createBundleProduct)
router.put('/api/bundle-products/:id', requireAdmin, bundleProductsCtrl.updateBundleProduct)
router.delete('/api/bundle-products/:id', requireAdmin, bundleProductsCtrl.deleteBundleProduct)

// Events (public reads, admin writes, authenticated users can register)
router.get('/api/events', eventsCtrl.listEvents)
router.get('/api/events/:slug', eventsCtrl.getEvent)
router.post('/api/events', requireAdmin, eventsCtrl.createEvent)
router.put('/api/events/:id', requireAdmin, eventsCtrl.updateEvent)
router.delete('/api/events/:id', requireAdmin, eventsCtrl.deleteEvent)
router.get('/api/events/:eventId/preliminary-entries', eventRegCtrl.getPreliminaryEntries)
router.get('/api/events/:eventId/final-entries', eventRegCtrl.getFinalEntries)

// Event Registrations (authenticated users)
router.get('/api/registrations', requireAuth, eventRegCtrl.getMyRegistrations)
router.get('/api/registrations/:id', requireAuth, eventRegCtrl.getRegistration)
router.post('/api/registrations', requireAuth, eventRegCtrl.registerForEvent)
router.put('/api/registrations/:id', requireAuth, eventRegCtrl.updateRegistration)
router.delete('/api/registrations/:id', requireAuth, eventRegCtrl.deleteRegistration)
router.get('/api/registrations/check/:eventId', requireAuth, eventRegCtrl.checkEventRegistration)
router.post('/api/registrations/:id/preliminary', requireAuth, eventRegCtrl.submitPreliminaryEntry)
router.get('/api/registrations/:id/preliminary-athletes', requireAuth, eventRegCtrl.getPreliminaryAthletes)
router.post('/api/registrations/:id/final', requireAuth, eventRegCtrl.submitFinalEntry)
router.post('/api/registrations/:id/pay', requireAuth, eventRegCtrl.payEntryFee)

// Team Management (authenticated team managers)
router.get('/api/registrations/:id/members', requireAuth, eventRegCtrl.getTeamMembers)
router.post('/api/registrations/:id/members', requireAuth, eventRegCtrl.addTeamMember)
router.delete('/api/registrations/:id/members/:memberId', requireAuth, eventRegCtrl.removeTeamMember)

// Event Registrations (admin)
router.get('/api/admin/events/:eventId/registrations', requireAdmin, eventRegCtrl.getEventRegistrations)
router.get('/api/admin/events/:eventId/registrations/stats', requireAdmin, eventRegCtrl.getEventRegistrationStats)
router.put('/api/admin/registrations/:id/status', requireAdmin, eventRegCtrl.updateRegistrationStatus)
router.post('/api/admin/registrations/approve-preliminary', requireAdmin, eventRegCtrl.bulkApprovePreliminary)
router.post('/api/admin/registrations/approve-final', requireAdmin, eventRegCtrl.bulkApproveFinal)
router.post('/api/admin/events/:eventId/assign-lots', requireAdmin, eventRegCtrl.assignLotNumbers)

// Coaches (public reads, admin-only writes)
router.get('/api/coaches', coachesCtrl.listCoaches)
router.get('/api/coaches/:id', coachesCtrl.getCoach)
router.post('/api/coaches', requireAdmin, coachesCtrl.createCoach)
router.put('/api/coaches/:id', requireAdmin, coachesCtrl.updateCoach)
router.delete('/api/coaches/:id', requireAdmin, coachesCtrl.deleteCoach)

// Health
router.get('/api/health', (_req, res) => res.json({ ok: true, now: Date.now() }))

// Test email endpoint (for debugging)
router.post('/api/test-email', async (req, res) => {
  try {
    const { sendEmail } = await import('./services/email')
    const { sendRegistrationConfirmation, sendRegistrationApproval } = await import('./services/competitionEmails')
    
    console.log('🧪 Testing email functions...')
    
    // Test 1: Basic email
    const result1 = await sendEmail({
      to: process.env.EMAIL_USER || 'test@example.com',
      subject: 'Test Email from Backend',
      html: '<h1>Backend Email Test</h1><p>If you see this, the email system is working!</p>'
    })
    console.log('✅ Basic email result:', result1)
    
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
    })
    console.log('✅ Registration confirmation result:', result2)
    
    // Test 3: Registration approval
    const result3 = await sendRegistrationApproval({
      userEmail: process.env.EMAIL_USER || 'test@example.com',
      athleteName: 'Test Athlete',
      competitionName: 'Test Competition 2026',
      competitionDate: 'Saturday, February 15, 2026',
      preliminaryEntryOpen: true,
      preliminaryStartDate: 'February 8, 2026'
    })
    console.log('✅ Registration approval result:', result3)
    
    res.json({ success: true, results: { basic: result1, confirmation: result2, approval: result3 } })
  } catch (error: any) {
    console.error('❌ Test email error:', error)
    res.status(500).json({ success: false, error: error.message, stack: error.stack })
  }
})

// Stats (public endpoint)
router.get('/api/stats', statsCtrl.getStats)
router.get('/api/admin/stats/shop', requireAdmin, statsCtrl.getShopStats)

// Uploads (authenticated users can upload images)
router.post('/api/uploads', requireAuth, uploadsCtrl.uploadMiddleware, uploadsCtrl.uploadHandler)

// Payments (authenticated users can create; the webhook is mounted directly
// on the app in index.ts, ahead of express.json(), so it gets the raw body
// its signature verification needs)
router.post('/api/payments/create-intent', requireAuth, paymentLimiter, paymentsCtrl.createPaymentIntent)
router.post('/api/payments/payhere/checkout', requireAuth, paymentLimiter, payhereCtrl.createPayHereCheckout)
// Note: POST /api/payments/payhere/notify (the IPN webhook) is mounted
// directly in index.ts, ahead of express.json(), since it needs its own
// urlencoded body parser instead of JSON - see the comment there.

router.get('/api/settings/payment-gateway', appSettingsCtrl.getPaymentGateway)
router.put('/api/admin/settings/payment-gateway', requireAdmin, appSettingsCtrl.updatePaymentGateway)

// Profile (authenticated users only)
router.get('/api/profile', requireAuth, profileCtrl.getProfile)
router.put('/api/profile', requireAuth, profileCtrl.updateProfile)
router.put('/api/profile/shipping', requireAuth, profileCtrl.updateShippingAddress)
router.put('/api/profile/billing', requireAuth, profileCtrl.updateBillingAddress)
router.put('/api/profile/notifications', requireAuth, profileCtrl.updateNotifications)
router.post('/api/profile/password', requireAuth, profileCtrl.changePassword)

// Orders (authenticated users)
router.post('/api/orders', requireAuth, ordersCtrl.createOrder)
router.get('/api/orders', requireAuth, ordersCtrl.getUserOrders)
router.get('/api/orders/:id', requireAuth, ordersCtrl.getOrder)
router.post('/api/orders/:id/reorder', requireAuth, ordersCtrl.reorder)
router.post('/api/orders/:id/cancel', requireAuth, ordersCtrl.cancelOrder)

// Reviews (public reads, authenticated writes)
router.get('/api/reviews/top', reviewsCtrl.getTopReviews)
router.get('/api/reviews/product/:productId', reviewsCtrl.getProductReviews)
router.get('/api/reviews/product/:productId/stats', reviewsCtrl.getProductReviewStats)
router.post('/api/reviews', requireAuth, reviewsCtrl.createReview)
router.put('/api/reviews/:reviewId', requireAuth, reviewsCtrl.updateReview)
router.delete('/api/reviews/:reviewId', requireAuth, reviewsCtrl.deleteReview)
router.get('/api/reviews/check/:productId', reviewsCtrl.checkUserReview)

// Orders (admin)
router.get('/api/admin/orders', requireAdmin, ordersCtrl.getAllOrders)
router.put('/api/admin/orders/:id/status', requireAdmin, ordersCtrl.updateOrderStatus)
router.post('/api/admin/orders/:id/resend-notification', requireAdmin, ordersCtrl.resendOrderNotification)
router.delete('/api/admin/orders/:id', requireAdmin, ordersCtrl.deleteOrder)

// Reviews (admin)
router.get('/api/admin/reviews', requireAdmin, reviewsCtrl.getAllReviews)
router.delete('/api/admin/reviews/:reviewId', requireAdmin, reviewsCtrl.adminDeleteReview)
router.get('/api/admin/reviews/stats', requireAdmin, reviewsCtrl.getReviewStats)

// Programs (public reads, authenticated users can enroll)
router.get('/api/programs', programsCtrl.getPrograms)
router.get('/api/programs/:id', programsCtrl.getProgram)
router.post('/api/programs/enroll', requireAuth, programsCtrl.enrollProgram)
router.get('/api/programs/enrolled', requireAuth, programsCtrl.getEnrolledPrograms)
router.put('/api/programs/progress', requireAuth, programsCtrl.updateProgress)
router.post('/api/programs/cancel', requireAuth, programsCtrl.cancelEnrollment)

// Chat (proxies to Python AI service)
router.post('/api/chat', chatCtrl.handleChat)

// WL-System Integration (inbound webhooks from WL-System - authenticated via shared SYNC_API_KEY)
router.post('/api/wl-system/sync/competition', requireSyncKey, wlSystemCtrl.syncCompetitionFromWLSystem)
router.patch('/api/wl-system/sync/competition/:wlCompetitionId/status', requireSyncKey, wlSystemCtrl.updateCompetitionStatus)
router.post('/api/wl-system/sync/results/live', requireSyncKey, wlSystemCtrl.receiveLiveResults)
router.post('/api/wl-system/sync/results/final', requireSyncKey, wlSystemCtrl.receiveFinalResults)
router.post('/api/wl-system/sync/live-state', requireSyncKey, wlSystemCtrl.updateLiveCompetitionState)
router.post('/api/wl-system/sync/athlete-status', requireSyncKey, wlSystemCtrl.receiveAthleteStatusUpdate)
router.post('/api/wl-system/sync/sessions', requireSyncKey, wlSystemCtrl.syncCompetitionSessions)

// WL-System Integration (outgoing sync from website - admin only)
router.post('/api/wl-system/sync/registrations', requireAdmin, wlSystemCtrl.syncRegistrationsToWLSystem)

// WL-System Query Endpoints (public/authenticated)
router.get('/api/wl-system/sync/status/:eventId', requireAuth, wlSystemCtrl.getSyncStatus)
router.get('/api/wl-system/scoreboard/:eventId', wlSystemCtrl.getLiveScoreboard)
router.get('/api/wl-system/live/events', wlSystemCtrl.getLiveEventsFeed)

// Gallery Images (public reads, admin-only writes)
router.get('/api/gallery', galleryCtrl.listGalleryImages)
router.get('/api/gallery/:id', galleryCtrl.getGalleryImage)
router.post('/api/gallery', requireAdmin, galleryCtrl.createGalleryImage)
router.put('/api/gallery/:id', requireAdmin, galleryCtrl.updateGalleryImage)
router.delete('/api/gallery/:id', requireAdmin, galleryCtrl.deleteGalleryImage)
router.post('/api/gallery/reorder', requireAdmin, galleryCtrl.reorderGalleryImages)

// Media section galleries (nav tabs -> external link + multiple captions)
router.get('/api/media-galleries', mediaGalleriesCtrl.listPublicGalleries)
router.get('/api/admin/media-galleries', requireAdmin, mediaGalleriesCtrl.listAdminGalleries)
router.post('/api/admin/media-galleries', requireAdmin, mediaGalleriesCtrl.createGallery)
router.put('/api/admin/media-galleries/:id', requireAdmin, mediaGalleriesCtrl.updateGallery)
router.delete('/api/admin/media-galleries/:id', requireAdmin, mediaGalleriesCtrl.deleteGallery)
router.post('/api/admin/media-galleries/reorder', requireAdmin, mediaGalleriesCtrl.reorderGalleries)

// Media page card cover photos (singleton settings row)
router.get('/api/media-page-settings', mediaPageSettingsCtrl.getMediaPageSettings)
router.put('/api/admin/media-page-settings', requireAdmin, mediaPageSettingsCtrl.updateMediaPageSettings)

// Hero Carousel (public read of active slides, admin-only writes)
router.get('/api/hero-carousel', heroCarouselCtrl.listHeroSlides)
router.post('/api/hero-carousel', requireAdmin, heroCarouselCtrl.heroUploadMiddleware, heroCarouselCtrl.createHeroSlide)
router.patch('/api/hero-carousel/:id', requireAdmin, heroCarouselCtrl.updateHeroSlide)
router.delete('/api/hero-carousel/:id', requireAdmin, heroCarouselCtrl.deleteHeroSlide)
router.post('/api/hero-carousel/reorder', requireAdmin, heroCarouselCtrl.reorderHeroSlides)
router.patch('/api/hero-carousel/:id/active', requireAdmin, heroCarouselCtrl.toggleHeroSlide)

// Facebook webhook verification (the POST handler is mounted directly in
// index.ts ahead of express.json(), since it needs the raw request body).
router.get('/api/facebook/webhook', facebookCtrl.verifyWebhook)

// Facebook Integration admin (connection status, manual sync, article queue)
router.get('/api/admin/facebook/status', requireAdmin, facebookCtrl.getStatus)
router.post('/api/admin/facebook/sync-now', requireAdmin, facebookCtrl.triggerSync)
router.get('/api/admin/facebook/articles', requireAdmin, facebookCtrl.listAdminArticles)
router.patch('/api/admin/facebook/articles/:id', requireAdmin, facebookCtrl.updateAdminArticle)
router.delete('/api/admin/facebook/articles/:id', requireAdmin, facebookCtrl.deleteAdminArticle)

// Articles (public reads of published Facebook-sourced stories)
router.get('/api/articles', facebookCtrl.listPublicArticles)
router.get('/api/articles/:slug', facebookCtrl.getPublicArticleBySlug)
router.get('/api/articles/:slug/related', facebookCtrl.getRelatedArticles)

export default router

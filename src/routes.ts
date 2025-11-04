import { Router } from 'express'
import * as authCtrl from './controllers/auth'
import * as productsCtrl from './controllers/products'
import * as uploadsCtrl from './controllers/uploads'
import * as paymentsCtrl from './controllers/payments'
import * as storiesCtrl from './controllers/stories'
import * as athletesCtrl from './controllers/athletes'
import { requireAuth, requireAdmin } from './middleware/auth'

const router = Router()

// Auth
router.post('/api/auth/signup', authCtrl.signup)
router.post('/api/auth/login', authCtrl.login)

// Products (public reads, admin-only writes)
router.get('/api/products', productsCtrl.listProducts)
router.get('/api/products/:id', productsCtrl.getProduct)
router.post('/api/products', requireAdmin, productsCtrl.createProduct)
router.put('/api/products/:id', requireAdmin, productsCtrl.updateProduct)
router.delete('/api/products/:id', requireAdmin, productsCtrl.deleteProduct)

// Stories (public reads, admin-only writes)
router.get('/api/stories', storiesCtrl.listStories)
router.get('/api/stories/:slug', storiesCtrl.getStory)
router.post('/api/stories', requireAdmin, storiesCtrl.createStory)
router.put('/api/stories/:id', requireAdmin, storiesCtrl.updateStory)
router.delete('/api/stories/:id', requireAdmin, storiesCtrl.deleteStory)

// Athletes (public reads, admin-only writes)
router.get('/api/athletes', athletesCtrl.listAthletes)
router.get('/api/athletes/:slug', athletesCtrl.getAthlete)
router.post('/api/athletes', requireAdmin, athletesCtrl.createAthlete)
router.put('/api/athletes/:id', requireAdmin, athletesCtrl.updateAthlete)
router.delete('/api/athletes/:id', requireAdmin, athletesCtrl.deleteAthlete)

// Health
router.get('/api/health', (_req, res) => res.json({ ok: true, now: Date.now() }))

// Uploads (admin-only)
router.post('/api/uploads', requireAdmin, uploadsCtrl.uploadHandler)

// Payments (authenticated users can create, webhook is public)
router.post('/api/payments/create', requireAuth, paymentsCtrl.createPayment)
router.post('/api/payments/webhook', paymentsCtrl.paymentWebhook)

export default router

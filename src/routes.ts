import { Router } from 'express'
import * as authCtrl from './controllers/auth'
import * as productsCtrl from './controllers/products'
import * as uploadsCtrl from './controllers/uploads'
import * as paymentsCtrl from './controllers/payments'
import * as storiesCtrl from './controllers/stories'
import * as athletesCtrl from './controllers/athletes'
import { requireAuth } from './middleware/auth'

const router = Router()

// Auth
router.post('/api/auth/signup', authCtrl.signup)
router.post('/api/auth/login', authCtrl.login)

// Products (public reads, protected writes)
router.get('/api/products', productsCtrl.listProducts)
router.get('/api/products/:id', productsCtrl.getProduct)
router.post('/api/products', requireAuth, productsCtrl.createProduct)
router.put('/api/products/:id', requireAuth, productsCtrl.updateProduct)
router.delete('/api/products/:id', requireAuth, productsCtrl.deleteProduct)

// Stories (public reads, protected writes)
router.get('/api/stories', storiesCtrl.listStories)
router.get('/api/stories/:slug', storiesCtrl.getStory)
router.post('/api/stories', requireAuth, storiesCtrl.createStory)
router.put('/api/stories/:id', requireAuth, storiesCtrl.updateStory)
router.delete('/api/stories/:id', requireAuth, storiesCtrl.deleteStory)

// Athletes (public reads, protected writes)
router.get('/api/athletes', athletesCtrl.listAthletes)
router.get('/api/athletes/:slug', athletesCtrl.getAthlete)
router.post('/api/athletes', requireAuth, athletesCtrl.createAthlete)
router.put('/api/athletes/:id', requireAuth, athletesCtrl.updateAthlete)
router.delete('/api/athletes/:id', requireAuth, athletesCtrl.deleteAthlete)

// Health
router.get('/api/health', (_req, res) => res.json({ ok: true, now: Date.now() }))

// Uploads (protected)
router.post('/api/uploads', requireAuth, uploadsCtrl.uploadHandler)

// Payments
router.post('/api/payments/create', paymentsCtrl.createPayment)
router.post('/api/payments/webhook', paymentsCtrl.paymentWebhook)

export default router

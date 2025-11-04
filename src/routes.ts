import { Router } from 'express'
import * as authCtrl from './controllers/auth'
import * as productsCtrl from './controllers/products'
import * as uploadsCtrl from './controllers/uploads'
import * as paymentsCtrl from './controllers/payments'
import * as storiesCtrl from './controllers/stories'
import * as athletesCtrl from './controllers/athletes'

const router = Router()

// Auth
router.post('/api/auth/signup', authCtrl.signup)
router.post('/api/auth/login', authCtrl.login)

// Products
router.get('/api/products', productsCtrl.listProducts)
router.get('/api/products/:id', productsCtrl.getProduct)

// Health
router.get('/api/health', (_req, res) => res.json({ ok: true, now: Date.now() }))

// Uploads
router.post('/api/uploads', uploadsCtrl.uploadHandler)

// Payments
router.post('/api/payments/create', paymentsCtrl.createPayment)
router.post('/api/payments/webhook', paymentsCtrl.paymentWebhook)

// Stories
router.get('/api/stories', storiesCtrl.listStories)
router.get('/api/stories/:slug', storiesCtrl.getStory)

// Athletes
router.get('/api/athletes', athletesCtrl.listAthletes)
router.get('/api/athletes/:slug', athletesCtrl.getAthlete)

export default router

import { Request, Response } from 'express'
import axios from 'axios'

const PYTHON_AI_SERVICE_URL = process.env.PYTHON_AI_SERVICE_URL || 'http://localhost:5001'

export async function handleChat(req: Request, res: Response) {
  try {
    console.log('📨 Forwarding chat request to Python AI service...')
    
    const { message, conversationHistory = [] } = req.body

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' })
    }

    // Forward request to Python AI service
    const response = await axios.post(`${PYTHON_AI_SERVICE_URL}/chat`, {
      message,
      conversationHistory
    }, {
      timeout: 30000, // 30 second timeout
      headers: {
        'Content-Type': 'application/json'
      }
    })

    console.log('✅ Received response from Python AI service')

    return res.json(response.data)
  } catch (error: any) {
    console.error('❌ Chat proxy error:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data
    })

    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        error: 'AI service unavailable. Please make sure the Python AI service is running.',
        details: 'Connection refused to Python AI service'
      })
    }

    if (error.code === 'ETIMEDOUT') {
      return res.status(504).json({
        error: 'AI service timeout. Please try again.',
        details: 'Request to Python AI service timed out'
      })
    }

    return res.status(error.response?.status || 500).json({
      error: error.response?.data?.error || 'Failed to process chat message',
      details: error.response?.data?.details || error.message
    })
  }
}

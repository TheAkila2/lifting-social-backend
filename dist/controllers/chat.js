"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleChat = handleChat;
const axios_1 = __importDefault(require("axios"));
const PYTHON_AI_SERVICE_URL = process.env.PYTHON_AI_SERVICE_URL || 'http://localhost:5001';
async function handleChat(req, res) {
    try {
        console.log('📨 Forwarding chat request to Python AI service...');
        const { message, conversationHistory = [] } = req.body;
        if (!message || typeof message !== 'string') {
            return res.status(400).json({ error: 'Message is required' });
        }
        // Forward request to Python AI service
        const response = await axios_1.default.post(`${PYTHON_AI_SERVICE_URL}/chat`, {
            message,
            conversationHistory
        }, {
            timeout: 30000, // 30 second timeout
            headers: {
                'Content-Type': 'application/json'
            }
        });
        console.log('✅ Received response from Python AI service');
        return res.json(response.data);
    }
    catch (error) {
        console.error('❌ Chat proxy error:', {
            message: error.message,
            status: error.response?.status,
            data: error.response?.data
        });
        if (error.code === 'ECONNREFUSED') {
            return res.status(503).json({
                error: 'AI service unavailable. Please make sure the Python AI service is running.',
                details: 'Connection refused to Python AI service'
            });
        }
        if (error.code === 'ETIMEDOUT') {
            return res.status(504).json({
                error: 'AI service timeout. Please try again.',
                details: 'Request to Python AI service timed out'
            });
        }
        return res.status(error.response?.status || 500).json({
            error: error.response?.data?.error || 'Failed to process chat message',
            details: error.response?.data?.details || error.message
        });
    }
}

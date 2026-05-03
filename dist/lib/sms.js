"use strict";
/**
 * SMS Integration Service (Text.lk)
 * Handles SMS notifications for orders
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOrderConfirmationSMS = sendOrderConfirmationSMS;
exports.sendPaymentConfirmationSMS = sendPaymentConfirmationSMS;
exports.sendAdminOrderNotificationSMS = sendAdminOrderNotificationSMS;
exports.sendDeliveryUpdateSMS = sendDeliveryUpdateSMS;
exports.sendOrderCancelledSMS = sendOrderCancelledSMS;
/**
 * Format phone number to Text.lk format: 94XXXXXXXXX
 * Converts Sri Lankan phone numbers to international format
 */
function formatPhoneNumberForTextLK(phone) {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, '');
    // If it starts with 94 (country code), keep it
    if (cleaned.startsWith('94')) {
        return cleaned;
    }
    // If it starts with 0, replace with 94
    if (cleaned.startsWith('0')) {
        return '94' + cleaned.slice(1);
    }
    // If it's 9 digits (no country code), add 94
    if (cleaned.length === 9) {
        return '94' + cleaned;
    }
    // If it's 10 digits starting with 7, add 94
    if (cleaned.length === 10 && cleaned.startsWith('7')) {
        return '94' + cleaned;
    }
    // Already has country code or invalid format
    console.warn(`⚠️ Phone number ${phone} may be in unexpected format. Using as-is: ${cleaned}`);
    return cleaned;
}
/**
 * Send SMS via Text.lk HTTP API
 */
async function sendSmsViaHttp(phone, message, senderId) {
    try {
        const apiKey = process.env.TEXTLK_API_KEY;
        if (!apiKey) {
            console.warn('❌ TEXTLK_API_KEY not configured');
            return {
                success: false,
                message: 'SMS service not configured - missing API key'
            };
        }
        const endpoint = `${process.env.TEXTLK_API_BASE || 'https://app.text.lk/api/http'}/send_sms.php`;
        const params = new URLSearchParams({
            session_id: apiKey,
            to: phone,
            message: message,
            from: senderId
        });
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString()
        });
        const responseText = await response.text();
        // Text.lk HTTP API returns "1" for success
        if (response.ok && responseText.trim() === '1') {
            console.log(`✅ SMS sent via HTTP API to ${phone}`);
            return {
                success: true,
                message: 'SMS sent successfully',
                details: { response: responseText }
            };
        }
        else {
            console.error('❌ HTTP SMS sending failed:', responseText);
            return {
                success: false,
                message: `SMS failed: ${responseText}`
            };
        }
    }
    catch (error) {
        console.error('❌ Error sending SMS via HTTP:', error);
        return {
            success: false,
            message: `SMS error: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
    }
}
/**
 * Core SMS sending function
 */
async function sendSMS(phone, message, senderId) {
    const apiKey = process.env.TEXTLK_API_KEY;
    const senderIdEnv = process.env.TEXTLK_SENDER_ID || 'LiftSocial';
    const finalSenderId = senderId || senderIdEnv;
    if (!apiKey) {
        console.warn('❌ TEXTLK_API_KEY not configured');
        return {
            success: false,
            message: 'SMS service not configured - missing API key'
        };
    }
    // Format phone number
    const formattedPhone = formatPhoneNumberForTextLK(phone);
    // Validate phone number has country code
    if (!formattedPhone.startsWith('94')) {
        console.error(`❌ Invalid phone number: ${phone} → ${formattedPhone}`);
        return {
            success: false,
            message: `Invalid phone number - must be Sri Lankan (94XXXXXXXXX)`
        };
    }
    // Validate message length
    if (message.length === 0) {
        return {
            success: false,
            message: 'Message cannot be empty'
        };
    }
    if (message.length > 320) {
        console.warn(`⚠️ Message length ${message.length} exceeds 320 characters`);
    }
    try {
        console.log(`📱 Sending SMS to ${formattedPhone}...`);
        // Use HTTP API
        const result = await sendSmsViaHttp(formattedPhone, message, finalSenderId);
        return result;
    }
    catch (error) {
        console.error(`❌ Error sending SMS to ${formattedPhone}:`, error);
        return {
            success: false,
            message: `SMS failed: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
    }
}
/**
 * Send order confirmation SMS to customer
 * Triggered when payment is received
 */
async function sendOrderConfirmationSMS(phone, orderNumber, customerName) {
    const senderId = process.env.TEXTLK_SENDER_ID || 'LiftSocial';
    const firstName = customerName.split(' ')[0];
    const message = `Order Confirmed! Hi ${firstName}, your Lifting Social order #${orderNumber.slice(-8)} is confirmed. We'll notify you when it ships. Thanks!`;
    console.log(`[SMS] Order Confirmation - Order: ${orderNumber}, Customer: ${customerName}`);
    return await sendSMS(phone, message, senderId);
}
/**
 * Send payment confirmation SMS to customer
 */
async function sendPaymentConfirmationSMS(phone, orderNumber, customerName, amount) {
    const senderId = process.env.TEXTLK_SENDER_ID || 'LiftSocial';
    const firstName = customerName.split(' ')[0];
    const message = `Payment Confirmed! Hi ${firstName}, we received your Lifting Social payment of LKR ${amount} for order #${orderNumber.slice(-8)}. Thank you!`;
    console.log(`[SMS] Payment Confirmation - Order: ${orderNumber}, Amount: LKR ${amount}`);
    return await sendSMS(phone, message, senderId);
}
/**
 * Send admin notification SMS for new orders
 */
async function sendAdminOrderNotificationSMS(orderNumber, customerName, phone, amount) {
    const senderId = process.env.TEXTLK_SENDER_ID || 'LiftSocial';
    const adminPhone = process.env.TEXTLK_ADMIN_PHONE;
    if (!adminPhone) {
        console.warn('[SMS] Admin phone not configured - skipping admin notification');
        return {
            success: false,
            message: 'Admin phone not configured'
        };
    }
    const message = `New Lifting Social Order! #${orderNumber.slice(-8)} from ${customerName} - LKR ${amount}. Phone: ${phone}`;
    console.log(`[SMS] Admin Notification - Order: ${orderNumber}, Amount: LKR ${amount}`);
    return await sendSMS(adminPhone, message, senderId);
}
/**
 * Send delivery update SMS to customer
 */
async function sendDeliveryUpdateSMS(phone, orderNumber, status) {
    const senderId = process.env.TEXTLK_SENDER_ID || 'LiftSocial';
    let messageText;
    switch (status) {
        case 'shipped':
            messageText = `Your Lifting Social order #${orderNumber.slice(-8)} has shipped! Track it soon.`;
            break;
        case 'delivered':
            messageText = `Your Lifting Social order #${orderNumber.slice(-8)} has been delivered! Enjoy!`;
            break;
        case 'processing':
        default:
            messageText = `Your Lifting Social order #${orderNumber.slice(-8)} is being prepared.`;
            break;
    }
    console.log(`[SMS] Delivery Update - Order: ${orderNumber}, Status: ${status}`);
    return await sendSMS(phone, messageText, senderId);
}
/**
 * Send order cancelled SMS to customer
 */
async function sendOrderCancelledSMS(phone, orderNumber, customerName) {
    const senderId = process.env.TEXTLK_SENDER_ID || 'LiftSocial';
    const firstName = customerName.split(' ')[0];
    const message = `Order Cancelled. Hi ${firstName}, your Lifting Social order #${orderNumber.slice(-8)} has been cancelled. Contact support for assistance.`;
    console.log(`[SMS] Order Cancelled - Order: ${orderNumber}`);
    return await sendSMS(phone, message, senderId);
}

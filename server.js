require('dotenv').config();
const express = require('express');
const cors = require('cors');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files from current directory

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Stripe Payment Server is running' });
});

// Create Payment Intent endpoint
app.post('/create-payment-intent', async (req, res) => {
    try {
        const { amount, currency = 'usd', description, receipt_email } = req.body;

        // Validate amount
        if (!amount || amount < 0.50) {
            return res.status(400).json({
                error: 'Invalid amount. Minimum amount is $0.50'
            });
        }

        // Create a PaymentIntent with the order amount and currency
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Convert to cents
            currency: currency,
            description: description || 'Test payment',
            receipt_email: receipt_email,
            automatic_payment_methods: {
                enabled: true,
            },
        });

        // Send the client secret to the client
        res.json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
        });

    } catch (error) {
        console.error('Error creating payment intent:', error);
        res.status(500).json({
            error: error.message || 'Failed to create payment intent'
        });
    }
});

// Get payment status endpoint
app.get('/payment-status/:paymentIntentId', async (req, res) => {
    try {
        const { paymentIntentId } = req.params;

        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

        res.json({
            status: paymentIntent.status,
            amount: paymentIntent.amount / 100,
            currency: paymentIntent.currency,
            created: paymentIntent.created,
        });

    } catch (error) {
        console.error('Error retrieving payment status:', error);
        res.status(500).json({
            error: error.message || 'Failed to retrieve payment status'
        });
    }
});

// ============================================
// PhonePe Payment Gateway Endpoints
// ============================================

const sha256 = require('sha256');
const uniqid = require('uniqid');
const axios = require('axios');

// PhonePe Configuration
const PHONEPE_CONFIG = {
    merchantId: process.env.PHONEPE_MERCHANT_ID,
    saltKey: process.env.PHONEPE_SALT_KEY,
    saltIndex: process.env.PHONEPE_SALT_INDEX || '1',
    hostUrl: process.env.PHONEPE_HOST_URL || 'https://api-preprod.phonepe.com/apis/pg-sandbox'
};

// Helper function to generate SHA256 hash
function generatePhonePeSignature(payload) {
    const string = payload + '/pg/v1/pay' + PHONEPE_CONFIG.saltKey;
    const sha256_val = sha256(string);
    return sha256_val + '###' + PHONEPE_CONFIG.saltIndex;
}

// Helper function to generate SHA256 hash for status check
function generateStatusSignature(merchantTransactionId) {
    const string = `/pg/v1/status/${PHONEPE_CONFIG.merchantId}/` + merchantTransactionId + PHONEPE_CONFIG.saltKey;
    const sha256_val = sha256(string);
    return sha256_val + '###' + PHONEPE_CONFIG.saltIndex;
}

// Create PhonePe Payment
app.post('/phonepe/create-payment', async (req, res) => {
    try {
        const { amount, orderId, redirectUrl } = req.body;

        // Validate inputs
        if (!amount || amount < 1) {
            return res.status(400).json({
                error: 'Invalid amount. Minimum amount is ₹1'
            });
        }

        // Generate unique merchant transaction ID
        const merchantTransactionId = orderId || uniqid();

        // Create payment payload
        const paymentPayload = {
            merchantId: PHONEPE_CONFIG.merchantId,
            merchantTransactionId: merchantTransactionId,
            merchantUserId: `USER${Date.now()}`,
            amount: amount * 100, // Convert to paise
            redirectUrl: redirectUrl || `http://localhost:${PORT}/phonepe/callback`,
            redirectMode: 'REDIRECT',
            mobileNumber: '9999999999',
            paymentInstrument: {
                type: 'PAY_PAGE'
            }
        };

        // Encode payload to base64
        const base64Payload = Buffer.from(JSON.stringify(paymentPayload)).toString('base64');

        // Generate signature
        const signature = generatePhonePeSignature(base64Payload);

        console.log('PhonePe Payment Request:', {
            merchantId: PHONEPE_CONFIG.merchantId,
            merchantTransactionId: merchantTransactionId,
            amount: amount * 100,
            url: `${PHONEPE_CONFIG.hostUrl}/pg/v1/pay`
        });

        // Make API call to PhonePe
        const response = await axios.post(
            `${PHONEPE_CONFIG.hostUrl}/pg/v1/pay`,
            {
                request: base64Payload
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-VERIFY': signature
                }
            }
        );

        console.log('PhonePe Payment Created:', response.data);

        res.json({
            success: true,
            merchantTransactionId: merchantTransactionId,
            redirectUrl: response.data.data.instrumentResponse.redirectInfo.url,
            data: response.data
        });

    } catch (error) {
        console.error('PhonePe Payment Error:', error.response?.data || error.message);
        res.status(500).json({
            error: error.response?.data?.message || error.message || 'Failed to create PhonePe payment'
        });
    }
});

// Check PhonePe Payment Status
app.get('/phonepe/check-status/:merchantTransactionId', async (req, res) => {
    try {
        const { merchantTransactionId } = req.params;

        // Generate signature for status check
        const signature = generateStatusSignature(merchantTransactionId);

        // Make API call to check status
        const response = await axios.get(
            `${PHONEPE_CONFIG.hostUrl}/pg/v1/status/${PHONEPE_CONFIG.merchantId}/${merchantTransactionId}`,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-VERIFY': signature,
                    'X-MERCHANT-ID': PHONEPE_CONFIG.merchantId
                }
            }
        );

        console.log('PhonePe Status Check:', response.data);

        res.json({
            success: true,
            status: response.data.code,
            data: response.data
        });

    } catch (error) {
        console.error('PhonePe Status Check Error:', error.response?.data || error.message);
        res.status(500).json({
            error: error.response?.data?.message || error.message || 'Failed to check payment status'
        });
    }
});

// PhonePe Callback Handler
app.post('/phonepe/callback', (req, res) => {
    try {
        console.log('PhonePe Callback Received:', req.body);

        // Decode the response
        const base64Response = req.body.response;
        const decodedResponse = JSON.parse(Buffer.from(base64Response, 'base64').toString('utf-8'));

        console.log('Decoded Response:', decodedResponse);

        // Send success response
        res.json({
            success: true,
            message: 'Callback received',
            data: decodedResponse
        });

    } catch (error) {
        console.error('PhonePe Callback Error:', error);
        res.status(500).json({
            error: 'Failed to process callback'
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 Payment Server is running!`);
    console.log(`📍 Server URL: http://localhost:${PORT}`);
    console.log(`💳 Stripe: Ready`);
    console.log(`📱 PhonePe: Ready (UAT Sandbox)`);
    console.log(``);

    // Check if Stripe key is configured
    if (!process.env.STRIPE_SECRET_KEY) {
        console.warn('⚠️  WARNING: STRIPE_SECRET_KEY not found in .env file!');
        console.warn('   Please add your Stripe secret key to the .env file\n');
    }

    // Check if PhonePe is configured
    if (!process.env.PHONEPE_MERCHANT_ID) {
        console.warn('⚠️  WARNING: PhonePe credentials not found in .env file!');
        console.warn('   Please add PhonePe credentials to the .env file\n');
    }
});

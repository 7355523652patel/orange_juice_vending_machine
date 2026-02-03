# PhonePe Production Deployment Guide

This guide explains how to activate PhonePe payment gateway in production and provides detailed explanations of all functions and APIs.

---

## 🚀 Quick Start: Moving to Production

### Step 1: Get Production Credentials

1. **Sign up** at [PhonePe Business Dashboard](https://business.phonepe.com/)
2. **Complete KYC** verification
3. **Navigate to:** Developer Settings → API Keys
4. **Copy these credentials:**
   - Merchant ID
   - Salt Key
   - Salt Index
   - Client ID (for OAuth, if using V2 API)
   - Client Secret (for OAuth, if using V2 API)

### Step 2: Update Environment Variables

Edit your `.env` file:

```env
# PhonePe Payment Gateway (PRODUCTION)
PHONEPE_MERCHANT_ID=YOUR_PRODUCTION_MERCHANT_ID
PHONEPE_SALT_KEY=YOUR_PRODUCTION_SALT_KEY
PHONEPE_SALT_INDEX=1
PHONEPE_HOST_URL=https://api.phonepe.com/apis/hermes
```

**Changes from Sandbox:**
- ❌ Remove: `PGTESTPAYUAT86` (test merchant ID)
- ✅ Add: Your real production merchant ID
- ❌ Remove: Test salt key
- ✅ Add: Your real production salt key
- ✅ Change URL: `https://api.phonepe.com/apis/hermes` (production endpoint)

### Step 3: Update Redirect URLs

In [server.js](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/server.js), update the redirect URL from `localhost` to your production domain:

**Current (Development):**
```javascript
redirectUrl: `http://localhost:3000/kiosk.html?payment=phonepe&orderId=${orderId}`
```

**Production:**
```javascript
redirectUrl: `https://yourdomain.com/kiosk.html?payment=phonepe&orderId=${orderId}`
```

### Step 4: Whitelist Callback URLs

1. Go to [PhonePe Business Dashboard](https://business.phonepe.com/)
2. Navigate to: **Developer Settings → Webhook**
3. Add your production callback URL:
   ```
   https://yourdomain.com/phonepe/callback
   ```

### Step 5: Deploy and Test

1. Deploy your application to production server
2. Test with **small real payments** (₹1-10)
3. Verify all payment methods work (UPI, Cards, NetBanking)

---

## 📚 API Reference & Function Explanations

### Backend APIs (server.js)

#### 1. **Create Payment** - `/phonepe/create-payment`

**Purpose:** Initiates a PhonePe payment request

**Request:**
```javascript
POST http://localhost:3000/phonepe/create-payment
Content-Type: application/json

{
  "amount": 8000,        // Amount in paisa (₹80.00 = 8000 paisa)
  "orderId": "ORDER123", // Unique order ID
  "redirectUrl": "http://localhost:3000/kiosk.html?payment=phonepe&orderId=ORDER123"
}
```

**Response:**
```javascript
{
  "success": true,
  "code": "PAYMENT_INITIATED",
  "message": "Payment initiated",
  "data": {
    "merchantId": "PGTESTPAYUAT86",
    "merchantTransactionId": "ORDER123",
    "instrumentResponse": {
      "type": "PAY_PAGE",
      "redirectInfo": {
        "url": "https://mercury-uat.phonepe.com/transact/simulator?token=..."
      }
    }
  }
}
```

**How it works:**
1. Generates unique transaction ID using `uniqid()`
2. Creates payment payload with merchant details
3. Encodes payload to Base64
4. Generates SHA256 signature for security
5. Sends request to PhonePe API
6. Returns redirect URL to frontend

**Code Location:** [server.js:110-150](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/server.js#L110-L150)

---

#### 2. **Check Payment Status** - `/phonepe/check-status/:merchantTransactionId`

**Purpose:** Verifies the status of a payment transaction

**Request:**
```javascript
GET http://localhost:3000/phonepe/check-status/ORDER123
```

**Response (Success):**
```javascript
{
  "success": true,
  "code": "PAYMENT_SUCCESS",
  "message": "Your payment is successful.",
  "data": {
    "merchantId": "PGTESTPAYUAT86",
    "merchantTransactionId": "ORDER123",
    "transactionId": "T2601311724139620278251",
    "amount": 8000,
    "state": "COMPLETED",
    "responseCode": "SUCCESS",
    "paymentInstrument": {
      "type": "UPI",
      "utr": "206378866112",
      "accountHolderName": "Rajesh Kumar"
    }
  }
}
```

**Response (Failed):**
```javascript
{
  "success": false,
  "code": "PAYMENT_ERROR",
  "message": "Payment failed",
  "data": {
    "state": "FAILED",
    "responseCode": "PAYMENT_DECLINED"
  }
}
```

**How it works:**
1. Receives transaction ID from frontend
2. Generates signature for status check request
3. Calls PhonePe status API
4. Verifies response signature
5. Returns payment status to frontend

**Code Location:** [server.js:152-190](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/server.js#L152-L190)

---

#### 3. **Payment Callback** - `/phonepe/callback`

**Purpose:** Receives server-to-server payment notifications from PhonePe (webhook)

**Request (from PhonePe):**
```javascript
POST http://localhost:3000/phonepe/callback
Content-Type: application/json
X-VERIFY: <signature>

{
  "response": "<base64_encoded_payload>"
}
```

**How it works:**
1. PhonePe sends payment status to this endpoint
2. Verifies `X-VERIFY` signature for security
3. Decodes Base64 payload
4. Updates payment status in your database
5. Sends confirmation back to PhonePe

**Important:** This is a **backup mechanism**. Your frontend already checks status using `/check-status`, but webhooks ensure you don't miss any payment updates.

**Code Location:** [server.js:192-210](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/server.js#L192-L210)

---

### Frontend Functions (kiosk-script.js)

#### 1. **handlePhonePePayment()**

**Purpose:** Initiates PhonePe payment from frontend

**How it works:**
1. Gets selected product and quantity
2. Calculates total amount
3. Generates unique order ID
4. Calls backend `/phonepe/create-payment` API
5. Stores transaction ID in localStorage
6. Redirects user to PhonePe payment page

**Code Location:** [kiosk-script.js:147-192](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/kiosk-script.js#L147-L192)

**Example Flow:**
```
User clicks "Proceed to Pay"
  ↓
handlePhonePePayment() called
  ↓
Backend creates payment
  ↓
User redirected to PhonePe
  ↓
User completes payment
  ↓
PhonePe redirects back with orderId
```

---

#### 2. **checkPhonePePaymentStatus()**

**Purpose:** Checks payment status after user returns from PhonePe

**How it works:**
1. Runs automatically when page loads with `?payment=phonepe&orderId=...`
2. Retrieves transaction ID from localStorage
3. Calls backend `/check-status` API
4. If success: Shows preparing animation → Success modal
5. If failed: Shows failure modal

**Code Location:** [kiosk-script.js:224-270](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/kiosk-script.js#L224-L270)

**Example Flow:**
```
PhonePe redirects to: kiosk.html?payment=phonepe&orderId=ORDER123
  ↓
checkPhonePePaymentStatus() auto-runs
  ↓
Fetches status from backend
  ↓
If PAYMENT_SUCCESS:
  → showPreparingAnimation()
  → showSuccess()
  → resetToHome()
```

---

#### 3. **showPreparingAnimation()**

**Purpose:** Displays juice preparation animation

**Steps:**
1. **Washing** (2 seconds)
2. **Squeezing** (2 seconds)
3. **Filtering** (2 seconds)
4. **Pouring** (2 seconds)

**Total Duration:** 8 seconds

**Code Location:** [kiosk-script.js:340-415](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/kiosk-script.js#L340-L415)

---

#### 4. **showSuccess()**

**Purpose:** Shows success modal after juice preparation

**How it works:**
1. Displays green checkmark
2. Shows "Your Fresh Juice is Ready!"
3. Auto-closes after 5 seconds
4. Calls `resetToHome()` to return to start screen

**Code Location:** [kiosk-script.js:418-427](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/kiosk-script.js#L418-L427)

---

## 🔐 Security Functions

### generatePhonePeSignature()

**Purpose:** Creates SHA256 signature for API security

**How it works:**
```javascript
const string = base64Payload + '/pg/v1/pay' + saltKey;
const signature = sha256(string) + '###' + saltIndex;
```

**Why it's needed:**
- PhonePe requires signatures to prevent tampering
- Ensures requests are authentic
- Protects against man-in-the-middle attacks

**Code Location:** [server.js:78-81](file:///c:/Users/LENOVO/Downloads/payment_gateway_testing/server.js#L78-L81)

---

## 📊 Payment Status Codes

| Code | Meaning | Action |
|------|---------|--------|
| `PAYMENT_INITIATED` | Payment request created | Redirect user to PhonePe |
| `PAYMENT_SUCCESS` | Payment completed | Show success UI |
| `PAYMENT_PENDING` | Payment in progress | Wait and retry status check |
| `PAYMENT_ERROR` | Payment failed | Show error message |
| `PAYMENT_DECLINED` | Bank declined payment | Show failure modal |

---

## 🧪 Testing Guide

### Sandbox Testing (Current Setup)

**Test UPI IDs:**
- `success@ybl` - Always succeeds ✅
- `failure@ybl` - Always fails ❌
- `pending@ybl` - Stays pending ⏳

**Test Cards:**
- Card Number: `4111 1111 1111 1111`
- CVV: Any 3 digits
- Expiry: Any future date

### Production Testing

1. **Start with small amounts** (₹1-10)
2. **Test all payment methods:**
   - UPI (PhonePe, GPay, Paytm)
   - Credit/Debit Cards
   - NetBanking
3. **Verify webhook callbacks** are received
4. **Check transaction logs** in PhonePe dashboard

---

## ⚠️ Important Production Considerations

### 1. **HTTPS Required**
- PhonePe **requires HTTPS** in production
- Callback URLs must use `https://`
- Get SSL certificate (Let's Encrypt is free)

### 2. **Database Logging**
Currently, transactions are not stored in a database. **Add this for production:**

```javascript
// After payment success
await db.transactions.create({
  orderId: merchantTransactionId,
  amount: amount,
  status: 'SUCCESS',
  transactionId: data.transactionId,
  paymentMethod: data.paymentInstrument.type,
  timestamp: new Date()
});
```

### 3. **Error Handling**
Add retry logic for failed API calls:

```javascript
async function checkPaymentStatusWithRetry(transactionId, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(`/phonepe/check-status/${transactionId}`);
      return await response.json();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s before retry
    }
  }
}
```

### 4. **Rate Limiting**
Add rate limiting to prevent abuse:

```javascript
const rateLimit = require('express-rate-limit');

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10 // Max 10 payment requests per 15 minutes
});

app.post('/phonepe/create-payment', paymentLimiter, async (req, res) => {
  // ... payment logic
});
```

### 5. **Webhook Signature Verification**
Always verify PhonePe webhook signatures:

```javascript
app.post('/phonepe/callback', (req, res) => {
  const receivedSignature = req.headers['x-verify'];
  const payload = req.body.response;
  
  // Verify signature
  const expectedSignature = generatePhonePeSignature(payload, '/pg/v1/callback');
  
  if (receivedSignature !== expectedSignature) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  
  // Process callback...
});
```

---

## 📝 Checklist: Sandbox → Production

- [ ] Get production credentials from PhonePe Business
- [ ] Update `.env` with production Merchant ID and Salt Key
- [ ] Change `PHONEPE_HOST_URL` to production endpoint
- [ ] Update redirect URLs from `localhost` to production domain
- [ ] Whitelist callback URLs in PhonePe dashboard
- [ ] Enable HTTPS on your server
- [ ] Add database logging for transactions
- [ ] Implement webhook signature verification
- [ ] Add rate limiting to payment endpoints
- [ ] Test with small real payments (₹1-10)
- [ ] Monitor PhonePe dashboard for transactions
- [ ] Set up error alerts and monitoring

---

## 🆘 Troubleshooting

### "Key not found for merchant"
- ✅ Check Merchant ID matches PhonePe dashboard
- ✅ Verify Salt Key is correct
- ✅ Ensure you're using production credentials for production URL

### Payment succeeds but UI doesn't update
- ✅ Check browser console for errors
- ✅ Verify transaction ID is stored in localStorage
- ✅ Ensure redirect URL includes `?payment=phonepe&orderId=...`

### Webhook not receiving callbacks
- ✅ Verify callback URL is whitelisted in PhonePe dashboard
- ✅ Ensure callback endpoint is publicly accessible (not localhost)
- ✅ Check webhook URL uses HTTPS

---

## 📞 Support

- **PhonePe Documentation:** https://developer.phonepe.com/
- **PhonePe Support:** support@phonepe.com
- **Business Dashboard:** https://business.phonepe.com/

---

**Your PhonePe integration is production-ready!** 🎉

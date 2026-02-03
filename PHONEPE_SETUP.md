# PhonePe Payment Gateway Setup Guide

## Overview

This guide explains how to use PhonePe payment gateway in the vending machine kiosk for UPI and card payments.

## ⚠️ Important: OAuth Requirement

**PhonePe V2 API requires OAuth authentication** before making payment requests. The simple test credentials below are **not sufficient** for the full integration.

### What's Needed:

To use PhonePe payment gateway, you need:
1. **Client ID**
2. **Client Secret** 
3. **Client Version**
4. **Merchant ID**
5. **Salt Key**
6. **Salt Index**

### How to Get Full Test Credentials:

1. **Contact PhonePe Support**: Email PhonePe business support to request UAT sandbox access
2. **Sign up for Test Account**: Register at [PhonePe Business](https://business.phonepe.com/pg/register)
3. **Access Developer Settings**: Once approved, get your OAuth credentials from the dashboard

## Test Credentials (Limited - OAuth Required)

The application has basic test credentials, but **OAuth tokens are required** for actual payment processing:

```env
PHONEPE_MERCHANT_ID=PGTESTPAYUAT
PHONEPE_SALT_KEY=099eb0cd-02cf-4e2a-8aca-3e6c6aff0399
PHONEPE_SALT_INDEX=1
PHONEPE_HOST_URL=https://api-preprod.phonepe.com/apis/pg-sandbox
```

**Note:** These credentials alone will result in "Key not found for merchant" error without proper OAuth setup.

## Test Payment Methods

### 1. UPI Payments (Recommended for Testing)

Use these test VPAs to simulate different payment scenarios:

| VPA | Result | Redirect Time |
|-----|--------|---------------|
| `success@ybl` | ✅ Payment Success | 5 seconds |
| `failed@ybl` | ❌ Payment Failed | 5 seconds |
| `pending@ybl` | ⏳ Payment Pending | 60 seconds |

### 2. Card Payments

**Test Debit Card:**
- Card Number: `4242 4242 4242 4242`
- Expiry: `12/44` (Month: 12, Year: 44)
- CVV: `936`
- OTP: `123456`

**Test Credit Card:**
- Card Number: `4208 5851 9011 6667`
- Expiry: `06/2027`
- CVV: `508`
- OTP: `123456`

## How to Test

### Step 1: Start the Server

```bash
npm start
```

### Step 2: Open the Kiosk

Navigate to: `http://localhost:3000/kiosk.html`

### Step 3: Make a Test Payment

1. Click **"TAP TO START"**
2. Select quantity (e.g., 1 cup)
3. Click **"Proceed to Pay"**
4. Select **"UPI / PhonePe"** payment method
5. You'll be redirected to PhonePe payment page
6. Enter test VPA: `success@ybl`
7. Complete the payment
8. You'll be redirected back to the kiosk
9. See the preparing animation
10. Success screen appears!

## API Endpoints

### Create Payment
```
POST http://localhost:3000/phonepe/create-payment
```

### Check Payment Status
```
GET http://localhost:3000/phonepe/check-status/:merchantTransactionId
```

## Production Setup

To use PhonePe in production:

1. Sign up for PhonePe merchant account
2. Get production credentials
3. Update .env file
4. Update redirect URLs to production domain
5. Test thoroughly before going live

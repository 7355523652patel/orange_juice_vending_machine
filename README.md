# Stripe Payment Gateway Testing Page

A beautiful, modern web interface for testing Stripe payment gateway integration in test mode. Features a stunning dark theme with glassmorphism effects, smooth animations, and a premium user experience.

## Features

✨ **Modern UI Design**
- Dark theme with vibrant gradients
- Glassmorphism effects
- Smooth animations and transitions
- Fully responsive design

💳 **Payment Testing**
- Stripe Elements integration
- Real-time card validation
- Test card numbers provided
- Transaction history tracking

🔒 **Test Mode Only**
- Safe testing environment
- No real charges
- Multiple test scenarios

## Setup Instructions

### Prerequisites

- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **Stripe Account** (free) - [Sign up here](https://dashboard.stripe.com/register)

### 1. Get Your Stripe API Keys

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/register)
2. Create a free account (no credit card required)
3. Navigate to **Developers** → **API keys**
4. Make sure you're in **Test mode** (toggle in the top right)
5. Copy both keys:
   - **Publishable key** (starts with `pk_test_`) - for frontend
   - **Secret key** (starts with `sk_test_`) - for backend

### 2. Configure the Backend Server

1. **Create environment file**:
   ```bash
   copy .env.example .env
   ```

2. **Edit `.env` file** and add your Stripe secret key:
   ```
   STRIPE_SECRET_KEY=sk_test_YOUR_SECRET_KEY_HERE
   PORT=3000
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

### 3. Configure the Frontend

1. Open `script.js` in a text editor
2. Find line 3:
   ```javascript
   const STRIPE_PUBLISHABLE_KEY = 'pk_test_YOUR_PUBLISHABLE_KEY_HERE';
   ```
3. Replace with your actual Stripe publishable test key

### 4. Run the Application

1. **Start the backend server**:
   ```bash
   npm start
   ```
   You should see: `🚀 Stripe Payment Server is running!`

2. **Open the frontend**:
   - Open `index.html` in your web browser
   - Or visit: `http://localhost:3000/index.html`

3. **Test a payment**:
   - The backend must be running for payments to work
   - Payments will now appear in your Stripe Dashboard!

## Test Card Numbers

The application provides these test cards:

| Card Number | Scenario | Expiry | CVC |
|------------|----------|--------|-----|
| 4242 4242 4242 4242 | Success | Any future date | Any 3 digits |
| 4000 0025 0000 3155 | 3D Secure Auth | Any future date | Any 3 digits |
| 4000 0000 0000 0002 | Card Declined | Any future date | Any 3 digits |

**Note:** Use any future expiry date (e.g., 12/34) and any 3-digit CVC for all test cards.

## How to Use

1. **Enter Amount**: Set the payment amount in USD
2. **Card Details**: Use one of the test card numbers provided
3. **Cardholder Info**: Enter any name and email
4. **Process Payment**: Click the "Process Payment" button
5. **View Results**: See the transaction result in the modal
6. **Check History**: View all transactions in the history panel

## Features Explained

### Payment Form
- Real-time card validation
- Formatted card input
- Error messages
- Loading states

### Test Cards Panel
- Quick copy buttons
- Visual indicators for different scenarios
- Helpful descriptions

### Transaction History
- Automatic tracking
- Success/failure status
- Transaction details
- Timestamps

### Result Modal
- Success/error notifications
- Transaction details
- Payment intent IDs
- Professional presentation

## Important Notes

⚠️ **Test Mode Only**: This application is configured for Stripe test mode only. It will never process real payments.

🔑 **API Key Security**: 
- The **publishable key** is safe to use in client-side code
- The **secret key** must be kept secure and never exposed in frontend code
- Never commit your `.env` file to version control

🖥️ **Backend Required**: The backend server must be running for payments to work. Payments are now processed through your Node.js server and will appear in your Stripe Dashboard!

## Backend Architecture

This application now includes a **Node.js backend server** that processes real Stripe payments!

### How It Works

1. **Frontend** (`index.html` + `script.js`):
   - Collects card information securely using Stripe Elements
   - Sends payment request to backend server
   - Confirms payment with Stripe
   - Displays results to user

2. **Backend** (`server.js`):
   - Creates Payment Intents via Stripe API
   - Handles server-side payment processing
   - Returns client secret for payment confirmation
   - Processes real charges that appear in Stripe Dashboard

### API Endpoints

#### POST `/create-payment-intent`
Creates a new payment intent for processing.

**Request Body:**
```json
{
  "amount": 50.00,
  "currency": "usd",
  "description": "Payment from John Doe",
  "receipt_email": "customer@example.com"
}
```

**Response:**
```json
{
  "clientSecret": "pi_xxx_secret_xxx",
  "paymentIntentId": "pi_xxxxxxxxxxxxx"
}
```

#### GET `/payment-status/:paymentIntentId`
Retrieves the status of a payment.

**Response:**
```json
{
  "status": "succeeded",
  "amount": 50.00,
  "currency": "usd",
  "created": 1234567890
}
```

## Viewing Payments in Stripe Dashboard

After processing a payment:

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/test/payments)
2. Ensure **Test mode** is ON (orange toggle)
3. You'll see your payment with:
   - ✅ Status: "Succeeded"
   - 💰 Amount charged
   - 💳 Card details (last 4 digits)
   - 📧 Customer email
   - 🆔 Payment Intent ID

Click on any payment to see full details, timeline, and logs.

## Production Deployment

For production use, you should:

1. **Deploy Backend Server**:
   - Use a hosting service (Heroku, AWS, Google Cloud, etc.)
   - Set environment variables securely
   - Use HTTPS only
   - Enable CORS properly for your domain

2. **Update Frontend**:
   - Change API endpoint from `localhost:3000` to your production URL
   - Use live Stripe keys (starts with `pk_live_` and `sk_live_`)
   - Enable production mode in Stripe dashboard

3. **Security Enhancements**:
   - HTTPS only
   - CSRF protection
   - Rate limiting
   - Input validation

## Resources

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Testing Guide](https://stripe.com/docs/testing)
- [Stripe Elements](https://stripe.com/docs/stripe-js)
- [Payment Intents API](https://stripe.com/docs/payments/payment-intents)

## Troubleshooting

**Issue**: "Failed to create payment intent" error
- **Solution**: Make sure the backend server is running (`npm start`)
- Check that `.env` file has your Stripe secret key
- Verify the secret key starts with `sk_test_`

**Issue**: "Failed to fetch" or network error
- **Solution**: Ensure backend server is running on port 3000
- Check that `script.js` is pointing to `http://localhost:3000`
- Verify no firewall is blocking the connection

**Issue**: Payment not appearing in Stripe Dashboard
- **Solution**: Confirm Test mode is ON in dashboard
- Verify you're using the correct Stripe account
- Check that payment status shows "succeeded" in the modal

**Issue**: "Stripe is not defined" error
- **Solution**: Make sure you've added your publishable key in `script.js`
- Check that Stripe.js script is loading in `index.html`

**Issue**: Card element not showing
- **Solution**: Check browser console for errors
- Ensure Stripe.js is loaded before `script.js`

**Issue**: Backend won't start
- **Solution**: Run `npm install` to install dependencies
- Check that Node.js is installed (`node --version`)
- Verify `.env` file exists and has correct format

## License

This is a demonstration project for educational purposes. Feel free to use and modify as needed.

## Support

For Stripe-specific questions, visit [Stripe Support](https://support.stripe.com/)

---

**Enjoy testing your Stripe integration!** 🚀

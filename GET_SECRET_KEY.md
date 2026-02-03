# Get Your Stripe Secret Key

You need to add your Stripe **Secret Key** to complete the backend setup.

## Steps to Get Your Secret Key:

1. **Go to Stripe Dashboard**: https://dashboard.stripe.com/test/apikeys

2. **Make sure Test Mode is ON** (orange toggle in top right)

3. **Find "Secret key"** in the "Standard keys" section

4. **Click "Reveal test key"** button

5. **Copy the secret key** (starts with `sk_test_`)

## What to Do Next:

Once you have your secret key, I'll add it to the `.env` file and start the backend server!

---

**Note**: The secret key is different from the publishable key you already added. Both are needed:
- **Publishable key** (`pk_test_...`) - Already configured ✅
- **Secret key** (`sk_test_...`) - Needed for backend ⏳

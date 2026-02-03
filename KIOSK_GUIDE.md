# Citrus Tap Style Vending Machine Kiosk 🍊

## What's New!

I've completely redesigned your vending machine kiosk to match the beautiful Citrus Tap UI! The new design features:

### Design Highlights

````carousel
![Hero Section](C:/Users/LENOVO/.gemini/antigravity/brain/8c2bcdb0-28f4-4ea2-a2ea-df937e8fe373/uploaded_media_0_1769839649588.png)

<!-- slide -->

![Quantity Selection](C:/Users/LENOVO/.gemini/antigravity/brain/8c2bcdb0-28f4-4ea2-a2ea-df937e8fe373/uploaded_media_1_1769839649588.png)

<!-- slide -->

![Payment Method](C:/Users/LENOVO/.gemini/antigravity/brain/8c2bcdb0-28f4-4ea2-a2ea-df937e8fe373/uploaded_media_2_1769839649588.png)

<!-- slide -->

![Preparing Animation](C:/Users/LENOVO/.gemini/antigravity/brain/8c2bcdb0-28f4-4ea2-a2ea-df937e8fe373/uploaded_media_3_1769839649588.png)

<!-- slide -->

![Success Screen](C:/Users/LENOVO/.gemini/antigravity/brain/8c2bcdb0-28f4-4ea2-a2ea-df937e8fe373/uploaded_media_4_1769839649588.png)
````

---

## Key Features

✨ **Clean Minimalist Design**
- White background with orange accents (#FF6B35)
- Soft rounded corners on all elements
- Subtle shadows and smooth transitions

🎯 **Step-by-Step Flow**
1. Hero section with "TAP TO START" button
2. Product selection modal
3. Quantity selector with +/- buttons
4. Payment method selection (QR/UPI, Card, Cash)
5. Card payment form
6. Preparing animation with progress tracker
7. Success screen

🎨 **Visual Elements**
- Large hero image background
- Emoji icons for products
- Circular quantity buttons
- Progress steps with numbered circles
- Animated checkmark on success

💳 **Payment Integration**
- Full Stripe integration maintained
- Card payment fully functional
- QR/UPI and Cash placeholders for future

---

## How to Use

### 1. Start Backend Server

```bash
cd c:\Users\LENOVO\Downloads\payment_gateway_testing
npm start
```

### 2. Open Kiosk

Open in browser:
- **File**: `kiosk.html`
- **Or URL**: `http://localhost:3000/kiosk.html`

### 3. Complete Flow

1. **Click "TAP TO START"** on hero screen
2. **Select your juice** (Orange, Mango, Apple, or Mixed Fruit)
3. **Choose quantity** using +/- buttons
4. **Click "Proceed to Pay"**
5. **Select "Card"** payment method
6. **Enter card details**:
   - Card: `4242 4242 4242 4242`
   - Exp: `12/34`
   - CVC: `123`
   - Name & Email
7. **Watch the magic**:
   - Preparing animation with 4 steps
   - Progress bar fills up
   - Success screen appears!

---

## Design Specifications

### Colors
- **Primary Orange**: `#FF6B35`
- **Dark Orange**: `#E55A2B`
- **Text Dark**: `#2D3748`
- **Text Gray**: `#718096`
- **Background**: `#F7FAFC`
- **Cream**: `#FFF5F0`
- **Success Green**: `#10B981`

### Typography
- **Font**: Inter (Google Fonts)
- **Hero Title**: 4rem, 900 weight
- **Modal Title**: 1.75rem, 700 weight
- **Body**: 1rem, 400 weight

### Spacing
- **Border Radius**: 1-2rem (very rounded)
- **Padding**: 2-3rem for modals
- **Gaps**: 1-2rem between elements

### Animations
- **Modal Entry**: Slide up with scale
- **Buttons**: Lift on hover (-2px translateY)
- **Progress**: Smooth width transition
- **Success**: Scale in animation

---

## Files Modified

1. **kiosk.html** - Complete redesign with new structure
2. **kiosk-styles.css** - New minimalist styling
3. **kiosk-script.js** - Updated flow logic

---

## Differences from Original

| Feature | Original | New (Citrus Tap Style) |
|---------|----------|------------------------|
| **Layout** | Grid with sidebar cart | Single-page flow with modals |
| **Product Display** | Card grid | Modal selection |
| **Cart** | Persistent sidebar | Quantity in modal |
| **Payment** | Single modal | Multi-step flow |
| **Colors** | Dark theme | Light theme with orange |
| **Progress** | None | 4-step animation |
| **Success** | Simple modal | Full-screen celebration |

---

## Testing

The kiosk is fully functional with real Stripe payments! Every purchase will:
- ✅ Process through Stripe API
- ✅ Appear in your Stripe Dashboard
- ✅ Show beautiful animations
- ✅ Reset for next customer

---

## Next Steps

Want to enhance it further? Consider:
- Adding QR/UPI payment integration
- Implementing cash payment flow
- Adding more juice flavors
- Customizing the hero background image
- Adding sound effects

---

**Enjoy your beautiful new vending machine kiosk!** 🍊✨

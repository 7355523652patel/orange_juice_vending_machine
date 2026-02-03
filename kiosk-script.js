// Stripe Configuration
const STRIPE_PUBLISHABLE_KEY = 'pk_test_51SvW8yBLCCeWAIZKop4GgRU1RP5ORJSdxktrcVyzKN9E3b2zIpVrXZmuDVxZk2BrSBKNgKIjRseKpy4NgSoHYEjn0073TwT4Rl';

// Products Data
const products = [
    { id: 1, name: 'Fresh Orange', icon: '🍊', price: 80 },
    { id: 2, name: 'Tropical Mango', icon: '🥭', price: 80 },
    { id: 3, name: 'Golden Apple', icon: '🍎', price: 80 },
    { id: 4, name: 'Mixed Fruit', icon: '🍹', price: 80 }
];

// ============================================
// Kiosk Script for Fresh Juice Vending Machine
// ============================================

// State
let selectedProduct = null;
let quantity = 1;
let stripe;
let elements;
let cardElement;
let arduinoConnected = false;

// Tauri API helper
async function invoke(cmd, args = {}) {
    try {
        if (window.__TAURI__) {
            return await window.__TAURI__.core.invoke(cmd, args);
        }
        return null;
    } catch (error) {
        console.error(`Tauri command ${cmd} failed:`, error);
        return null;
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', function () {
    initializeStripe();
    initializeArduino();
});

function initializeStripe() {
    try {
        stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
        elements = stripe.elements();

        cardElement = elements.create('card', {
            style: {
                base: {
                    color: '#2D3748',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '16px',
                    '::placeholder': {
                        color: '#718096',
                    },
                },
                invalid: {
                    color: '#E53E3E',
                },
            },
        });

        cardElement.mount('#card-element');

        cardElement.on('change', function (event) {
            const displayError = document.getElementById('card-errors');
            if (event.error) {
                displayError.textContent = event.error.message;
            } else {
                displayError.textContent = '';
            }
        });

        // Setup payment form
        document.getElementById('payment-form').addEventListener('submit', handlePayment);
    } catch (error) {
        console.error('Stripe initialization error:', error);
    }
}

// Step 1: Show Product Selection (SKIPPED - Go directly to quantity)
function showProductSelection() {
    // Pre-select Fresh Orange Juice (product 1) - only orange juice available
    selectedProduct = products.find(p => p.id === 1);
    quantity = 1;
    showQuantityModal();
}

function closeProductModal() {
    document.getElementById('product-modal').classList.remove('active');
}

// Step 2: Select Product and Show Quantity
function selectProduct(productId) {
    selectedProduct = products.find(p => p.id === productId);
    quantity = 1;
    closeProductModal();
    showQuantityModal();
}

function showQuantityModal() {
    updateQuantityDisplay();
    document.getElementById('quantity-modal').classList.add('active');
}

function closeQuantityModal() {
    document.getElementById('quantity-modal').classList.remove('active');
}

function increaseQuantity() {
    quantity++;
    updateQuantityDisplay();
}

function decreaseQuantity() {
    if (quantity > 1) {
        quantity--;
        updateQuantityDisplay();
    }
}

function updateQuantityDisplay() {
    document.getElementById('quantity-number').textContent = quantity;
    const total = selectedProduct.price * quantity;
    document.getElementById('quantity-total').textContent = `₹${total}`;
}

// Step 3: Proceed to Payment (Direct PhonePe)
function proceedToPayment() {
    closeQuantityModal();
    // Skip payment method selection, go directly to PhonePe
    handlePhonePePayment();
}

function showPaymentMethodModal() {
    const total = selectedProduct.price * quantity;
    document.getElementById('summary-quantity').textContent = `${quantity} Cup${quantity > 1 ? 's' : ''}`;
    document.getElementById('summary-total').textContent = `₹${total}`;
    document.getElementById('payment-method-modal').classList.add('active');
}

function closePaymentMethodModal() {
    document.getElementById('payment-method-modal').classList.remove('active');
}

function selectPaymentMethod(method) {
    // Remove active class from all
    document.querySelectorAll('.payment-method').forEach(el => {
        el.classList.remove('active');
    });

    // Add active to selected
    event.target.closest('.payment-method').classList.add('active');

    if (method === 'card') {
        closePaymentMethodModal();
        showCardPaymentModal();
    } else if (method === 'upi') {
        closePaymentMethodModal();
        handlePhonePePayment();
    } else if (method === 'cash') {
        alert('Cash payment coming soon!');
    }
}

// Handle PhonePe/UPI Payment
async function handlePhonePePayment() {
    try {
        const total = selectedProduct.price * quantity;
        const orderId = `ORDER${Date.now()}`;

        // Show loading state
        document.body.style.cursor = 'wait';

        // Create PhonePe payment
        const response = await fetch('http://localhost:3000/phonepe/create-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: total,
                orderId: orderId,
                redirectUrl: `http://localhost:3000/kiosk.html?payment=phonepe&orderId=${orderId}`
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create PhonePe payment');
        }

        const data = await response.json();

        // Store transaction ID for status check
        localStorage.setItem('phonepe_transaction_id', data.merchantTransactionId);
        localStorage.setItem('phonepe_order_details', JSON.stringify({
            productName: selectedProduct.name,
            quantity: quantity,
            total: total
        }));

        // Redirect to PhonePe payment page
        window.location.href = data.redirectUrl;

    } catch (error) {
        console.error('PhonePe Payment Error:', error);
        document.body.style.cursor = 'default';
        showFailure(error.message);
    }
}

// Check PhonePe payment status immediately (before DOMContentLoaded)
(function checkPaymentImmediately() {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentType = urlParams.get('payment');
    const orderId = urlParams.get('orderId');

    if (paymentType === 'phonepe' && orderId) {
        console.log('🚀 Immediate check: PhonePe payment detected!', { orderId });
        // Wait for DOM to be ready, then check status
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', checkPhonePePaymentStatus);
        } else {
            checkPhonePePaymentStatus();
        }
    }
})();

// Also check on DOMContentLoaded (backup)
window.addEventListener('DOMContentLoaded', function () {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentType = urlParams.get('payment');
    const orderId = urlParams.get('orderId');

    if (paymentType === 'phonepe' && orderId) {
        console.log('📍 DOMContentLoaded: PhonePe payment detected!', { orderId });
        checkPhonePePaymentStatus();
    }
});

async function checkPhonePePaymentStatus() {
    console.log('🔍 checkPhonePePaymentStatus() called');
    try {
        const merchantTransactionId = localStorage.getItem('phonepe_transaction_id');
        console.log('📦 Transaction ID from localStorage:', merchantTransactionId);

        if (!merchantTransactionId) {
            console.error('❌ No transaction ID found in localStorage');
            throw new Error('Transaction ID not found');
        }



        // Check payment status
        console.log('🌐 Fetching payment status from server...');
        const response = await fetch(`http://localhost:3000/phonepe/check-status/${merchantTransactionId}`);
        const data = await response.json();

        console.log('PhonePe Status:', data);

        // Clear localStorage
        localStorage.removeItem('phonepe_transaction_id');
        const orderDetails = JSON.parse(localStorage.getItem('phonepe_order_details') || '{}');
        localStorage.removeItem('phonepe_order_details');

        // Check if payment was successful
        if (data.data && data.data.code === 'PAYMENT_SUCCESS') {
            // Debug logging
            console.log('💰 Payment successful! Checking Arduino...');
            console.log('🔌 Arduino connected:', arduinoConnected);
            console.log('📦 Order details:', orderDetails);

            // Payment successful - trigger Arduino dispensing
            if (arduinoConnected && orderDetails.productName && orderDetails.quantity) {
                console.log('🤖 Triggering Arduino juice dispensing...');
                dispenseJuiceViaArduino(orderDetails.productName, orderDetails.quantity)
                    .then(success => {
                        if (success) {
                            console.log('✅ Arduino dispensing started');
                        } else {
                            console.warn('⚠️ Arduino dispensing failed');
                        }
                    });
            } else {
                console.warn('⚠️ Arduino dispensing skipped:', {
                    arduinoConnected,
                    hasProductName: !!orderDetails.productName,
                    hasQuantity: !!orderDetails.quantity,
                    orderDetails
                });
            }

            // Show preparing animation
            // The animation will automatically call showSuccess() when it completes
            showPreparingAnimation();
        } else {
            // Payment failed or pending - show failure immediately
            showFailure(data.data?.message || 'Payment was not successful');
        }

        // Clean up URL
        window.history.replaceState({}, document.title, window.location.pathname);

    } catch (error) {
        console.error('Status Check Error:', error);
        showFailure(error.message);
    }
}


// Step 4: Show Card Payment Form
function showCardPaymentModal() {
    document.getElementById('card-payment-modal').classList.add('active');
}

function closeCardPaymentModal() {
    document.getElementById('card-payment-modal').classList.remove('active');
}

// Step 5: Process Payment
async function handlePayment(event) {
    event.preventDefault();

    const payButton = document.getElementById('pay-button');
    const buttonText = payButton.querySelector('.button-text');

    payButton.disabled = true;
    payButton.classList.add('loading');
    buttonText.textContent = 'Processing...';

    try {
        const name = document.getElementById('customer-name').value;
        const email = document.getElementById('customer-email').value;
        const total = selectedProduct.price * quantity;

        // Create payment method
        const { paymentMethod, error } = await stripe.createPaymentMethod({
            type: 'card',
            card: cardElement,
            billing_details: {
                name: name,
                email: email,
            },
        });

        if (error) {
            throw new Error(error.message);
        }

        // Create payment intent
        const response = await fetch('http://localhost:3000/create-payment-intent', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: total,
                description: `${selectedProduct.name} Juice - ${quantity} cup${quantity > 1 ? 's' : ''}`,
                receipt_email: email,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create payment intent');
        }

        const { clientSecret } = await response.json();

        // Confirm payment
        const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(
            clientSecret,
            {
                payment_method: paymentMethod.id,
            }
        );

        if (confirmError) {
            throw new Error(confirmError.message);
        }

        if (paymentIntent.status === 'succeeded') {
            closeCardPaymentModal();
            showPreparingAnimation();
        }

    } catch (error) {
        console.error('Payment error:', error);
        showFailure(error.message);
    } finally {
        payButton.disabled = false;
        payButton.classList.remove('loading');
        buttonText.textContent = 'Pay Now';
    }
}

// Step 6: Show Preparing Animation
function showPreparingAnimation() {
    document.getElementById('preparing-modal').classList.add('active');

    const steps = [
        { id: 1, duration: 2000 },
        { id: 2, duration: 2000 },
        { id: 3, duration: 2000 },
        { id: 4, duration: 2000 }
    ];

    let currentStep = 0;
    let progress = 0;

    function animateStep() {
        if (currentStep < steps.length) {
            // Mark current step as active
            document.getElementById(`step-${steps[currentStep].id}`).classList.add('active');

            // Animate progress
            const stepProgress = 25; // Each step is 25%
            const startProgress = progress;
            const endProgress = progress + stepProgress;
            const duration = steps[currentStep].duration;
            const startTime = Date.now();

            function updateProgress() {
                const elapsed = Date.now() - startTime;
                const percentage = Math.min(elapsed / duration, 1);
                const currentProgress = startProgress + (stepProgress * percentage);

                document.getElementById('progress-fill').style.width = `${currentProgress}%`;
                document.getElementById('progress-percentage').textContent = `${Math.round(currentProgress)}%`;

                if (percentage < 1) {
                    requestAnimationFrame(updateProgress);
                } else {
                    // Mark as completed
                    document.getElementById(`step-${steps[currentStep].id}`).classList.add('completed');
                    progress = endProgress;
                    currentStep++;

                    if (currentStep < steps.length) {
                        setTimeout(animateStep, 200);
                    } else {
                        setTimeout(showSuccess, 500);
                    }
                }
            }

            updateProgress();
        }
    }

    animateStep();
}

function closePreparingModal() {
    document.getElementById('preparing-modal').classList.remove('active');
}

// Step 7: Show Success
function showSuccess() {
    closePreparingModal();
    document.getElementById('success-modal').classList.add('active');

    // Auto-close success modal and reset to home after 5 seconds
    setTimeout(() => {
        closeSuccessModal();
        resetToHome();
    }, 5000);
}

function closeSuccessModal() {
    document.getElementById('success-modal').classList.remove('active');
}

// Step 8: Show Failure
function showFailure(errorMessage) {
    closeCardPaymentModal();
    document.getElementById('failure-message').textContent = errorMessage || 'Something went wrong with your payment';
    document.getElementById('failure-modal').classList.add('active');
}

function closeFailureModal() {
    document.getElementById('failure-modal').classList.remove('active');
}

function retryPayment() {
    closeFailureModal();
    showCardPaymentModal();
}

function cancelPayment() {
    closeFailureModal();
    resetKiosk();
}

// Reset Kiosk
function resetKiosk() {
    closeSuccessModal();

    // Reset state
    selectedProduct = null;
    quantity = 1;

    // Reset form
    document.getElementById('payment-form').reset();
    cardElement.clear();

    // Reset progress
    document.querySelectorAll('.progress-step').forEach(step => {
        step.classList.remove('active', 'completed');
    });
    document.getElementById('progress-fill').style.width = '0%';
    document.getElementById('progress-percentage').textContent = '0%';

    // Show hero section
    document.getElementById('hero-section').style.display = 'flex';
}

// Reset to home screen
function resetToHome() {
    // Close all modals
    closeProductModal();
    closeQuantityModal();
    closePaymentMethodModal();
    closeCardPaymentModal();
    closeSuccessModal();
    closeFailureModal();
    closePreparingModal();

    // Reset selections
    selectedProduct = null;
    quantity = 1;

    // Show hero section
    document.getElementById('hero-section').style.display = 'flex';
}

// Close modals on backdrop click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', function (e) {
        if (e.target === this || e.target.classList.contains('modal-backdrop')) {
            if (this.id === 'product-modal') closeProductModal();
            else if (this.id === 'quantity-modal') closeQuantityModal();
            else if (this.id === 'payment-method-modal') closePaymentMethodModal();
            else if (this.id === 'card-payment-modal') closeCardPaymentModal();
            else if (this.id === 'success-modal') closeSuccessModal();
            else if (this.id === 'failure-modal') closeFailureModal();
        }
    });
});

// IMPORTANT: Replace with your actual Stripe Publishable Test Key
// Get it from: https://dashboard.stripe.com/test/apikeys
const STRIPE_PUBLISHABLE_KEY = 'pk_test_51SvW8yBLCCeWAIZKop4GgRU1RP5ORJSdxktrcVyzKN9E3b2zIpVrXZmuDVxZk2BrSBKNgKIjRseKpy4NgSoHYEjn0073TwT4Rl';

// Initialize Stripe
let stripe;
let elements;
let cardElement;

// Initialize the payment form
document.addEventListener('DOMContentLoaded', function () {
    initializeStripe();
    setupEventListeners();
});

function initializeStripe() {
    try {
        stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
        elements = stripe.elements();

        // Create card element with custom styling
        cardElement = elements.create('card', {
            style: {
                base: {
                    color: '#F1F5F9',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '16px',
                    '::placeholder': {
                        color: '#94A3B8',
                    },
                    iconColor: '#94A3B8',
                },
                invalid: {
                    color: '#EF4444',
                    iconColor: '#EF4444',
                },
            },
        });

        cardElement.mount('#card-element');

        // Handle real-time validation errors
        cardElement.on('change', function (event) {
            const displayError = document.getElementById('card-errors');
            if (event.error) {
                displayError.textContent = event.error.message;
            } else {
                displayError.textContent = '';
            }
        });
    } catch (error) {
        console.error('Stripe initialization error:', error);
        showNotification('Please add your Stripe publishable key in script.js', 'error');
    }
}

function setupEventListeners() {
    const form = document.getElementById('payment-form');
    form.addEventListener('submit', handleSubmit);
}

async function handleSubmit(event) {
    event.preventDefault();

    const submitButton = document.getElementById('submit-button');
    const buttonText = submitButton.querySelector('.button-text');

    // Disable button and show loading state
    submitButton.disabled = true;
    submitButton.classList.add('loading');
    buttonText.textContent = 'Processing...';

    try {
        // Get form data
        const amount = document.getElementById('amount').value;
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;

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

        // Process payment through backend server
        await processPaymentWithBackend(paymentMethod, amount, name, email);

    } catch (error) {
        console.error('Payment error:', error);
        showModal(
            'error',
            'Payment Failed',
            error.message || 'An error occurred while processing your payment.',
            null
        );

        // Add to transaction history
        addTransaction({
            amount: document.getElementById('amount').value,
            status: 'failed',
            error: error.message,
            timestamp: new Date(),
        });
    } finally {
        // Reset button state
        submitButton.disabled = false;
        submitButton.classList.remove('loading');
        buttonText.textContent = 'Process Payment';
    }
}

async function processPaymentWithBackend(paymentMethod, amount, name, email) {
    try {
        // Step 1: Create Payment Intent on the backend
        const response = await fetch('http://localhost:3000/create-payment-intent', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: parseFloat(amount),
                description: `Payment from ${name}`,
                receipt_email: email,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create payment intent');
        }

        const { clientSecret, paymentIntentId } = await response.json();

        // Step 2: Confirm the payment with Stripe
        const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(
            clientSecret,
            {
                payment_method: paymentMethod.id,
            }
        );

        if (confirmError) {
            throw new Error(confirmError.message);
        }

        // Step 3: Payment successful!
        if (paymentIntent.status === 'succeeded') {
            // Show success modal
            showModal(
                'success',
                'Payment Successful!',
                'Your payment has been processed and recorded in Stripe.',
                {
                    'Payment Intent': paymentIntent.id,
                    'Amount': `$${parseFloat(amount).toFixed(2)}`,
                    'Card': `•••• ${paymentMethod.card.last4}`,
                    'Email': email,
                    'Status': 'Succeeded',
                }
            );

            // Add to transaction history
            addTransaction({
                amount: amount,
                status: 'success',
                paymentIntentId: paymentIntent.id,
                cardLast4: paymentMethod.card.last4,
                cardBrand: paymentMethod.card.brand,
                email: email,
                timestamp: new Date(),
            });

            // Reset form
            document.getElementById('payment-form').reset();
            cardElement.clear();
        }

    } catch (error) {
        console.error('Payment processing error:', error);
        throw error; // Re-throw to be caught by handleSubmit
    }
}

function showModal(type, title, message, details) {
    const modal = document.getElementById('result-modal');
    const modalIcon = document.getElementById('modal-icon');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const modalDetails = document.getElementById('modal-details');

    // Set icon
    modalIcon.className = `modal-icon ${type}`;
    modalIcon.textContent = type === 'success' ? '✓' : '✕';

    // Set content
    modalTitle.textContent = title;
    modalMessage.textContent = message;

    // Set details
    if (details) {
        modalDetails.innerHTML = Object.entries(details)
            .map(([key, value]) => `
                <div>
                    <strong>${key}:</strong>
                    <span>${value}</span>
                </div>
            `).join('');
        modalDetails.style.display = 'block';
    } else {
        modalDetails.style.display = 'none';
    }

    // Show modal
    modal.classList.add('active');
}

function closeModal() {
    const modal = document.getElementById('result-modal');
    modal.classList.remove('active');
}

function addTransaction(transaction) {
    const historyContainer = document.getElementById('transaction-history');

    // Remove empty state if it exists
    const emptyState = historyContainer.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }

    // Create transaction item
    const transactionItem = document.createElement('div');
    transactionItem.className = 'transaction-item';

    const statusClass = transaction.status === 'success' ? 'success' : 'failed';
    const statusText = transaction.status === 'success' ? 'Success' : 'Failed';
    const cardInfo = transaction.cardBrand ?
        `${transaction.cardBrand.charAt(0).toUpperCase() + transaction.cardBrand.slice(1)} •••• ${transaction.cardLast4}` :
        'Card';

    transactionItem.innerHTML = `
        <div class="transaction-header">
            <div class="transaction-amount">$${parseFloat(transaction.amount).toFixed(2)}</div>
            <div class="transaction-status ${statusClass}">${statusText}</div>
        </div>
        <div class="transaction-details">
            ${transaction.status === 'success' ? cardInfo : transaction.error}
        </div>
        <div class="transaction-details">
            ${transaction.timestamp.toLocaleString()}
        </div>
        ${transaction.paymentIntentId ? `<div class="transaction-id">Payment Intent: ${transaction.paymentIntentId}</div>` : ''}
    `;

    // Add to top of history
    historyContainer.insertBefore(transactionItem, historyContainer.firstChild);
}

function copyCard(cardNumber) {
    navigator.clipboard.writeText(cardNumber).then(() => {
        showNotification('Card number copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Failed to copy:', err);
        showNotification('Failed to copy card number', 'error');
    });
}

function showNotification(message, type) {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 2rem;
        right: 2rem;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? 'rgba(16, 185, 129, 0.9)' : 'rgba(239, 68, 68, 0.9)'};
        color: white;
        border-radius: 0.75rem;
        font-weight: 600;
        z-index: 10000;
        animation: slideInRight 0.3s ease;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            opacity: 0;
            transform: translateX(100px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }
    
    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(100px);
        }
    }
`;
document.head.appendChild(style);

// Close modal when clicking outside
document.getElementById('result-modal').addEventListener('click', function (e) {
    if (e.target === this) {
        closeModal();
    }
});

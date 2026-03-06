# Payment API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/payment
```

## Authentication

**All Endpoints Require Authentication (except webhook)**

Include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## Payment Gateway

**Razorpay** is used as the payment gateway.

### Environment Variables Required

Add these to your `.env` file:

```env
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret (optional, for webhook verification)
```

---

## Payment Flow

### For Orders (Cart Checkout):

1. Create order via `/api/orders/checkout/cart` or `/api/cart/checkout`
2. Create Razorpay order via `/api/payment/create-order`
3. Frontend: Process Razorpay payment using Razorpay SDK
4. Verify payment via `/api/payment/verify/order/:orderId`

### For Rentals:

1. Create rental via `/api/rental`
2. Checkout rental via `/api/rental/checkout` (add address)
3. Create order via `/api/orders/checkout/rental`
4. Create Razorpay order via `/api/payment/create-order`
5. Frontend: Process Razorpay payment using Razorpay SDK
6. Verify payment via `/api/payment/verify/rental/:rentalId`

---

## 1. CREATE PAYMENT ORDER

Creates a Razorpay order for payment processing.

### Request

```bash
curl -X POST 'http://localhost:1010/api/payment/create-order' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "type": "order",
    "id": "507f1f77bcf86cd799439020",
    "amount": 199.98
  }'
```

### Request Body Fields

- `type` (String, required) - Type: `"order"` or `"rental"`
- `id` (ObjectId, required) - Order ID or Rental ID
- `amount` (Number, required) - Amount in rupees (will be converted to paise)

### Response (200 OK)

```json
{
  "razorpay_order_id": "order_ABC123XYZ",
  "amount": 199.98,
  "currency": "INR",
  "key": "rzp_test_1234567890"
}
```

**Note:** 
- `key` is the Razorpay Key ID needed for frontend integration
- Amount is in rupees (Razorpay will convert to paise internally)
- Use `razorpay_order_id` in Razorpay checkout

### Example for Rental

```bash
curl -X POST 'http://localhost:1010/api/payment/create-order' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "type": "rental",
    "id": "507f1f77bcf86cd799439022",
    "amount": 500.00
  }'
```

---

## 2. VERIFY PAYMENT FOR ORDER

Verifies Razorpay payment signature and updates order status.

### Request

```bash
curl -X POST 'http://localhost:1010/api/payment/verify/order/507f1f77bcf86cd799439020' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "razorpay_order_id": "order_ABC123XYZ",
    "razorpay_payment_id": "pay_XYZ789ABC",
    "razorpay_signature": "signature_hash_here"
  }'
```

### Request Body Fields

- `razorpay_order_id` (String, required) - Razorpay order ID
- `razorpay_payment_id` (String, required) - Razorpay payment ID
- `razorpay_signature` (String, required) - Razorpay payment signature

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439020",
  "order_id": "ORDABC123XYZ",
  "order_status": "CONFIRMED",
  "payment_status": "PAID",
  "payment_method": "razorpay",
  "payment_transaction_id": "pay_XYZ789ABC",
  "payment_date": "2024-01-01T00:00:00.000Z",
  "payment_amount": 199.98,
  ...
}
```

**Note:**
- Payment signature is verified before updating order
- Order status changes from `PENDING` to `CONFIRMED`
- Payment status changes from `PENDING` to `PAID`
- Product quantities are automatically updated for purchase orders

---

## 3. VERIFY PAYMENT FOR RENTAL

Verifies Razorpay payment signature and activates rental.

### Request

```bash
curl -X POST 'http://localhost:1010/api/payment/verify/rental/507f1f77bcf86cd799439022' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "razorpay_order_id": "order_ABC123XYZ",
    "razorpay_payment_id": "pay_XYZ789ABC",
    "razorpay_signature": "signature_hash_here"
  }'
```

### Request Body Fields

- `razorpay_order_id` (String, required) - Razorpay order ID
- `razorpay_payment_id` (String, required) - Razorpay payment ID
- `razorpay_signature` (String, required) - Razorpay payment signature

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439022",
  "rental_status": "ACTIVE",
  "payment_status": "PAID",
  "payment_method": "razorpay",
  "payment_transaction_id": "pay_XYZ789ABC",
  "payment_date": "2024-01-01T00:00:00.000Z",
  "payment_amount": 500.00,
  "rental_activated_date": "2024-01-01T00:00:00.000Z",
  ...
}
```

**Note:**
- Payment signature is verified before activating rental
- Rental status changes from `PENDING_PAYMENT` to `ACTIVE`
- Payment status changes from `PENDING` to `PAID`
- Product `rented_quantity` is automatically incremented

---

## 4. RAZORPAY WEBHOOK HANDLER

Handles Razorpay webhook events for payment status updates.

### Request

```bash
curl -X POST 'http://localhost:1010/api/payment/webhook' \
  -H 'Content-Type: application/json' \
  -H 'X-Razorpay-Signature: webhook_signature_here' \
  --data-raw '{
    "event": "payment.captured",
    "payload": {
      "payment": {
        "entity": {
          "id": "pay_XYZ789ABC",
          "status": "captured",
          "amount": 19998,
          "currency": "INR"
        }
      }
    }
  }'
```

### Webhook Events Supported

- `payment.captured` - Payment successfully captured
- `payment.failed` - Payment failed

**Note:** Webhook signature is verified if `RAZORPAY_WEBHOOK_SECRET` is configured.

### Response (200 OK)

```json
{
  "status": "success"
}
```

---

## Error Responses

### 400 Bad Request (Missing Fields)

```json
{
  "error": "type, id, and amount are required"
}
```

### 400 Bad Request (Invalid Type)

```json
{
  "error": "type must be 'order' or 'rental'"
}
```

### 400 Bad Request (Invalid Signature)

```json
{
  "error": "Invalid payment signature"
}
```

### 404 Not Found

```json
{
  "error": "Order not found"
}
```

or

```json
{
  "error": "Rental not found"
}
```

### 500 Internal Server Error (Razorpay Not Configured)

```json
{
  "error": "Razorpay credentials not configured"
}
```

---

## Frontend Integration Guide

### Step 1: Install Razorpay SDK

```bash
npm install razorpay
# OR
yarn add razorpay
```

### Step 2: Create Payment Order

```javascript
// After creating order/rental, create Razorpay order
const response = await fetch('http://localhost:1010/api/payment/create-order', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    type: 'order', // or 'rental'
    id: orderId, // or rentalId
    amount: totalAmount
  })
});

const { razorpay_order_id, key } = await response.json();
```

### Step 3: Initialize Razorpay Checkout

```javascript
const options = {
  key: key, // Razorpay Key ID from response
  amount: amount * 100, // Amount in paise
  currency: 'INR',
  name: 'Your Company Name',
  description: 'Order Payment',
  order_id: razorpay_order_id,
  handler: function (response) {
    // Payment successful
    verifyPayment(response);
  },
  prefill: {
    name: user.name,
    email: user.email,
    contact: user.phone
  },
  theme: {
    color: '#3399cc'
  }
};

const razorpay = new Razorpay(options);
razorpay.open();
```

### Step 4: Verify Payment

```javascript
async function verifyPayment(razorpayResponse) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = razorpayResponse;
  
  const response = await fetch(
    `http://localhost:1010/api/payment/verify/order/${orderId}`, // or verify/rental/${rentalId}
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      })
    }
  );
  
  const order = await response.json();
  // Payment verified, order/rental updated
  console.log('Payment successful:', order);
}
```

---

## Quick Reference

### Create Payment Order

```bash
curl -X POST 'http://localhost:1010/api/payment/create-order' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"type":"order","id":"ORDER_ID","amount":199.98}'
```

### Verify Order Payment

```bash
curl -X POST 'http://localhost:1010/api/payment/verify/order/ORDER_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"razorpay_order_id":"order_ABC","razorpay_payment_id":"pay_XYZ","razorpay_signature":"signature"}'
```

### Verify Rental Payment

```bash
curl -X POST 'http://localhost:1010/api/payment/verify/rental/RENTAL_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"razorpay_order_id":"order_ABC","razorpay_payment_id":"pay_XYZ","razorpay_signature":"signature"}'
```

---

## Field Notes

### Payment Signature Verification

The payment signature is verified using HMAC SHA256:

```
signature = HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
```

This ensures the payment response is authentic and hasn't been tampered with.

### Amount Conversion

- Frontend sends amount in **rupees**
- Backend converts to **paise** (multiply by 100) for Razorpay
- Razorpay processes payment in paise
- Response amounts are in rupees

### Payment Status Flow

1. `PENDING` - Payment not yet processed
2. `PAID` - Payment successful (after verification)
3. `FAILED` - Payment failed
4. `REFUNDED` - Payment refunded
5. `PARTIALLY_REFUNDED` - Partial refund processed

### Security Notes

- Always verify payment signature on backend
- Never trust frontend payment status alone
- Use webhooks for reliable payment status updates
- Store payment transaction IDs for reconciliation
- Keep Razorpay credentials secure in environment variables

---

## Testing

### Test Mode

Use Razorpay test credentials:
- Key ID: `rzp_test_...`
- Key Secret: `...`

### Test Cards

Razorpay provides test cards for testing:
- Success: `4111 1111 1111 1111`
- Failure: `4000 0000 0000 0002`

See Razorpay documentation for complete test card list.


# Order API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/orders
```

## Authentication

**All Endpoints Require Authentication**

Include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## Field Reference

### Order Types

- `PURCHASE` - Order created from cart items
- `RENTAL` - Order created from rental

### Order Status Flow

- `PENDING` - Order created, awaiting payment
- `CONFIRMED` - Payment successful, order confirmed
- `PROCESSING` - Order being processed
- `SHIPPED` - Order shipped
- `DELIVERED` - Order delivered
- `CANCELLED` - Order cancelled
- `REFUNDED` - Order refunded

### Payment Status

- `PENDING` - Payment not yet processed
- `PAID` - Payment successful
- `FAILED` - Payment failed
- `REFUNDED` - Payment refunded
- `PARTIALLY_REFUNDED` - Partial refund processed

---

## 1. GET ALL USER ORDERS

### Request

```bash
curl -X GET 'http://localhost:1010/api/orders' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Request with Filters

```bash
# Filter by order status
curl -X GET 'http://localhost:1010/api/orders?order_status=CONFIRMED' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'

# Filter by order type
curl -X GET 'http://localhost:1010/api/orders?order_type=PURCHASE' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'

# Filter by payment status
curl -X GET 'http://localhost:1010/api/orders?payment_status=PAID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'

# Multiple filters
curl -X GET 'http://localhost:1010/api/orders?order_status=CONFIRMED&order_type=PURCHASE&payment_status=PAID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439020",
    "order_id": "ORDABC123XYZ",
    "user_id": "507f1f77bcf86cd799439012",
    "order_type": "PURCHASE",
    "order_status": "CONFIRMED",
    "order_items": [
      {
        "product_id": {
          "_id": "507f1f77bcf86cd799439013",
          "name": "Sample Product",
          "price": 99.99
        },
        "product_name": "Sample Product",
        "quantity": 2,
        "price": 99.99,
        "size": "medium",
        "color": "#FF0000",
        "subtotal": 199.98
      }
    ],
    "shipping_address_id": {
      "_id": "507f1f77bcf86cd799439011",
      "full_name": "John Doe",
      "phone": "1234567890",
      "address_line1": "123 Main Street",
      "city": "Mumbai",
      "state": "Maharashtra",
      "postal_code": "400001",
      "country": "India"
    },
    "subtotal": 199.98,
    "tax": 0,
    "shipping_charges": 0,
    "discount": 0,
    "total_amount": 199.98,
    "payment_status": "PAID",
    "payment_method": "razorpay",
    "payment_transaction_id": "pay_ABC123",
    "payment_date": "2024-01-01T00:00:00.000Z",
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_date": "2024-01-01T00:00:00.000Z"
  },
  {
    "_id": "507f1f77bcf86cd799439021",
    "order_id": "ORDXYZ789ABC",
    "user_id": "507f1f77bcf86cd799439012",
    "order_type": "RENTAL",
    "order_status": "CONFIRMED",
    "rental_id": {
      "_id": "507f1f77bcf86cd799439022",
      "product_id": {
        "_id": "507f1f77bcf86cd799439014",
        "name": "Rental Product"
      },
      "rental_start_date": "2024-01-05T00:00:00.000Z",
      "rental_end_date": "2024-01-10T00:00:00.000Z",
      "total_amount": 500.0
    },
    "shipping_address_id": {
      "_id": "507f1f77bcf86cd799439011",
      "full_name": "John Doe",
      "phone": "1234567890",
      "address_line1": "123 Main Street",
      "city": "Mumbai",
      "state": "Maharashtra",
      "postal_code": "400001",
      "country": "India"
    },
    "subtotal": 500.0,
    "tax": 0,
    "shipping_charges": 0,
    "discount": 0,
    "total_amount": 500.0,
    "payment_status": "PAID",
    "payment_method": "razorpay",
    "created_date": "2024-01-01T00:00:00.000Z"
  }
]
```

---

## 2. GET ORDER BY ID

### Request

```bash
curl -X GET 'http://localhost:1010/api/orders/507f1f77bcf86cd799439020' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
{
  "_id": "507f1f77bcf86cd799439020",
  "order_id": "ORDABC123XYZ",
  "user_id": {
    "_id": "507f1f77bcf86cd799439012",
    "user_id": "USR123",
    "firstname": "John",
    "lastname": "Doe",
    "email": "john@example.com",
    "username": "johndoe"
  },
  "order_type": "PURCHASE",
  "order_status": "CONFIRMED",
  "order_items": [
    {
      "product_id": {
        "_id": "507f1f77bcf86cd799439013",
        "name": "Sample Product",
        "price": 99.99
      },
      "product_name": "Sample Product",
      "quantity": 2,
      "price": 99.99,
      "size": "medium",
      "color": "#FF0000",
      "subtotal": 199.98
    }
  ],
  "shipping_address_id": {
    "_id": "507f1f77bcf86cd799439011",
    "full_name": "John Doe",
    "phone": "1234567890",
    "address_line1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "country": "India"
  },
  "subtotal": 199.98,
  "tax": 0,
  "shipping_charges": 0,
  "discount": 0,
  "total_amount": 199.98,
  "payment_status": "PAID",
  "payment_method": "razorpay",
  "payment_transaction_id": "pay_ABC123",
  "payment_date": "2024-01-01T00:00:00.000Z",
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

---

## 3. CREATE ORDER FROM CART (Checkout)

### Request

```bash
curl -X POST 'http://localhost:1010/api/orders/checkout/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "shipping_address_id": "507f1f77bcf86cd799439011",
    "payment_method": "razorpay"
  }'
```

### Request Body Fields

- `shipping_address_id` (ObjectId, required) - User's address ID
- `payment_method` (String, optional) - Payment method (e.g., "razorpay")

### Response (201 Created)

```json
{
  "_id": "507f1f77bcf86cd799439020",
  "order_id": "ORDABC123XYZ",
  "user_id": "507f1f77bcf86cd799439012",
  "order_type": "PURCHASE",
  "order_status": "PENDING",
  "order_items": [
    {
      "product_id": "507f1f77bcf86cd799439013",
      "product_name": "Sample Product",
      "quantity": 2,
      "price": 99.99,
      "size": "medium",
      "color": "#FF0000",
      "subtotal": 199.98
    }
  ],
  "shipping_address_id": {
    "_id": "507f1f77bcf86cd799439011",
    "full_name": "John Doe",
    "phone": "1234567890",
    "address_line1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "country": "India"
  },
  "subtotal": 199.98,
  "tax": 0,
  "shipping_charges": 0,
  "discount": 0,
  "total_amount": 199.98,
  "payment_status": "PENDING",
  "payment_method": "razorpay",
  "created_date": "2024-01-01T00:00:00.000Z"
}
```

**Note:**

- Cart is automatically cleared after order creation
- Order status is `PENDING` until payment is confirmed
- Use this order to proceed with payment (see Payment API)

---

## 4. CREATE ORDER FROM RENTAL (Checkout)

### Request

```bash
curl -X POST 'http://localhost:1010/api/orders/checkout/rental' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "rental_id": "507f1f77bcf86cd799439022",
    "shipping_address_id": "507f1f77bcf86cd799439011",
    "payment_method": "razorpay"
  }'
```

### Request Body Fields

- `rental_id` (ObjectId, required) - Rental ID
- `shipping_address_id` (ObjectId, required) - User's address ID
- `payment_method` (String, optional) - Payment method (e.g., "razorpay")

### Response (201 Created)

```json
{
  "_id": "507f1f77bcf86cd799439021",
  "order_id": "ORDXYZ789ABC",
  "user_id": "507f1f77bcf86cd799439012",
  "order_type": "RENTAL",
  "order_status": "PENDING",
  "rental_id": {
    "_id": "507f1f77bcf86cd799439022",
    "product_id": {
      "_id": "507f1f77bcf86cd799439014",
      "name": "Rental Product"
    },
    "rental_start_date": "2024-01-05T00:00:00.000Z",
    "rental_end_date": "2024-01-10T00:00:00.000Z",
    "total_amount": 500.0
  },
  "shipping_address_id": {
    "_id": "507f1f77bcf86cd799439011",
    "full_name": "John Doe",
    "phone": "1234567890",
    "address_line1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "country": "India"
  },
  "subtotal": 500.0,
  "tax": 0,
  "shipping_charges": 0,
  "discount": 0,
  "total_amount": 500.0,
  "payment_status": "PENDING",
  "payment_method": "razorpay",
  "created_date": "2024-01-01T00:00:00.000Z"
}
```

**Note:**

- Rental address is updated with the provided `shipping_address_id`
- Order status is `PENDING` until payment is confirmed
- Use this order to proceed with payment (see Payment API)

---

## 5. CANCEL ORDER

### Request

```bash
curl -X PUT 'http://localhost:1010/api/orders/507f1f77bcf86cd799439020/cancel' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "reason": "Changed my mind"
  }'
```

### Request Body Fields

- `reason` (String, optional) - Cancellation reason

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439020",
  "order_id": "ORDABC123XYZ",
  "order_status": "CANCELLED",
  "cancelled_date": "2024-01-02T00:00:00.000Z",
  "cancellation_reason": "Changed my mind",
  ...
}
```

**Note:** Only users can cancel their own orders. Admin can update order status separately.

---

## Error Responses

### 400 Bad Request (Missing Fields)

```json
{
  "error": "shipping_address_id is required"
}
```

### 400 Bad Request (Empty Cart)

```json
{
  "error": "Cart is empty"
}
```

### 400 Bad Request (Product Unavailable)

```json
{
  "error": "Product Sample Product is no longer available"
}
```

### 400 Bad Request (Insufficient Quantity)

```json
{
  "error": "Insufficient quantity for product Sample Product"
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
  "error": "Shipping address not found"
}
```

### 401 Unauthorized

```json
{
  "error": "Invalid or expired token"
}
```

or

```json
{
  "error": "Unauthorized"
}
```

---

## Quick Reference

### Get All Orders

```bash
curl -X GET 'http://localhost:1010/api/orders' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Get Orders by Status

```bash
curl -X GET 'http://localhost:1010/api/orders?order_status=CONFIRMED' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Get Order by ID

```bash
curl -X GET 'http://localhost:1010/api/orders/ORDER_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Checkout Cart (Create Purchase Order)

```bash
curl -X POST 'http://localhost:1010/api/orders/checkout/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"shipping_address_id":"ADDRESS_ID","payment_method":"razorpay"}'
```

### Checkout Rental (Create Rental Order)

```bash
curl -X POST 'http://localhost:1010/api/orders/checkout/rental' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"rental_id":"RENTAL_ID","shipping_address_id":"ADDRESS_ID","payment_method":"razorpay"}'
```

### Cancel Order

```bash
curl -X PUT 'http://localhost:1010/api/orders/ORDER_ID/cancel' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"reason":"Cancellation reason"}'
```

---

## Field Notes

### order_id

- Auto-generated unique identifier
- Format: `ORD` + timestamp + random string
- Example: `ORDABC123XYZ`
- Used for order tracking and customer reference

### order_type

- `PURCHASE` - Order from cart items
- `RENTAL` - Order from rental

### order_status

- `PENDING` - Order created, awaiting payment
- `CONFIRMED` - Payment successful, order confirmed
- `PROCESSING` - Order being prepared
- `SHIPPED` - Order shipped (includes `shipped_date`)
- `DELIVERED` - Order delivered (includes `delivered_date`)
- `CANCELLED` - Order cancelled (includes `cancelled_date` and `cancellation_reason`)
- `REFUNDED` - Order refunded

### Pricing Breakdown

- `subtotal` - Sum of all order items (or rental amount)
- `tax` - Tax amount (currently 0 - fixed rate, no tax)
- `shipping_charges` - Shipping charges (configurable)
- `discount` - Discount amount (for future coupon integration)
- `total_amount` - Final amount: `subtotal + tax + shipping_charges - discount`

### order_items (for PURCHASE orders)

- Array of items with product details
- Contains snapshot of product name and price at time of order
- Includes quantity, size, color, and subtotal per item

### rental_id (for RENTAL orders)

- Reference to the rental record
- Contains rental details including dates and product

### Payment Flow

1. Create order (checkout) → Order status: `PENDING`, Payment status: `PENDING`
2. Process payment → Order status: `CONFIRMED`, Payment status: `PAID`
3. Order processing → Order status: `PROCESSING`
4. Ship order → Order status: `SHIPPED`
5. Deliver order → Order status: `DELIVERED`

---

## Integration Flow

### Cart Checkout Flow:

```
1. User adds items to cart
2. User selects shipping address
3. POST /api/cart/checkout { shipping_address_id, payment_method }
   → Creates order, clears cart
4. POST /api/payment/create-order { type: "order", id: order._id, amount: order.total_amount }
   → Returns Razorpay order details
5. Frontend: Process Razorpay payment
6. POST /api/payment/verify/order/:orderId { razorpay_order_id, razorpay_payment_id, razorpay_signature }
   → Verifies payment, updates order status to CONFIRMED
```

### Rental Checkout Flow:

```
1. User creates rental (POST /api/rental)
2. User selects shipping address
3. POST /api/rental/checkout { rental_id, shipping_address_id }
   → Updates rental with address
4. POST /api/orders/checkout/rental { rental_id, shipping_address_id, payment_method }
   → Creates rental order
5. POST /api/payment/create-order { type: "rental", id: rental_id, amount: rental.total_amount }
   → Returns Razorpay order details
6. Frontend: Process Razorpay payment
7. POST /api/payment/verify/rental/:rentalId { razorpay_order_id, razorpay_payment_id, razorpay_signature }
   → Verifies payment, activates rental, updates order status
```

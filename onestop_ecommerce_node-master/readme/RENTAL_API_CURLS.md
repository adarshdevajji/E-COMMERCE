# Rental API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/rentalss
```

**Note:** The base URL is `/api/rentals` (plural).

## Authentication

**All endpoints require authentication.** Include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## Field Reference

### Mandatory Fields (for CREATE RENTAL)

- `product_id` (ObjectId) - Product ID to rent
- `rental_start_date` (Date/ISO String) - Rental start date
- `rental_end_date` (Date/ISO String) - Rental end date

### Optional Fields

- `size` (String) - Product size variant (e.g., "small", "medium", "large")
- `color` (String) - Product color variant (e.g., "#FF0000")

### Notes

- Product must have `is_support_for_rental: true`
- Product must have available units (`quantity - rented_quantity > 0`)
- Rental dates must be valid (end date after start date, start date not in past)
- User cannot have duplicate active rentals for same product (same size/color)
- Rental amount is calculated automatically based on product rental_price or price
- Currently, rental is auto-activated (payment skipped). In future, payment confirmation will be required.

---

## 1. GET USER'S RENTALS

Get all rentals for the authenticated user. Optionally filter by status.

**Results are sorted by newest first** (created_date descending)

### Request

```bash
curl -X GET 'http://localhost:1010/api/rentals' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Request with Status Filter

```bash
curl -X GET 'http://localhost:1010/api/rentals?status=ACTIVE' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Available Status Values

- `PENDING_PAYMENT` - Rental created, waiting for payment
- `ACTIVE` - Rental active (payment confirmed)
- `PARTIALLY_RETURNED` - Some items returned, some still active
- `COMPLETED` - All items returned, rental completed
- `CANCELLED` - Rental cancelled
- `PAYMENT_FAILED` - Payment attempt failed

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "created_by": {
      "_id": "507f1f77bcf86cd799439012",
      "user_id": "USR123",
      "firstname": "John",
      "lastname": "Doe",
      "email": "john@example.com",
      "username": "johndoe"
    },
    "rental_items": [
      {
        "rental_item_id": "unique-uuid-1",
        "product_id": {
          "_id": "507f1f77bcf86cd799439013",
          "product_id": "PROD123",
          "name": "Laptop Computer",
          "price": 999.99,
          "rental_price": 50.0,
          "security_deposit": 500.0,
          "quantity": 5,
          "rented_quantity": 2,
          "is_support_for_rental": true
        },
        "quantity": 1,
        "size": "large",
        "color": "#FF0000",
        "rental_price": 300.0,
        "security_deposit": 500.0,
        "return_status": "NOT_RETURNED"
      }
    ],
    "rental_start_date": "2024-01-15T00:00:00.000Z",
    "rental_end_date": "2024-01-20T00:00:00.000Z",
    "rental_status": "ACTIVE",
    "rental_days": 6,
    "total_rental_amount": 300.0,
    "total_security_deposit": 500.0,
    "total_amount": 800.0,
    "payment_status": "PAID",
    "payment_date": "2024-01-10T00:00:00.000Z",
    "rental_activated_date": "2024-01-10T00:00:00.000Z",
    "security_deposit_refund_status": "NONE",
    "created_date": "2024-01-10T00:00:00.000Z",
    "updated_date": "2024-01-10T00:00:00.000Z"
  }
]
```

---

## 2. GET RENTAL BY ID

Get details of a specific rental.

### Request

```bash
curl -X GET 'http://localhost:1010/api/rentals/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

Same structure as rental item in GET all rentals response.

---

## 3. CREATE RENTAL (Single Product - Backward Compatibility)

Create a new rental for a single product. The rental will be in PENDING_PAYMENT status until payment is confirmed.

**Note:** For multiple products, use the "Create Rental from Cart" endpoint below.

### Minimal Request (Only Mandatory Fields)

```bash
curl -X POST 'http://localhost:1010/api/rentals' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "product_id": "507f1f77bcf86cd799439013",
    "rental_start_date": "2024-01-15",
    "rental_end_date": "2024-01-20"
  }'
```

### Full Request (With Size and Color)

```bash
curl -X POST 'http://localhost:1010/api/rentals' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "product_id": "507f1f77bcf86cd799439013",
    "rental_start_date": "2024-01-15",
    "rental_end_date": "2024-01-20",
    "size": "large",
    "color": "#FF0000"
  }'
```

---

## 3A. CREATE RENTAL FROM CART (Multiple Products)

Create a rental from cart items. This allows renting multiple products in one transaction.

### Request

```bash
curl -X POST 'http://localhost:1010/api/rentals/from-cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "rental_start_date": "2024-01-15",
    "rental_end_date": "2024-01-20",
    "cart_item_ids": ["507f1f77bcf86cd799439014", "507f1f77bcf86cd799439015"]
  }'
```

### Request Body

- `rental_start_date` (Date/String, required) - Rental start date
- `rental_end_date` (Date/String, required) - Rental end date
- `cart_item_ids` (Array, optional) - Array of cart item IDs to rent. If not provided, all rental products from cart will be used

### Behavior

- Only products with `is_support_for_rental: true` in cart will be considered
- Selected cart items are automatically removed from cart after rental creation
- Payment amount includes both rental amount and security deposit
- Rental status starts as `PENDING_PAYMENT`

### Response (201 Created)

```json
{
  "message": "Rental created successfully",
  "success": true,
  "rental": {
    "_id": "507f1f77bcf86cd799439011",
    "created_by": {
      "_id": "507f1f77bcf86cd799439012",
      "user_id": "USR123",
      "firstname": "John",
      "lastname": "Doe"
    },
    "rental_items": [
      {
        "rental_item_id": "unique-uuid-1",
        "product_id": {
          "_id": "507f1f77bcf86cd799439013",
          "product_id": "PROD123",
          "name": "Laptop Computer",
          "rental_price": 50.0,
          "security_deposit": 500.0
        },
        "quantity": 1,
        "size": "large",
        "color": "#FF0000",
        "rental_price": 300.0,
        "security_deposit": 500.0,
        "return_status": "NOT_RETURNED"
      }
    ],
    "rental_start_date": "2024-01-15T00:00:00.000Z",
    "rental_end_date": "2024-01-20T00:00:00.000Z",
    "rental_status": "PENDING_PAYMENT",
    "rental_days": 6,
    "total_rental_amount": 300.0,
    "total_security_deposit": 500.0,
    "total_amount": 800.0,
    "payment_status": "PENDING",
    "created_date": "2024-01-10T00:00:00.000Z",
    "updated_date": "2024-01-10T00:00:00.000Z"
  }
}
```

### Behavior

- **Product Validation**: Checks if product supports rental and has available units
- **Date Validation**: Validates that end date is after start date and start date is not in past
- **Duplicate Prevention**: Prevents user from having multiple active rentals for same product (same size/color)
- **Auto-Activation**: Currently auto-activates rental (payment skipped). In future, will require payment confirmation.
- **Product Update**: Increments product `rented_quantity` and updates status to "RENTED" if all units are rented

---

## 4. RETURN RENTAL

Return rental items. You can return all items or specific items.

### Request Options

**Option 1: Return All Items**

```bash
curl -X PUT 'http://localhost:1010/api/rentals/507f1f77bcf86cd799439011/return' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "return_all": true
  }'
```

**Option 2: Return Specific Items**

```bash
curl -X PUT 'http://localhost:1010/api/rentals/507f1f77bcf86cd799439011/return' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "rental_item_ids": ["unique-uuid-1", "unique-uuid-2"]
  }'
```

### Request Body

- `return_all` (Boolean, optional) - If true, returns all items
- `rental_item_ids` (Array, optional) - Array of rental_item_id to return specific items

### Response (200 OK)

```json
{
  "message": "Rental returned successfully",
  "success": true,
  "rental": {
    "_id": "507f1f77bcf86cd799439011",
    "rental_status": "COMPLETED",
    "security_deposit_refund_status": "PROCESSED",
    "security_deposit_refund_amount": 500.0,
    "rental_items": [
      {
        "rental_item_id": "unique-uuid-1",
        "return_status": "RETURNED",
        "return_date": "2024-01-21T00:00:00.000Z"
      }
    ],
    "updated_date": "2024-01-21T00:00:00.000Z"
  }
}
```

### Behavior

- Updates rental item `return_status` to "RETURNED"
- Updates rental status to "PARTIALLY_RETURNED" (if some items remain) or "COMPLETED" (if all items returned)
- Automatically processes security deposit refund (full amount initially)
- Decrements product `rented_quantity` for returned items
- Updates product `in_stock` status
- Only active or partially returned rentals can have items returned

---

## 5. CANCEL RENTAL

Cancel a rental (before or during rental period).

### Request

```bash
curl -X PUT 'http://localhost:1010/api/rentals/507f1f77bcf86cd799439011/cancel' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "rental_status": "CANCELLED",
  "updated_date": "2024-01-12T00:00:00.000Z",
  ...
}
```

### Behavior

- Updates rental status to "CANCELLED"
- If rental was active, decrements product `rented_quantity`
- Updates product status back to "APPROVED" if needed
- Only PENDING_PAYMENT or ACTIVE rentals can be cancelled

---

## 6. ASSESS DAMAGE (Admin Only)

Assess damage for returned rental items and adjust security deposit refund amount.

**Admin Only Endpoint** - Requires admin authentication.

### Request

```bash
curl -X PUT 'http://localhost:1010/api/rentals/507f1f77bcf86cd799439011/assess-damage' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "rental_item_id": "unique-uuid-1",
    "damage_amount": 200,
    "notes": "Minor scratches on surface, small dent on corner"
  }'
```

### Request Body

- `rental_item_id` (String, required) - The rental_item_id of the item to assess
- `damage_amount` (Number, required) - Amount to deduct from security deposit (must be >= 0)
- `notes` (String, optional) - Notes about the damage assessment

### Response (200 OK)

```json
{
  "message": "Damage assessment completed successfully",
  "success": true,
  "rental": {
    "_id": "507f1f77bcf86cd799439011",
    "rental_items": [
      {
        "rental_item_id": "unique-uuid-1",
        "return_status": "DAMAGED",
        "damage_assessment": {
          "assessed": true,
          "assessed_by": {
            "_id": "507f1f77bcf86cd799439013",
            "firstname": "Admin",
            "lastname": "User"
          },
          "assessed_date": "2025-01-25T10:30:00.000Z",
          "damage_amount": 200,
          "notes": "Minor scratches on surface, small dent on corner"
        }
      }
    ],
    "security_deposit_deduction_amount": 200,
    "security_deposit_refund_amount": 1800,
    "security_deposit_refund_status": "PROCESSED"
  }
}
```

### Behavior

- Can only assess damage for items with `return_status: "RETURNED"`
- Updates item `return_status` to "DAMAGED" if damage_amount > 0
- Calculates refund amount: `total_security_deposit - damage_amount`
- Updates rental `security_deposit_refund_status` to "PROCESSED"
- Records admin who assessed the damage

---

## 7. CONFIRM PAYMENT (Future)

Confirm payment for a rental. Currently returns error as payment integration is not yet implemented.

### Request

```bash
curl -X POST 'http://localhost:1010/api/rentals/507f1f77bcf86cd799439011/confirm-payment' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "transaction_id": "TXN123456",
    "payment_method": "credit_card"
  }'
```

### Response

Currently returns: `{"error": "Payment confirmation not yet implemented"}`

---

## Error Responses

### 400 Bad Request (Missing Fields)

```json
{
  "error": "product_id is required"
}
```

or

```json
{
  "error": "rental_start_date is required"
}
```

### 400 Bad Request (Invalid Dates)

```json
{
  "error": "Rental end date must be after start date"
}
```

or

```json
{
  "error": "Rental start date cannot be in the past"
}
```

### 400 Bad Request (No Availability)

```json
{
  "error": "No units available for rental"
}
```

### 400 Bad Request (Duplicate Rental)

```json
{
  "error": "You already have an active rental for this product"
}
```

### 400 Bad Request (Product Not Supported)

```json
{
  "error": "Product does not support rental"
}
```

### 400 Bad Request (Invalid Status)

```json
{
  "error": "Rental cannot be returned. Current status: COMPLETED"
}
```

### 404 Not Found

```json
{
  "error": "Rental not found"
}
```

or

```json
{
  "error": "Product not found"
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

### Get All Rentals

```bash
curl -X GET 'http://localhost:1010/api/rentals' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Get Active Rentals Only

```bash
curl -X GET 'http://localhost:1010/api/rentals?status=ACTIVE' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Create Rental

```bash
curl -X POST 'http://localhost:1010/api/rentals' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"PRODUCT_ID","rental_start_date":"2024-01-15","rental_end_date":"2024-01-20"}'
```

### Return Rental

```bash
curl -X PUT 'http://localhost:1010/api/rentals/RENTAL_ID/return' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Cancel Rental

```bash
curl -X PUT 'http://localhost:1010/api/rentals/RENTAL_ID/cancel' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Important Notes

### 1. Product Availability

- System calculates available quantity: `available_quantity = quantity - rented_quantity`
- Product status is "RENTED" only when all units are rented (`rented_quantity === quantity`)
- Product status is "APPROVED" when units are still available (`rented_quantity < quantity`)
- Multiple users can rent the same product if `quantity > 1`

### 2. Rental Status Flow

```
PENDING_PAYMENT → ACTIVE → PARTIALLY_RETURNED → COMPLETED
     ↓              ↓              ↓
CANCELLED      CANCELLED      COMPLETED
```

- **PENDING_PAYMENT**: Rental created, waiting for payment
- **ACTIVE**: Payment confirmed, rental active
- **PARTIALLY_RETURNED**: Some items returned, some still active
- **COMPLETED**: All items returned, rental completed
- **CANCELLED**: Rental cancelled
- **PAYMENT_FAILED**: Payment attempt failed

### 3. Date Validation

- Start date cannot be in the past
- End date must be after start date
- Rental days are calculated inclusively (both start and end dates count)

### 4. Rental Amount Calculation

- Uses `product.rental_price` if available, otherwise falls back to `product.price`
- Supports different rental periods: daily, weekly, monthly
- For multiple products: Sum of all items' rental amounts
- Security deposit: Sum of all items' security deposits
- Total amount: `total_rental_amount + total_security_deposit`
- Rental days = difference between start and end dates (inclusive)

### 5. Product Status Management

- When rental is created: `rented_quantity` is incremented
- If `rented_quantity === quantity`: Product status changes to "RENTED"
- When rental is returned/cancelled: `rented_quantity` is decremented
- Product status always changes back to "APPROVED" when units are returned

### 6. Duplicate Prevention

- User cannot have multiple active rentals for the same product (same size/color)
- System checks for existing active rentals before creating new one
- Different size/color combinations are treated as separate rentals

### 7. Payment Integration

- Rentals are created with `PENDING_PAYMENT` status
- Payment amount includes both rental amount and security deposit
- After payment confirmation, rental status changes to `ACTIVE`
- Payment confirmation activates the rental and increments product `rented_quantity`

### 8. Multi-Product Rentals

- Rentals can contain multiple products in `rental_items` array
- Each item has a unique `rental_item_id`
- Items can be returned individually or all at once
- Security deposit is calculated per item and summed

### 9. Security Deposit Refund

- Security deposit is automatically refunded when items are returned
- Admin can assess damage and adjust refund amount
- Refund status: NONE → PENDING → PROCESSED (or PARTIALLY_PROCESSED)
- Deduction amount is tracked separately for accounting

---

## Use Cases

### Use Case 1: Create Rental

```bash
curl -X POST 'http://localhost:1010/api/rentals' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "product_id": "507f1f77bcf86cd799439013",
    "rental_start_date": "2024-01-15",
    "rental_end_date": "2024-01-20",
    "size": "large",
    "color": "#FF0000"
  }'
```

### Use Case 2: Get Active Rentals

```bash
curl -X GET 'http://localhost:1010/api/rentals?status=ACTIVE' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Use Case 3: Return Rental

```bash
curl -X PUT 'http://localhost:1010/api/rentals/RENTAL_ID/return' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Use Case 4: Cancel Rental

```bash
curl -X PUT 'http://localhost:1010/api/rentals/RENTAL_ID/cancel' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Response Structure

### Rental Response

Each rental includes:

- `_id`: Rental ID
- `created_by`: User object (who created the rental)
- `product_id`: Full product object with all details
- `rental_start_date`: When rental starts
- `rental_end_date`: When rental ends
- `rental_status`: Current rental status
- `rental_price`: Price per day
- `rental_days`: Number of rental days
- `total_amount`: Total rental amount
- `payment_status`: Payment status (for future)
- `payment_date`: When payment was completed
- `size`: Optional size variant
- `color`: Optional color variant
- `created_date`: When rental was created
- `updated_date`: When rental was last updated

### Product Object in Rental

The `product_id` field is populated with full product details including:

- Product ID, name, price
- Rental price (if different from purchase price)
- Total quantity and rented quantity
- Rental support flag
- All other product fields

---

## Differences from Cart

| Feature           | Cart                   | Rental                 |
| ----------------- | ---------------------- | ---------------------- |
| Quantity          | Yes, supports quantity | No, one unit per item  |
| Duration          | N/A                    | Yes, start/end dates   |
| Status Management | No                     | Yes, tracks status     |
| Product Status    | No change              | Updates to RENTED      |
| Payment           | N/A                    | Payment-ready (future) |
| Auto-increment    | Yes, if duplicate      | No, throws error       |
| Return/Cancel     | Remove only            | Return or Cancel       |

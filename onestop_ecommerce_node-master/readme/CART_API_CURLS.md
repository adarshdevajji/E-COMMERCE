# Cart API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/cart
```

## Authentication

**All endpoints require authentication.** Include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## Field Reference

### Mandatory Fields (for ADD TO CART)

- `product_id` (ObjectId) - Product ID to add to cart
- `quantity` (Number) - Quantity to add (must be at least 1)

### Optional Fields

- `size` (String) - Product size variant (e.g., "small", "medium", "large")
- `color` (String) - Product color variant (e.g., "#FF0000")

### Notes

- If the same product (with same size/color) is added again, the quantity will be increased
- The system validates that the requested quantity doesn't exceed available product quantity
- Only active and approved products can be added to cart
- Products must be in stock to be added to cart

---

## 1. GET USER'S CART

Get all items in the authenticated user's cart.

### Request

```bash
curl -X GET 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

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
    "product_id": {
      "_id": "507f1f77bcf86cd799439013",
      "product_id": "PROD123",
      "name": "Laptop Computer",
      "price": 999.99,
      "discount_in_percentage": 10,
      "quantity": 50,
      "in_stock": true,
      "is_active": true,
      "status": "APPROVED"
    },
    "quantity": 2,
    "size": "medium",
    "color": "#FF0000",
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_date": "2024-01-01T00:00:00.000Z"
  }
]
```

---

## 2. ADD ITEM TO CART

Add a product to the cart. If the same product (with same size/color) already exists, the quantity will be increased.

### Minimal Request (Only Mandatory Fields)

```bash
curl -X POST 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "product_id": "507f1f77bcf86cd799439013",
    "quantity": 1
  }'
```

### Full Request (With Size and Color)

```bash
curl -X POST 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "product_id": "507f1f77bcf86cd799439013",
    "quantity": 2,
    "size": "large",
    "color": "#FF0000"
  }'
```

### Response (201 Created)

```json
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
  "product_id": {
    "_id": "507f1f77bcf86cd799439013",
    "product_id": "PROD123",
    "name": "Laptop Computer",
    "price": 999.99,
    "quantity": 50,
    "in_stock": true
  },
  "quantity": 2,
  "size": "large",
  "color": "#FF0000",
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

### Behavior

- **New Item**: If the product (with same size/color) doesn't exist in cart, a new cart item is created
- **Existing Item**: If the product (with same size/color) already exists, the quantity is increased
- **Quantity Validation**: The system checks if the total quantity (existing + new) doesn't exceed available product quantity

---

## 3. UPDATE CART ITEM QUANTITY

Update the quantity of a specific cart item. Can be used to increase or decrease quantity.

### Request

```bash
curl -X PUT 'http://localhost:1010/api/cart/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "quantity": 5
  }'
```

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "created_by": {
    "_id": "507f1f77bcf86cd799439012",
    "user_id": "USR123",
    "firstname": "John",
    "lastname": "Doe"
  },
  "product_id": {
    "_id": "507f1f77bcf86cd799439013",
    "product_id": "PROD123",
    "name": "Laptop Computer",
    "price": 999.99,
    "quantity": 50
  },
  "quantity": 5,
  "size": "large",
  "color": "#FF0000",
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

### Notes

- Quantity must be at least 1
- System validates that the new quantity doesn't exceed available product quantity
- To remove an item, use the DELETE endpoint instead

---

## 4. REMOVE ITEM FROM CART

Remove a specific item from the cart.

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/cart/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response (204 No Content)

No response body

---

## 5. CLEAR ENTIRE CART

Remove all items from the user's cart.

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response (204 No Content)

No response body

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
  "error": "quantity must be at least 1"
}
```

### 400 Bad Request (Insufficient Quantity)

```json
{
  "error": "Insufficient quantity. Available: 10, Requested: 15"
}
```

### 400 Bad Request (Product Not Available)

```json
{
  "error": "Product is not available"
}
```

### 400 Bad Request (Out of Stock)

```json
{
  "error": "Product is out of stock"
}
```

### 404 Not Found (Product)

```json
{
  "error": "Product not found"
}
```

### 404 Not Found (Cart Item)

```json
{
  "error": "Cart item not found"
}
```

### 401 Unauthorized

```json
{
  "error": "Invalid or expired token"
}
```

### 400 Bad Request (Unauthorized - Cart Item)

```json
{
  "error": "Unauthorized"
}
```

This error occurs when trying to update/delete a cart item that doesn't belong to the authenticated user.

---

## 6. CHECKOUT CART (Create Order)

**Protected Endpoint - Authentication Required**

This endpoint creates an order from cart items, clears the cart, and returns the order for payment processing.

### Request

```bash
curl -X POST 'http://localhost:1010/api/cart/checkout' \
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
    "address_line1": "123 Main St",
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

**Note:** After checkout, the cart is automatically cleared. Use the returned order to proceed with payment.

---

## Quick Reference

### Get Cart

```bash
curl -X GET 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Add to Cart

```bash
curl -X POST 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"PRODUCT_ID","quantity":1}'
```

### Add to Cart with Variants

```bash
curl -X POST 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"PRODUCT_ID","quantity":2,"size":"large","color":"#FF0000"}'
```

### Update Quantity

```bash
curl -X PUT 'http://localhost:1010/api/cart/CART_ITEM_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"quantity":5}'
```

### Remove Item

```bash
curl -X DELETE 'http://localhost:1010/api/cart/CART_ITEM_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Clear Cart

```bash
curl -X DELETE 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Important Notes

### 1. Quantity Management

- When adding the same product (with same size/color) again, quantities are **added together**
- Example: Cart has 2 items, adding 3 more → Total becomes 5
- The system validates total quantity doesn't exceed available product quantity

### 2. Product Variants

- Products with different **size** or **color** are treated as separate cart items
- Example:
  - Product A, size: "small", color: "#FF0000" → Cart Item 1
  - Product A, size: "large", color: "#FF0000" → Cart Item 2 (separate)
  - Product A, size: "small", color: "#00FF00" → Cart Item 3 (separate)

### 3. Quantity Validation

- System checks product availability before adding/updating
- If requested quantity exceeds available quantity, an error is returned
- Only active and approved products can be added to cart

### 4. User Isolation

- Each user has their own cart
- Cart items are automatically filtered by the authenticated user
- Users can only access/modify their own cart items

### 5. Product Status

- Only products with `is_active: true` and `status: "APPROVED"` can be added
- Products must have `in_stock: true` to be added to cart

---

## Use Cases

### Use Case 1: Add Product to Cart

```bash
# First time adding product
curl -X POST 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"507f1f77bcf86cd799439013","quantity":2}'
```

### Use Case 2: Add Same Product Again (Quantity Increases)

```bash
# Adding same product again - quantity will be increased
curl -X POST 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"507f1f77bcf86cd799439013","quantity":3}'
# If cart had 2 items, now it will have 5 items
```

### Use Case 3: Increase Quantity

```bash
# Update quantity from 2 to 5
curl -X PUT 'http://localhost:1010/api/cart/CART_ITEM_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"quantity":5}'
```

### Use Case 4: Decrease Quantity

```bash
# Update quantity from 5 to 1
curl -X PUT 'http://localhost:1010/api/cart/CART_ITEM_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"quantity":1}'
```

### Use Case 5: Remove Item

```bash
# Remove specific item from cart
curl -X DELETE 'http://localhost:1010/api/cart/CART_ITEM_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Use Case 6: Clear Entire Cart

```bash
# Remove all items from cart
curl -X DELETE 'http://localhost:1010/api/cart' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Response Structure

### Cart Item Response

Each cart item includes:

- `_id`: Cart item ID
- `created_by`: User object (who owns the cart)
- `product_id`: Full product object with all details
- `quantity`: Number of items
- `size`: Optional size variant
- `color`: Optional color variant
- `created_date`: When item was added
- `updated_date`: When item was last updated

### Product Object in Cart

The `product_id` field is populated with full product details including:

- Product ID, name, price
- Available quantity
- Stock status
- Product images
- All other product fields

This allows frontend to display product information without additional API calls.

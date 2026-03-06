# Wishlist API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/wishlist
```

## Authentication

**All endpoints require authentication.** Include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## Field Reference

### Mandatory Fields (for ADD TO WISHLIST)

- `product_id` (ObjectId) - Product ID to add to wishlist

### Optional Fields

- `size` (String) - Product size variant (e.g., "small", "medium", "large")
- `color` (String) - Product color variant (e.g., "#FF0000")

### Notes

- If the same product (with same size/color) already exists in wishlist, an error will be thrown
- Only active and approved products can be added to wishlist
- Products with different size or color are treated as separate wishlist items

---

## 1. GET USER'S WISHLIST

Get all items in the authenticated user's wishlist.

### Request

```bash
curl -X GET 'http://localhost:1010/api/wishlist' \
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
    "size": "medium",
    "color": "#FF0000",
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_date": "2024-01-01T00:00:00.000Z"
  }
]
```

---

## 2. ADD ITEM TO WISHLIST

Add a product to the wishlist. If the same product (with same size/color) already exists, an error will be returned.

### Minimal Request (Only Mandatory Fields)

```bash
curl -X POST 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "product_id": "507f1f77bcf86cd799439013"
  }'
```

### Full Request (With Size and Color)

```bash
curl -X POST 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "product_id": "507f1f77bcf86cd799439013",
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
  "size": "large",
  "color": "#FF0000",
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

### Behavior

- **New Item**: If the product (with same size/color) doesn't exist in wishlist, a new wishlist item is created
- **Duplicate Item**: If the product (with same size/color) already exists, an error is returned
- **Product Validation**: Only active and approved products can be added

---

## 3. REMOVE ITEM FROM WISHLIST

Remove a specific item from the wishlist.

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/wishlist/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response (204 No Content)

No response body

---

## 4. CLEAR ENTIRE WISHLIST

Remove all items from the user's wishlist.

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/wishlist' \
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

### 400 Bad Request (Item Already Exists)

```json
{
  "error": "Item already exists in wishlist"
}
```

### 400 Bad Request (Product Not Available)

```json
{
  "error": "Product is not available"
}
```

### 404 Not Found (Product)

```json
{
  "error": "Product not found"
}
```

### 404 Not Found (Wishlist Item)

```json
{
  "error": "Wishlist item not found"
}
```

### 401 Unauthorized

```json
{
  "error": "Invalid or expired token"
}
```

### 400 Bad Request (Unauthorized - Wishlist Item)

```json
{
  "error": "Unauthorized"
}
```

This error occurs when trying to remove a wishlist item that doesn't belong to the authenticated user.

---

## Quick Reference

### Get Wishlist

```bash
curl -X GET 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Add to Wishlist

```bash
curl -X POST 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"PRODUCT_ID"}'
```

### Add to Wishlist with Variants

```bash
curl -X POST 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"PRODUCT_ID","size":"large","color":"#FF0000"}'
```

### Remove Item

```bash
curl -X DELETE 'http://localhost:1010/api/wishlist/WISHLIST_ITEM_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Clear Wishlist

```bash
curl -X DELETE 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Important Notes

### 1. Duplicate Prevention

- If you try to add the same product (with same size/color) that already exists in wishlist, an error will be returned
- Unlike cart, wishlist does not support quantity - each item is unique
- Example: Adding Product A, size: "small" → Success
- Adding Product A, size: "small" again → Error: "Item already exists in wishlist"

### 2. Product Variants

- Products with different **size** or **color** are treated as separate wishlist items
- Example:
  - Product A, size: "small", color: "#FF0000" → Wishlist Item 1
  - Product A, size: "large", color: "#FF0000" → Wishlist Item 2 (separate)
  - Product A, size: "small", color: "#00FF00" → Wishlist Item 3 (separate)

### 3. Product Validation

- Only products with `is_active: true` and `status: "APPROVED"` can be added
- Product must exist in the database

### 4. User Isolation

- Each user has their own wishlist
- Wishlist items are automatically filtered by the authenticated user
- Users can only access/modify their own wishlist items

### 5. No Quantity Field

- Wishlist items don't have a quantity field
- Each product variant is either in the wishlist or not
- To add multiple quantities, use the cart system instead

---

## Use Cases

### Use Case 1: Add Product to Wishlist

```bash
# Add product without variants
curl -X POST 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"507f1f77bcf86cd799439013"}'
```

### Use Case 2: Add Product with Variants

```bash
# Add product with size and color
curl -X POST 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"507f1f77bcf86cd799439013","size":"large","color":"#FF0000"}'
```

### Use Case 3: Try to Add Duplicate (Will Fail)

```bash
# Try to add same product again - will return error
curl -X POST 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"507f1f77bcf86cd799439013","size":"large","color":"#FF0000"}'
# Response: {"error": "Item already exists in wishlist"}
```

### Use Case 4: Remove Item

```bash
# Remove specific item from wishlist
curl -X DELETE 'http://localhost:1010/api/wishlist/WISHLIST_ITEM_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Use Case 5: Clear Entire Wishlist

```bash
# Remove all items from wishlist
curl -X DELETE 'http://localhost:1010/api/wishlist' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Response Structure

### Wishlist Item Response

Each wishlist item includes:

- `_id`: Wishlist item ID
- `created_by`: User object (who owns the wishlist)
- `product_id`: Full product object with all details
- `size`: Optional size variant
- `color`: Optional color variant
- `created_date`: When item was added
- `updated_date`: When item was last updated

### Product Object in Wishlist

The `product_id` field is populated with full product details including:

- Product ID, name, price
- Available quantity
- Stock status
- Product images
- All other product fields

This allows frontend to display product information without additional API calls.

---

## Differences from Cart

| Feature            | Cart                   | Wishlist                |
| ------------------ | ---------------------- | ----------------------- |
| Quantity           | Yes, supports quantity | No, each item is unique |
| Duplicate Handling | Increases quantity     | Returns error           |
| Use Case           | Items to purchase      | Items to save for later |
| Update Quantity    | Yes                    | N/A (no quantity)       |

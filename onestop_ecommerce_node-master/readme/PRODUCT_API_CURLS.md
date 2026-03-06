# Product API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/products
```

## Authentication & Access Control

**Public Endpoints (No Authentication Required):**

- GET all products (shows all active and approved products)
- GET product by ID (anyone can view)

**Seller Endpoints (Authentication Required - Seller Role):**

- CREATE product (any authenticated user can create)
- UPDATE product (only the creator can update their own products)
- DELETE product (only the creator can delete their own products)

**Access Control Rules:**

- **GET `/api/products`**:
  - If **not authenticated**: Returns all active and approved products (public view)
  - If **authenticated as seller**: Returns only products created by that seller
- **GET `/api/products/:id`**: Public - anyone can view product details
- **POST `/api/products`**: Any authenticated user can create products
- **PUT `/api/products/:id`**: Only the product creator can update (returns error if trying to update someone else's product)
- **DELETE `/api/products/:id`**: Only the product creator can delete (returns error if trying to delete someone else's product)

**Note:** Admins can manage all products through `/api/admin/products` endpoints (see Admin Product API documentation).

For protected endpoints, include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## Field Reference

### Mandatory Fields (for CREATE)

- `product_id` (String, unique) - Custom product ID
- `name` (String) - Product name
- `price` (Number) - Product price (must be positive)

### Optional Fields

- `category_id` (ObjectId) - Category foreign key reference (ref: Category)
- `sub_category_id` (ObjectId) - SubCategory foreign key reference (ref: SubCategory) - **Must belong to the specified category_id**
- `discount_in_percentage` (Number, default: 0) - Discount percentage
- `in_stock` (Boolean, default: true) - Stock availability
- `is_active` (Boolean, default: true) - Product active status
- `created_by` (ObjectId) - User ID who created (auto-set from token)
- `created_date` (Date) - Creation date (auto-set)
- `updated_by` (ObjectId) - User ID who updated (auto-set from token)
- `updated_date` (Date) - Update date (auto-set)
- `sizes` (JSON/Mixed) - Product sizes (flexible structure)
- `thumbnail_url` (String) - Thumbnail image URL
- `image_urls` (JSON/Mixed) - Array of image URLs (flexible structure)
- `is_support_for_rental` (Boolean, default: false) - Rental support flag
- `status` (String, enum: "PENDING", "HOLD", "APPROVED", "RENTED", default: "APPROVED") - Product status
- `product_desc` (String) - Product description
- `quantity` (Number, default: 0) - Product quantity
- `colors` (String) - Comma-separated color codes with hash (e.g., "#333333,#FF0000,#00FF00")
- `is_allow_return` (Boolean, default: false) - Return policy flag
- `offer_details` (JSON/Mixed) - Offer details (flexible structure)

---

## 1. GET ALL PRODUCTS

**Public Endpoint - No Authentication Required (or Seller-specific if authenticated)**

### Behavior

- **Not Authenticated**: Returns all active and approved products (public view)
- **Authenticated as Seller**: Returns only products created by that seller
- **Results are sorted by newest first** (created_date descending)

### Query Parameters (Filters)

All query parameters are optional:

- `name` (String) - Search products by name (case-insensitive partial match)
- `category_id` (ObjectId) - Filter by category
- `sub_category_id` (ObjectId) - Filter by subcategory
- `is_active` (Boolean) - Filter by active status (default: true for public, no default for sellers)
- `status` (String) - Filter by status: "PENDING", "HOLD", "APPROVED", "RENTED" (default: "APPROVED" for public)
- `in_stock` (Boolean) - Filter by stock availability
- `is_support_for_rental` (Boolean) - Filter by rental support
- `min_price` (Number) - Minimum price filter
- `max_price` (Number) - Maximum price filter
- `sort` (String) - Sort order: "newest" (default) or "oldest"
- `sort_by` (String) - Field to sort by (default: "created_date")

### Request Examples

**Public (Not Authenticated) - Get All Active Products:**

```bash
curl -X GET 'http://localhost:1010/api/products' \
  -H 'Content-Type: application/json'
```

**Public with Filters:**

```bash
curl -X GET 'http://localhost:1010/api/products?category_id=507f1f77bcf86cd799439020&min_price=50&max_price=200&in_stock=true' \
  -H 'Content-Type: application/json'
```

**Seller (Authenticated) - Get Only My Products:**

```bash
curl -X GET 'http://localhost:1010/api/products' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

**Seller with Filters:**

```bash
curl -X GET 'http://localhost:1010/api/products?name=laptop&status=APPROVED&sort=oldest' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "product_id": "PROD123",
    "name": "Sample Product",
    "price": 99.99,
    "discount_in_percentage": 10,
    "in_stock": true,
    "is_active": true,
    "status": "APPROVED",
    "quantity": 50,
    "colors": "#333333,#FF0000",
    "is_allow_return": true,
    "product_desc": "This is a sample product",
    "sizes": { "small": 10, "medium": 20, "large": 15 },
    "thumbnail_url": "https://example.com/thumb.jpg",
    "image_urls": [
      "https://example.com/img1.jpg",
      "https://example.com/img2.jpg"
    ],
    "is_support_for_rental": false,
    "offer_details": { "type": "seasonal", "valid_until": "2024-12-31" },
    "created_by": "507f1f77bcf86cd799439012",
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_by": "507f1f77bcf86cd799439012",
    "updated_date": "2024-01-01T00:00:00.000Z"
  }
]
```

---

## 2. GET PRODUCT BY ID

**Public Endpoint - No Authentication Required**

### Request

```bash
curl -X GET 'http://localhost:1010/api/products/507f1f77bcf86cd799439011' \
  -H 'Content-Type: application/json'
```

### Response

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "product_id": "PROD123",
  "name": "Sample Product",
  "price": 99.99,
  ...
}
```

---

## 3. CREATE PRODUCT

**Seller Endpoint - Authentication Required**

Any authenticated user can create products. The `created_by` field is automatically set from the authentication token.

### Minimal Request (Only Mandatory Fields)

```bash
curl -X POST 'http://localhost:1010/api/products' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "product_id": "PROD001",
    "name": "New Product",
    "price": 49.99
  }'
```

### Full Request (All Fields)

```bash
curl -X POST 'http://localhost:1010/api/products' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "product_id": "PROD002",
    "name": "Premium Product",
    "price": 199.99,
    "discount_in_percentage": 15,
    "in_stock": true,
    "is_active": true,
    "status": "APPROVED",
    "product_desc": "This is a premium product with great features",
    "quantity": 100,
    "colors": "#333333,#FF0000,#00FF00,#0000FF",
    "is_allow_return": true,
    "is_support_for_rental": false,
    "category_id": "507f1f77bcf86cd799439020",
    "sizes": {
      "small": 10,
      "medium": 20,
      "large": 15,
      "xlarge": 5
    },
    "thumbnail_url": "https://example.com/images/product-thumb.jpg",
    "image_urls": [
      "https://example.com/images/product-1.jpg",
      "https://example.com/images/product-2.jpg",
      "https://example.com/images/product-3.jpg"
    ],
    "offer_details": {
      "type": "seasonal",
      "discount": 15,
      "valid_from": "2024-01-01",
      "valid_until": "2024-12-31",
      "description": "Seasonal sale offer"
    }
  }'
```

### Response (201 Created)

```json
{
  "_id": "507f1f77bcf86cd799439013",
  "product_id": "PROD002",
  "name": "Premium Product",
  "price": 199.99,
  "discount_in_percentage": 15,
  "in_stock": true,
  "is_active": true,
  "status": "APPROVED",
  "quantity": 100,
  "colors": "#333333,#FF0000,#00FF00,#0000FF",
  "is_allow_return": true,
  "is_support_for_rental": false,
  "category_id": "507f1f77bcf86cd799439020",
  "product_desc": "This is a premium product with great features",
  "sizes": {
    "small": 10,
    "medium": 20,
    "large": 15,
    "xlarge": 5
  },
  "thumbnail_url": "https://example.com/images/product-thumb.jpg",
  "image_urls": [
    "https://example.com/images/product-1.jpg",
    "https://example.com/images/product-2.jpg",
    "https://example.com/images/product-3.jpg"
  ],
  "offer_details": {
    "type": "seasonal",
    "discount": 15,
    "valid_from": "2024-01-01",
    "valid_until": "2024-12-31",
    "description": "Seasonal sale offer"
  },
  "created_by": "507f1f77bcf86cd799439012",
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_by": "507f1f77bcf86cd799439012",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

---

## 4. UPDATE PRODUCT

**Seller Endpoint - Authentication Required**

**Access Control:** Only the product creator can update their own products. If you try to update someone else's product, you will receive an error: "You can only update your own products".

**Note:** Admins can update any product through `/api/admin/products/:id` endpoint.

### Partial Update (Update Only Specific Fields)

```bash
curl -X PUT 'http://localhost:1010/api/products/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "price": 89.99,
    "discount_in_percentage": 20,
    "quantity": 75,
    "in_stock": true
  }'
```

### Full Update (Update Multiple Fields)

```bash
curl -X PUT 'http://localhost:1010/api/products/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "name": "Updated Product Name",
    "price": 149.99,
    "discount_in_percentage": 25,
    "in_stock": true,
    "is_active": true,
    "status": "APPROVED",
    "product_desc": "Updated product description",
    "quantity": 150,
    "colors": "#FF0000,#00FF00,#0000FF",
    "is_allow_return": false,
    "is_support_for_rental": true,
    "category_id": "507f1f77bcf86cd799439021",
    "sizes": {
      "small": 15,
      "medium": 25,
      "large": 20
    },
    "thumbnail_url": "https://example.com/images/updated-thumb.jpg",
    "image_urls": [
      "https://example.com/images/updated-1.jpg",
      "https://example.com/images/updated-2.jpg"
    ],
    "offer_details": {
      "type": "flash",
      "discount": 25,
      "valid_until": "2024-06-30"
    }
  }'
```

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "product_id": "PROD001",
  "name": "Updated Product Name",
  "price": 149.99,
  ...
}
```

---

## 5. DELETE PRODUCT

**Seller Endpoint - Authentication Required**

**Access Control:** Only the product creator can delete their own products. If you try to delete someone else's product, you will receive an error: "You can only delete your own products".

**Note:** Admins can delete any product through `/api/admin/products/:id` endpoint.

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/products/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response (200 OK)

```json
{
  "message": "Product deleted successfully",
  "success": true
}
```

---

## Field Examples

### Colors Format

```json
"colors": "#333333,#FF0000,#00FF00"
```

- Comma-separated hex color codes
- Each color must start with `#`
- Example: `"#333333,#FF0000,#00FF00"`

### Sizes Format (JSON Object)

```json
"sizes": {
  "small": 10,
  "medium": 20,
  "large": 15,
  "xlarge": 5
}
```

- Flexible JSON structure
- Key-value pairs (size name: quantity)

### Image URLs Format (JSON Array)

```json
"image_urls": [
  "https://example.com/images/product-1.jpg",
  "https://example.com/images/product-2.jpg",
  "https://example.com/images/product-3.jpg"
]
```

- Array of image URL strings

### Offer Details Format (JSON Object)

```json
"offer_details": {
  "type": "seasonal",
  "discount": 15,
  "valid_from": "2024-01-01",
  "valid_until": "2024-12-31",
  "description": "Seasonal sale offer"
}
```

- Flexible JSON structure
- Can contain any offer-related information

### Status Values

- `"PENDING"` - Product pending approval
- `"HOLD"` - Product on hold
- `"APPROVED"` - Product approved (default)
- `"RENTED"` - Product currently rented

---

## Error Responses

### 400 Bad Request (Missing Fields)

```json
{
  "error": "Missing required fields: product_id, name, price"
}
```

### 400 Bad Request (Invalid Price)

```json
{
  "error": "Price must be a positive number"
}
```

### 400 Bad Request (Invalid Status)

```json
{
  "error": "Invalid status. Must be one of: PENDING, HOLD, APPROVED, RENTED"
}
```

### 400 Bad Request (Duplicate)

```json
{
  "error": "product_id already exists"
}
```

### 400 Bad Request (Invalid Category)

```json
{
  "error": "Invalid category_id. Category not found."
}
```

### 400 Bad Request (Invalid SubCategory)

```json
{
  "error": "Invalid sub_category_id. SubCategory not found."
}
```

or

```json
{
  "error": "SubCategory does not belong to the provided category."
}
```

### 404 Not Found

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

### 400 Bad Request (Access Denied)

```json
{
  "error": "You can only update your own products"
}
```

or

```json
{
  "error": "You can only delete your own products"
}
```

---

## Quick Reference

### Minimal Create Request

```bash
curl -X POST 'http://localhost:1010/api/products' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"product_id":"PROD001","name":"Product Name","price":99.99}'
```

### Update Price Only

```bash
curl -X PUT 'http://localhost:1010/api/products/PRODUCT_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"price":149.99}'
```

### Get All Products

```bash
curl -X GET 'http://localhost:1010/api/products'
```

### Delete Product

```bash
curl -X DELETE 'http://localhost:1010/api/products/PRODUCT_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

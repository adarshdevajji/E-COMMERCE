# Admin Product Management API - CURL Examples

## Base URL

```
http://localhost:1010/api/admin/products
```

## Authentication

**All endpoints require Admin Authentication**

You must include both authentication tokens:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

**Note:** Only users with `admin` role can access these endpoints.

---

## Access Control

- **Admin can view, edit, and delete ANY product** (regardless of who created it)
- This allows admins to manage unwanted or inappropriate products created by sellers
- All products are returned (no filtering by creator for admin)

---

## Query Parameters (Filters)

All query parameters are optional:

- `name` (String) - Search products by name (case-insensitive partial match)
- `created_by` (ObjectId) - Filter by seller/creator user ID
- `category_id` (ObjectId) - Filter by category
- `sub_category_id` (ObjectId) - Filter by subcategory
- `is_active` (Boolean) - Filter by active status
- `status` (String) - Filter by status: "PENDING", "HOLD", "APPROVED", "RENTED"
- `in_stock` (Boolean) - Filter by stock availability
- `is_support_for_rental` (Boolean) - Filter by rental support
- `min_price` (Number) - Minimum price filter
- `max_price` (Number) - Maximum price filter
- `sort` (String) - Sort order: "newest" (default) or "oldest"
- `sort_by` (String) - Field to sort by (default: "created_date")

**Results are sorted by newest first by default** (created_date descending)

---

## 1. GET ALL PRODUCTS (Admin)

**Admin Only - Returns All Products**

### Request

```bash
curl -X GET 'http://localhost:1010/api/admin/products' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Request with Filters

```bash
curl -X GET 'http://localhost:1010/api/admin/products?created_by=507f1f77bcf86cd799439012&status=PENDING&is_active=false' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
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
    "created_by": {
      "_id": "507f1f77bcf86cd799439012",
      "firstname": "John",
      "lastname": "Doe",
      "email": "john@example.com",
      "role_id": {
        "role_name": "seller"
      }
    },
    "is_active": true,
    "status": "APPROVED",
    ...
  }
]
```

---

## 2. GET PRODUCT BY ID (Admin)

**Admin Only - Can View Any Product**

### Request

```bash
curl -X GET 'http://localhost:1010/api/admin/products/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "product_id": "PROD123",
  "name": "Sample Product",
  "price": 99.99,
  "created_by": {
    "_id": "507f1f77bcf86cd799439012",
    "firstname": "John",
    "lastname": "Doe",
    "email": "john@example.com"
  },
  ...
}
```

---

## 3. UPDATE ANY PRODUCT (Admin)

**Admin Only - Can Update Any Product**

Admin can update any product regardless of who created it. This is useful for:

- Fixing inappropriate product listings
- Correcting seller mistakes
- Updating product information
- Managing product status

### Request

```bash
curl -X PUT 'http://localhost:1010/api/admin/products/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "name": "Updated Product Name",
    "price": 149.99,
    "status": "APPROVED",
    "is_active": true,
    "product_desc": "Admin updated description"
  }'
```

### Response (200 OK)

```json
{
  "message": "Product updated successfully",
  "success": true,
  "product": {
    "_id": "507f1f77bcf86cd799439011",
    "product_id": "PROD123",
    "name": "Updated Product Name",
    "price": 149.99,
    ...
  }
}
```

---

## 4. DELETE ANY PRODUCT (Admin)

**Admin Only - Can Delete Any Product**

Admin can delete any product regardless of who created it. This is useful for:

- Removing unwanted products
- Removing inappropriate listings
- Cleaning up test products

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/admin/products/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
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

## Filter Examples

### Filter by Seller

```bash
curl -X GET 'http://localhost:1010/api/admin/products?created_by=507f1f77bcf86cd799439012' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Filter by Status

```bash
curl -X GET 'http://localhost:1010/api/admin/products?status=PENDING' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Filter by Price Range

```bash
curl -X GET 'http://localhost:1010/api/admin/products?min_price=50&max_price=200' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Filter by Multiple Criteria

```bash
curl -X GET 'http://localhost:1010/api/admin/products?created_by=507f1f77bcf86cd799439012&status=PENDING&is_active=false&sort=oldest' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

---

## Error Responses

### 401 Unauthorized

```json
{
  "error": "Invalid or expired token"
}
```

### 403 Forbidden (Not Admin)

```json
{
  "error": "Access denied. Admin role required."
}
```

### 404 Not Found

```json
{
  "error": "Product not found"
}
```

---

## Use Cases

1. **Review Pending Products**: Filter by `status=PENDING` to review products awaiting approval
2. **Manage Seller Products**: Filter by `created_by=SELLER_ID` to see all products from a specific seller
3. **Find Inactive Products**: Filter by `is_active=false` to find deactivated products
4. **Price Management**: Filter by price range to manage product pricing
5. **Clean Up**: Delete unwanted or inappropriate products created by sellers

---

## Quick Reference

### Get All Products

```bash
curl -X GET 'http://localhost:1010/api/admin/products' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Update Product

```bash
curl -X PUT 'http://localhost:1010/api/admin/products/PRODUCT_ID' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"status":"APPROVED","is_active":true}'
```

### Delete Product

```bash
curl -X DELETE 'http://localhost:1010/api/admin/products/PRODUCT_ID' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

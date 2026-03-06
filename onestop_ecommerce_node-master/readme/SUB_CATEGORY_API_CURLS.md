# SubCategory API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/subcategories
```

## Authentication & Access Control

**Public Endpoints (No Authentication Required):**

- GET all subcategories
- GET subcategory by ID
- GET subcategories by category ID

**Admin Only Endpoints (Admin Authentication Required):**

- CREATE subcategory
- UPDATE subcategory
- DELETE subcategory

**Important:** All create, update, and delete operations require **admin role**. Regular users cannot manage subcategories.

For protected endpoints, include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN
```

---

## Field Reference

### Mandatory Fields (for CREATE)

- `sub_category_id` (String, unique) - Custom subcategory ID
- `sub_category_name` (String) - Subcategory name
- `sub_category_code` (String, unique) - Subcategory code
- `category_id` (ObjectId) - Parent category ID (foreign key reference)

### Optional Fields

- `image_url` (String) - Subcategory image URL
- `is_active` (Boolean, default: true) - Subcategory active status
- `created_by` (ObjectId) - User ID who created (auto-set from token)
- `created_date` (Date) - Creation date (auto-set)
- `updated_by` (ObjectId) - User ID who updated (auto-set from token)
- `updated_date` (Date) - Update date (auto-set)

---

## 1. GET ALL SUBCATEGORIES

**Public Endpoint - No Authentication Required**

### Request

```bash
curl -X GET 'http://localhost:1010/api/subcategories' \
  -H 'Content-Type: application/json'
```

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439021",
    "sub_category_id": "SUBCAT001",
    "sub_category_name": "Mobile Phones",
    "sub_category_code": "MOBILE",
    "category_id": {
      "_id": "507f1f77bcf86cd799439011",
      "category_id": "CAT001",
      "category_name": "Electronics",
      "category_code": "ELEC",
      "image_url": "https://example.com/images/electronics.jpg"
    },
    "image_url": "https://example.com/images/mobile.jpg",
    "is_active": true,
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_date": "2024-01-01T00:00:00.000Z"
  }
]
```

---

## 2. GET SUBCATEGORY BY ID

**Public Endpoint - No Authentication Required**

### Request

```bash
curl -X GET 'http://localhost:1010/api/subcategories/507f1f77bcf86cd799439021' \
  -H 'Content-Type: application/json'
```

### Response

```json
{
  "_id": "507f1f77bcf86cd799439021",
  "sub_category_id": "SUBCAT001",
  "sub_category_name": "Mobile Phones",
  "sub_category_code": "MOBILE",
  "category_id": {
    "_id": "507f1f77bcf86cd799439011",
    "category_id": "CAT001",
    "category_name": "Electronics",
    "category_code": "ELEC",
    "image_url": "https://example.com/images/electronics.jpg"
  },
  "image_url": "https://example.com/images/mobile.jpg",
  "is_active": true,
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

---

## 3. GET SUBCATEGORIES BY CATEGORY ID

**Public Endpoint - No Authentication Required**

This endpoint is useful for filtering subcategories when creating/editing products.

### Request

```bash
curl -X GET 'http://localhost:1010/api/subcategories/category/507f1f77bcf86cd799439011' \
  -H 'Content-Type: application/json'
```

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439021",
    "sub_category_id": "SUBCAT001",
    "sub_category_name": "Mobile Phones",
    "sub_category_code": "MOBILE",
    "category_id": {
      "_id": "507f1f77bcf86cd799439011",
      "category_id": "CAT001",
      "category_name": "Electronics",
      "category_code": "ELEC",
      "image_url": "https://example.com/images/electronics.jpg"
    },
    "image_url": "https://example.com/images/mobile.jpg",
    "is_active": true,
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_date": "2024-01-01T00:00:00.000Z"
  },
  {
    "_id": "507f1f77bcf86cd799439022",
    "sub_category_id": "SUBCAT002",
    "sub_category_name": "Laptops",
    "sub_category_code": "LAPTOP",
    "category_id": {
      "_id": "507f1f77bcf86cd799439011",
      "category_id": "CAT001",
      "category_name": "Electronics",
      "category_code": "ELEC",
      "image_url": "https://example.com/images/electronics.jpg"
    },
    "image_url": "https://example.com/images/laptop.jpg",
    "is_active": true,
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_date": "2024-01-01T00:00:00.000Z"
  }
]
```

**Note:** This endpoint only returns active subcategories (`is_active: true`) for the specified category.

---

## 4. CREATE SUBCATEGORY

### Minimal Request (Only Mandatory Fields)

```bash
curl -X POST 'http://localhost:1010/api/subcategories' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "sub_category_id": "SUBCAT001",
    "sub_category_name": "Mobile Phones",
    "sub_category_code": "MOBILE",
    "category_id": "507f1f77bcf86cd799439011"
  }'
```

### Full Request (All Fields)

```bash
curl -X POST 'http://localhost:1010/api/subcategories' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "sub_category_id": "SUBCAT002",
    "sub_category_name": "Laptops",
    "sub_category_code": "LAPTOP",
    "category_id": "507f1f77bcf86cd799439011",
    "image_url": "https://example.com/images/laptop.jpg",
    "is_active": true
  }'
```

### Response (201 Created)

```json
{
  "_id": "507f1f77bcf86cd799439022",
  "sub_category_id": "SUBCAT002",
  "sub_category_name": "Laptops",
  "sub_category_code": "LAPTOP",
  "category_id": {
    "_id": "507f1f77bcf86cd799439011",
    "category_id": "CAT001",
    "category_name": "Electronics",
    "category_code": "ELEC",
    "image_url": "https://example.com/images/electronics.jpg"
  },
  "image_url": "https://example.com/images/laptop.jpg",
  "is_active": true,
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

---

## 5. UPDATE SUBCATEGORY

### Partial Update (Update Only Specific Fields)

```bash
curl -X PUT 'http://localhost:1010/api/subcategories/507f1f77bcf86cd799439021' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "sub_category_name": "Updated SubCategory Name",
    "image_url": "https://example.com/images/updated-subcategory.jpg"
  }'
```

### Full Update (Update Multiple Fields)

```bash
curl -X PUT 'http://localhost:1010/api/subcategories/507f1f77bcf86cd799439021' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "sub_category_name": "Updated Mobile Phones",
    "sub_category_code": "MOBILE_UPD",
    "image_url": "https://example.com/images/updated-mobile.jpg",
    "is_active": false
  }'
```

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439021",
  "sub_category_id": "SUBCAT001",
  "sub_category_name": "Updated Mobile Phones",
  "sub_category_code": "MOBILE_UPD",
  "category_id": {
    "_id": "507f1f77bcf86cd799439011",
    "category_id": "CAT001",
    "category_name": "Electronics",
    "category_code": "ELEC",
    "image_url": "https://example.com/images/electronics.jpg"
  },
  "image_url": "https://example.com/images/updated-mobile.jpg",
  "is_active": false,
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-02T00:00:00.000Z"
}
```

---

## 6. DELETE SUBCATEGORY

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/subcategories/507f1f77bcf86cd799439021' \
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
  "error": "Missing required fields: sub_category_id, sub_category_name, sub_category_code, category_id"
}
```

### 400 Bad Request (Invalid Category)

```json
{
  "error": "Invalid category_id. Category not found."
}
```

### 400 Bad Request (Duplicate)

```json
{
  "error": "sub_category_id already exists"
}
```

or

```json
{
  "error": "sub_category_code already exists"
}
```

### 404 Not Found

```json
{
  "error": "SubCategory not found"
}
```

or

```json
{
  "error": "Category not found"
}
```

### 401 Unauthorized

```json
{
  "error": "Invalid or expired token"
}
```

---

## Quick Reference

### Minimal Create Request

```bash
curl -X POST 'http://localhost:1010/api/subcategories' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"sub_category_id":"SUBCAT001","sub_category_name":"SubCategory Name","sub_category_code":"SUBCAT","category_id":"CATEGORY_OBJECT_ID"}'
```

### Get SubCategories by Category ID (for Product Form Dropdown)

```bash
curl -X GET 'http://localhost:1010/api/subcategories/category/CATEGORY_OBJECT_ID'
```

### Update SubCategory Name Only

```bash
curl -X PUT 'http://localhost:1010/api/subcategories/SUBCATEGORY_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"sub_category_name":"Updated Name"}'
```

### Get All SubCategories

```bash
curl -X GET 'http://localhost:1010/api/subcategories'
```

### Delete SubCategory

```bash
curl -X DELETE 'http://localhost:1010/api/subcategories/SUBCATEGORY_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Field Notes

### sub_category_id

- Must be unique
- String type
- Example: `"SUBCAT001"`, `"SUBCAT002"`

### sub_category_name

- Display name for the subcategory
- String type
- Example: `"Mobile Phones"`, `"Laptops"`

### sub_category_code

- Short code for the subcategory
- Must be unique
- String type
- Example: `"MOBILE"`, `"LAPTOP"`

### category_id

- **Required** - Must reference an existing category
- ObjectId type (MongoDB ObjectId)
- Example: `"507f1f77bcf86cd799439011"`
- The system validates that the category exists before creating the subcategory

### image_url

- Optional image URL for subcategory
- String type
- Example: `"https://example.com/images/subcategory.jpg"`

### is_active

- Boolean flag to enable/disable subcategory
- Default: `true`
- When `false`, subcategory won't appear in category's sub_categories array
- Example: `true`, `false`

---

## Usage in Product Creation

When creating a product, you can now specify both `category_id` and `sub_category_id`:

```bash
curl -X POST 'http://localhost:1010/api/products' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "product_id": "PROD123",
    "name": "iPhone 15",
    "price": 999.99,
    "category_id": "507f1f77bcf86cd799439011",
    "sub_category_id": "507f1f77bcf86cd799439021"
  }'
```

**Important:** The `sub_category_id` must belong to the specified `category_id`. The system validates this relationship.

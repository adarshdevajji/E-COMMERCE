# Category API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/categories
```

## Authentication & Access Control

**Public Endpoints (No Authentication Required):**

- GET all categories
- GET category by ID

**Admin Only Endpoints (Admin Authentication Required):**

- CREATE category
- UPDATE category
- DELETE category

**Important:** All create, update, and delete operations require **admin role**. Regular users cannot manage categories.

For protected endpoints, include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN
```

---

## Field Reference

### Mandatory Fields (for CREATE)

- `category_id` (String, unique) - Custom category ID
- `category_name` (String) - Category name
- `category_code` (String, unique) - Category code

### Optional Fields

- `image_url` (String) - Category image URL

---

## 1. GET ALL CATEGORIES

**Public Endpoint - No Authentication Required**

### Request

```bash
curl -X GET 'http://localhost:1010/api/categories' \
  -H 'Content-Type: application/json'
```

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "category_id": "CAT001",
    "category_name": "Electronics",
    "category_code": "ELEC",
    "image_url": "https://example.com/images/electronics.jpg",
    "sub_categories": [
      {
        "_id": "507f1f77bcf86cd799439021",
        "sub_category_id": "SUBCAT001",
        "sub_category_name": "Mobile Phones",
        "sub_category_code": "MOBILE",
        "category_id": "507f1f77bcf86cd799439011",
        "image_url": "https://example.com/images/mobile.jpg",
        "is_active": true
      }
    ]
  },
  {
    "_id": "507f1f77bcf86cd799439012",
    "category_id": "CAT002",
    "category_name": "Clothing",
    "category_code": "CLOTH",
    "image_url": "https://example.com/images/clothing.jpg",
    "sub_categories": []
  }
]
```

**Note:** Each category object now includes a `sub_categories` array containing all active subcategories for that category.

---

## 2. GET CATEGORY BY ID

**Public Endpoint - No Authentication Required**

### Request

```bash
curl -X GET 'http://localhost:1010/api/categories/507f1f77bcf86cd799439011' \
  -H 'Content-Type: application/json'
```

### Response

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "category_id": "CAT001",
  "category_name": "Electronics",
  "category_code": "ELEC",
  "image_url": "https://example.com/images/electronics.jpg",
  "sub_categories": [
    {
      "_id": "507f1f77bcf86cd799439021",
      "sub_category_id": "SUBCAT001",
      "sub_category_name": "Mobile Phones",
      "sub_category_code": "MOBILE",
      "category_id": "507f1f77bcf86cd799439011",
      "image_url": "https://example.com/images/mobile.jpg",
      "is_active": true
    }
  ]
}
```

**Note:** The category object includes a `sub_categories` array containing all active subcategories for this category.

---

## 3. CREATE CATEGORY

### Minimal Request (Only Mandatory Fields)

```bash
curl -X POST 'http://localhost:1010/api/categories' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "category_id": "CAT001",
    "category_name": "Electronics",
    "category_code": "ELEC"
  }'
```

### Full Request (All Fields)

```bash
curl -X POST 'http://localhost:1010/api/categories' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "category_id": "CAT002",
    "category_name": "Clothing",
    "category_code": "CLOTH",
    "image_url": "https://example.com/images/clothing.jpg"
  }'
```

### Response (201 Created)

```json
{
  "_id": "507f1f77bcf86cd799439013",
  "category_id": "CAT002",
  "category_name": "Clothing",
  "category_code": "CLOTH",
  "image_url": "https://example.com/images/clothing.jpg"
}
```

---

## 4. UPDATE CATEGORY

### Partial Update (Update Only Specific Fields)

```bash
curl -X PUT 'http://localhost:1010/api/categories/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "category_name": "Updated Category Name",
    "image_url": "https://example.com/images/updated-category.jpg"
  }'
```

### Full Update (Update Multiple Fields)

```bash
curl -X PUT 'http://localhost:1010/api/categories/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "category_name": "Updated Electronics",
    "category_code": "ELEC_UPD",
    "image_url": "https://example.com/images/updated-electronics.jpg"
  }'
```

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "category_id": "CAT001",
  "category_name": "Updated Electronics",
  "category_code": "ELEC_UPD",
  "image_url": "https://example.com/images/updated-electronics.jpg"
}
```

---

## 5. DELETE CATEGORY

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/categories/507f1f77bcf86cd799439011' \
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
  "error": "Missing required fields: category_id, category_name, category_code"
}
```

### 400 Bad Request (Duplicate)

```json
{
  "error": "category_id already exists"
}
```

or

```json
{
  "error": "category_code already exists"
}
```

### 404 Not Found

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
curl -X POST 'http://localhost:1010/api/categories' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"category_id":"CAT001","category_name":"Category Name","category_code":"CAT"}'
```

### Update Category Name Only

```bash
curl -X PUT 'http://localhost:1010/api/categories/CATEGORY_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"category_name":"Updated Name"}'
```

### Get All Categories

```bash
curl -X GET 'http://localhost:1010/api/categories'
```

### Delete Category

```bash
curl -X DELETE 'http://localhost:1010/api/categories/CATEGORY_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Field Notes

### category_id

- Must be unique
- String type
- Example: `"CAT001"`, `"CAT002"`

### category_name

- Display name for the category
- String type
- Example: `"Electronics"`, `"Clothing"`

### category_code

- Short code for the category
- Must be unique
- String type
- Example: `"ELEC"`, `"CLOTH"`

### image_url

- Optional image URL for category
- String type
- Example: `"https://example.com/images/category.jpg"`

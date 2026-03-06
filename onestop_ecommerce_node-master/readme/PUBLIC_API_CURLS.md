# Public API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/public
```

## Authentication

**All endpoints in this section are PUBLIC - No Authentication Required**

These APIs are available for all users without requiring authentication tokens.

---

## 1. SEARCH PRODUCTS

**Public Endpoint - No Authentication Required**

Search and filter products based on various criteria. Only active and approved products are returned.

### Request

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?name=laptop&category_id=507f1f77bcf86cd799439011&min_price=100&max_price=1000' \
  -H 'Content-Type: application/json'
```

### Available Query Parameters (All Optional)

| Parameter               | Type         | Description                                              | Example                                                           |
| ----------------------- | ------------ | -------------------------------------------------------- | ----------------------------------------------------------------- |
| `name`                  | String       | Search products by name (case-insensitive partial match) | `?name=laptop`                                                    |
| `category_id`           | ObjectId     | Filter by single category ID (backward compatible)       | `?category_id=507f1f77bcf86cd799439011`                           |
| `category_ids`          | Array        | Filter by multiple category IDs                          | `?category_ids=ID1&category_ids=ID2&category_ids=ID3`             |
| `sub_category_id`       | ObjectId     | Filter by single subcategory ID (backward compatible)    | `?sub_category_id=507f1f77bcf86cd799439011`                       |
| `sub_category_ids`      | Array        | Filter by multiple subcategory IDs                       | `?sub_category_ids=ID1&sub_category_ids=ID2&sub_category_ids=ID3` |
| `colors`                | String/Array | Filter by colors (comma-separated or array)              | `?colors=#FF0000,#00FF00` or `?colors=#FF0000`                    |
| `sizes`                 | String/Array | Filter by sizes (comma-separated or array)               | `?sizes=small,medium` or `?sizes=large`                           |
| `min_price`             | Number       | Minimum price filter                                     | `?min_price=100`                                                  |
| `max_price`             | Number       | Maximum price filter                                     | `?max_price=1000`                                                 |
| `in_stock`              | Boolean      | Filter by stock availability                             | `?in_stock=true`                                                  |
| `is_support_for_rental` | Boolean      | Filter by rental support                                 | `?is_support_for_rental=true`                                     |
| `is_allow_return`       | Boolean      | Filter by return policy                                  | `?is_allow_return=true`                                           |

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "product_id": "PROD123",
    "name": "Laptop Computer",
    "price": 999.99,
    "discount_in_percentage": 10,
    "in_stock": true,
    "is_active": true,
    "status": "APPROVED",
    "quantity": 50,
    "colors": "#333333,#FF0000",
    "is_allow_return": true,
    "category_id": "507f1f77bcf86cd799439011",
    "sizes": {
      "small": 10,
      "medium": 20,
      "large": 15
    },
    "thumbnail_url": "https://example.com/thumb.jpg",
    "image_urls": [
      "https://example.com/img1.jpg",
      "https://example.com/img2.jpg"
    ],
    "is_support_for_rental": false,
    "product_desc": "High-performance laptop",
    "offer_details": {
      "type": "seasonal",
      "valid_until": "2024-12-31"
    },
    "created_by": "507f1f77bcf86cd799439012",
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_by": "507f1f77bcf86cd799439012",
    "updated_date": "2024-01-01T00:00:00.000Z"
  }
]
```

---

## Search Examples

### Search by Name Only

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?name=laptop' \
  -H 'Content-Type: application/json'
```

### Search by Single Category

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?category_id=507f1f77bcf86cd799439011' \
  -H 'Content-Type: application/json'
```

### Search by Multiple Categories

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?category_ids=507f1f77bcf86cd799439011&category_ids=507f1f77bcf86cd799439012&category_ids=507f1f77bcf86cd799439013' \
  -H 'Content-Type: application/json'
```

### Search by Multiple Subcategories

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?sub_category_ids=507f1f77bcf86cd799439011&sub_category_ids=507f1f77bcf86cd799439012&sub_category_ids=507f1f77bcf86cd799439013' \
  -H 'Content-Type: application/json'
```

### Search by Categories and Subcategories Combined

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?category_ids=507f1f77bcf86cd799439011&category_ids=507f1f77bcf86cd799439012&sub_category_ids=507f1f77bcf86cd799439013&sub_category_ids=507f1f77bcf86cd799439014&in_stock=true' \
  -H 'Content-Type: application/json'
```

### Search by Price Range

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?min_price=100&max_price=500' \
  -H 'Content-Type: application/json'
```

### Search by Colors

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?colors=#FF0000,#00FF00' \
  -H 'Content-Type: application/json'
```

### Search by Sizes

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?sizes=small,medium' \
  -H 'Content-Type: application/json'
```

### Search by Stock Availability

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?in_stock=true' \
  -H 'Content-Type: application/json'
```

### Combined Filters

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?name=laptop&category_id=507f1f77bcf86cd799439011&min_price=500&max_price=1500&in_stock=true&colors=#FF0000&sizes=medium' \
  -H 'Content-Type: application/json'
```

### Search Products with Rental Support

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?is_support_for_rental=true' \
  -H 'Content-Type: application/json'
```

### Search Products with Return Policy

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?is_allow_return=true' \
  -H 'Content-Type: application/json'
```

---

## Important Notes

1. **Default Filters**: The search automatically filters to only return:

   - Products with `is_active: true`
   - Products with `status: "APPROVED"`

2. **Name Search**: The name filter uses case-insensitive partial matching. Searching for "lap" will match "Laptop", "LAPTOP", etc.

3. **Colors Filter**:

   - Can accept comma-separated values: `?colors=#FF0000,#00FF00`
   - Or single value: `?colors=#FF0000`
   - Matches if the product's colors string contains any of the specified colors

4. **Category Filters**:

   - `category_id`: Single category ID (backward compatible)
   - `category_ids`: Multiple category IDs - use `?category_ids=ID1&category_ids=ID2&category_ids=ID3`
   - Products matching ANY of the specified categories will be returned

5. **Subcategory Filters**:

   - `sub_category_id`: Single subcategory ID (backward compatible)
   - `sub_category_ids`: Multiple subcategory IDs - use `?sub_category_ids=ID1&sub_category_ids=ID2&sub_category_ids=ID3`
   - Products matching ANY of the specified subcategories will be returned

6. **Sizes Filter**:

   - Can accept comma-separated values: `?sizes=small,medium`
   - Or single value: `?sizes=large`
   - Matches if the product has the specified size(s) in its sizes object

7. **Price Range**:

   - Use `min_price` for minimum price
   - Use `max_price` for maximum price
   - Can use both together: `?min_price=100&max_price=1000`

8. **Boolean Filters**:

   - Accept `true` or `false` as string or boolean
   - Examples: `?in_stock=true`, `?in_stock=false`

9. **Multiple Category/Subcategory IDs**:
   - When using `category_ids` or `sub_category_ids`, repeat the parameter for each ID
   - Example: `?category_ids=ID1&category_ids=ID2&category_ids=ID3`
   - The API will return products that match ANY of the specified IDs (OR logic)

---

## Error Responses

### 500 Internal Server Error

```json
{
  "error": "Internal server error"
}
```

---

## Quick Reference

### Basic Search by Name

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?name=product_name'
```

### Search with Multiple Filters

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?name=laptop&min_price=500&max_price=1500&in_stock=true'
```

### Search by Category and Price

```bash
curl -X GET 'http://localhost:1010/api/public/search-products?category_id=CATEGORY_ID&min_price=100&max_price=500'
```

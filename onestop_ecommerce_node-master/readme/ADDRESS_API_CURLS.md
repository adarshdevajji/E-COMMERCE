# Address API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/addresses
```

## Authentication

**All Endpoints Require Authentication**

Include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## Field Reference

### Mandatory Fields (for CREATE)

- `full_name` (String) - Full name of the recipient
- `phone` (String) - Contact phone number
- `address_line1` (String) - Primary address line
- `city` (String) - City name
- `state` (String) - State/Province name
- `postal_code` (String) - Postal/ZIP code
- `country` (String) - Country name (default: "India")

### Optional Fields

- `address_type` (String, enum: "HOME", "WORK", "OTHER", default: "HOME") - Type of address
- `address_line2` (String) - Secondary address line (apartment, building, etc.)
- `is_default` (Boolean, default: false) - Set as default address

---

## 1. GET ALL USER ADDRESSES

### Request

```bash
curl -X GET 'http://localhost:1010/api/addresses' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "user_id": "507f1f77bcf86cd799439012",
    "address_type": "HOME",
    "full_name": "John Doe",
    "phone": "1234567890",
    "address_line1": "123 Main Street",
    "address_line2": "Apartment 4B",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "country": "India",
    "is_default": true,
    "is_active": true,
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_date": "2024-01-01T00:00:00.000Z"
  },
  {
    "_id": "507f1f77bcf86cd799439012",
    "user_id": "507f1f77bcf86cd799439012",
    "address_type": "WORK",
    "full_name": "John Doe",
    "phone": "1234567890",
    "address_line1": "456 Business Park",
    "address_line2": "Floor 5",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400002",
    "country": "India",
    "is_default": false,
    "is_active": true,
    "created_date": "2024-01-02T00:00:00.000Z",
    "updated_date": "2024-01-02T00:00:00.000Z"
  }
]
```

**Note:** Addresses are sorted by `is_default` (default first) and `created_date` (newest first).

---

## 2. GET ADDRESS BY ID

### Request

```bash
curl -X GET 'http://localhost:1010/api/addresses/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "user_id": "507f1f77bcf86cd799439012",
  "address_type": "HOME",
  "full_name": "John Doe",
  "phone": "1234567890",
  "address_line1": "123 Main Street",
  "address_line2": "Apartment 4B",
  "city": "Mumbai",
  "state": "Maharashtra",
  "postal_code": "400001",
  "country": "India",
  "is_default": true,
  "is_active": true,
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

---

## 3. CREATE ADDRESS

### Minimal Request (Only Mandatory Fields)

```bash
curl -X POST 'http://localhost:1010/api/addresses' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "full_name": "John Doe",
    "phone": "1234567890",
    "address_line1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "country": "India"
  }'
```

### Full Request (All Fields)

```bash
curl -X POST 'http://localhost:1010/api/addresses' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "address_type": "HOME",
    "full_name": "John Doe",
    "phone": "1234567890",
    "address_line1": "123 Main Street",
    "address_line2": "Apartment 4B",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "country": "India",
    "is_default": true
  }'
```

### Response (201 Created)

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "user_id": "507f1f77bcf86cd799439012",
  "address_type": "HOME",
  "full_name": "John Doe",
  "phone": "1234567890",
  "address_line1": "123 Main Street",
  "address_line2": "Apartment 4B",
  "city": "Mumbai",
  "state": "Maharashtra",
  "postal_code": "400001",
  "country": "India",
  "is_default": true,
  "is_active": true,
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

**Note:** If `is_default: true`, all other addresses for the user will be set to `is_default: false`.

---

## 4. UPDATE ADDRESS

### Partial Update (Update Only Specific Fields)

```bash
curl -X PUT 'http://localhost:1010/api/addresses/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "full_name": "John Updated",
    "phone": "9876543210"
  }'
```

### Full Update (Update Multiple Fields)

```bash
curl -X PUT 'http://localhost:1010/api/addresses/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "address_type": "WORK",
    "full_name": "John Doe",
    "phone": "9876543210",
    "address_line1": "456 Business Park",
    "address_line2": "Floor 5",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400002",
    "country": "India"
  }'
```

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "user_id": "507f1f77bcf86cd799439012",
  "address_type": "WORK",
  "full_name": "John Doe",
  "phone": "9876543210",
  "address_line1": "456 Business Park",
  "address_line2": "Floor 5",
  "city": "Mumbai",
  "state": "Maharashtra",
  "postal_code": "400002",
  "country": "India",
  "is_default": false,
  "is_active": true,
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-02T00:00:00.000Z"
}
```

---

## 5. DELETE ADDRESS

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/addresses/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response (204 No Content)

No response body

**Note:** This is a soft delete - sets `is_active: false`. The address won't appear in GET requests but remains in database.

---

## 6. SET DEFAULT ADDRESS

### Request

```bash
curl -X PUT 'http://localhost:1010/api/addresses/507f1f77bcf86cd799439011/set-default' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "user_id": "507f1f77bcf86cd799439012",
  "address_type": "HOME",
  "full_name": "John Doe",
  "phone": "1234567890",
  "address_line1": "123 Main Street",
  "city": "Mumbai",
  "state": "Maharashtra",
  "postal_code": "400001",
  "country": "India",
  "is_default": true,
  "is_active": true,
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_date": "2024-01-02T00:00:00.000Z"
}
```

**Note:** Setting an address as default automatically unsets all other default addresses for the user.

---

## Error Responses

### 400 Bad Request (Missing Fields)

```json
{
  "error": "Missing required fields: full_name, phone, address_line1, city, state, postal_code, country"
}
```

### 400 Bad Request (Invalid Address Type)

```json
{
  "error": "Invalid address_type. Must be one of: HOME, WORK, OTHER"
}
```

### 404 Not Found

```json
{
  "error": "Address not found"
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
curl -X POST 'http://localhost:1010/api/addresses' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"full_name":"John Doe","phone":"1234567890","address_line1":"123 Main St","city":"Mumbai","state":"Maharashtra","postal_code":"400001","country":"India"}'
```

### Get All Addresses

```bash
curl -X GET 'http://localhost:1010/api/addresses' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Set Default Address

```bash
curl -X PUT 'http://localhost:1010/api/addresses/ADDRESS_ID/set-default' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Update Address

```bash
curl -X PUT 'http://localhost:1010/api/addresses/ADDRESS_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"full_name":"Updated Name"}'
```

### Delete Address

```bash
curl -X DELETE 'http://localhost:1010/api/addresses/ADDRESS_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Field Notes

### address_type

- Enum values: `"HOME"`, `"WORK"`, `"OTHER"`
- Default: `"HOME"`
- Used for categorization of addresses

### is_default

- Boolean flag to mark default address
- Only one address can be default at a time
- Setting a new default automatically unsets the previous default
- Default addresses appear first in GET requests

### is_active

- Boolean flag for soft delete
- When `false`, address won't appear in GET requests
- Addresses are never hard deleted (for order history)

### Usage in Orders and Rentals

Addresses are referenced by `_id` in:
- Orders: `shipping_address_id`
- Rentals: `shipping_address_id`

This allows reusing addresses across multiple orders/rentals while maintaining historical records.


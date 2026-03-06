# Admin Rental Management API - CURL Examples

## Base URL

```
http://localhost:1010/api/admin/rentals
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

- **Admin can view and manage ANY rental** (regardless of who created it)
- This allows admins to:
  - View all rentals for refund processing
  - Manage rental statuses
  - Process refunds
  - Assess damages
  - Monitor rental activity

---

## Query Parameters (Filters)

All query parameters are optional:

- `created_by` (ObjectId) - Filter by user/renter ID
- `rental_status` (String) - Filter by status: "PENDING_PAYMENT", "ACTIVE", "PARTIALLY_RETURNED", "COMPLETED", "CANCELLED", "PAYMENT_FAILED"
- `payment_status` (String) - Filter by payment status: "PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"
- `security_deposit_refund_status` (String) - Filter by refund status: "NONE", "PENDING", "PROCESSED", "PARTIALLY_PROCESSED", "FAILED"
- `product_id` (ObjectId) - Filter by product ID (in rental_items)
- `rental_start_date_from` (Date) - Filter rentals starting from this date
- `rental_start_date_to` (Date) - Filter rentals starting until this date
- `rental_end_date_from` (Date) - Filter rentals ending from this date
- `rental_end_date_to` (Date) - Filter rentals ending until this date
- `created_date_from` (Date) - Filter rentals created from this date
- `created_date_to` (Date) - Filter rentals created until this date
- `sort` (String) - Sort order: "newest" (default) or "oldest"
- `sort_by` (String) - Field to sort by (default: "created_date")

**Results are sorted by newest first by default** (created_date descending)

---

## 1. GET ALL RENTALS (Admin)

**Admin Only - Returns All Rentals**

### Request

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Request with Filters

**Filter by Status:**

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?rental_status=ACTIVE' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

**Filter by User:**

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?created_by=507f1f77bcf86cd799439012' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

**Filter by Payment Status:**

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?payment_status=PAID' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

**Filter by Refund Status:**

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?security_deposit_refund_status=PENDING' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

**Filter by Date Range:**

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?rental_start_date_from=2025-01-01&rental_start_date_to=2025-12-31' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

**Multiple Filters:**

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?rental_status=COMPLETED&security_deposit_refund_status=PENDING&sort=oldest' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "rental_items": [
      {
        "rental_item_id": "unique-uuid",
        "product_id": {
          "_id": "507f1f77bcf86cd799439020",
          "name": "Product Name",
          "price": 99.99
        },
        "quantity": 2,
        "rental_price": 500,
        "security_deposit": 1000,
        "return_status": "RETURNED"
      }
    ],
    "created_by": {
      "_id": "507f1f77bcf86cd799439012",
      "firstname": "John",
      "lastname": "Doe",
      "email": "john@example.com"
    },
    "rental_start_date": "2025-01-15T00:00:00.000Z",
    "rental_end_date": "2025-01-20T00:00:00.000Z",
    "rental_status": "COMPLETED",
    "payment_status": "PAID",
    "total_rental_amount": 1000,
    "total_security_deposit": 2000,
    "total_amount": 3000,
    "security_deposit_refund_status": "PENDING",
    "security_deposit_refund_amount": 0,
    "created_date": "2025-01-10T00:00:00.000Z"
  }
]
```

---

## 2. GET RENTAL BY ID (Admin)

**Admin Only - Can View Any Rental**

### Request

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "rental_items": [
    {
      "rental_item_id": "unique-uuid",
      "product_id": {
        "_id": "507f1f77bcf86cd799439020",
        "name": "Product Name"
      },
      "quantity": 2,
      "rental_price": 500,
      "security_deposit": 1000,
      "return_status": "RETURNED",
      "damage_assessment": {
        "assessed": true,
        "assessed_by": {
          "_id": "507f1f77bcf86cd799439013",
          "firstname": "Admin",
          "lastname": "User"
        },
        "damage_amount": 200,
        "notes": "Minor scratches"
      }
    }
  ],
  "created_by": {
    "_id": "507f1f77bcf86cd799439012",
    "firstname": "John",
    "lastname": "Doe",
    "email": "john@example.com"
  },
  "rental_status": "COMPLETED",
  "payment_status": "PAID",
  "total_rental_amount": 1000,
  "total_security_deposit": 2000,
  "total_amount": 3000,
  "security_deposit_refund_status": "PROCESSED",
  "security_deposit_refund_amount": 1800,
  "security_deposit_deduction_amount": 200
}
```

---

## 3. PROCESS REFUND (Admin)

**Admin Only - Process Refund for Any Rental**

This endpoint allows admins to process refunds for rentals. This is typically used after damage assessment or for manual refund processing.

### Request

```bash
curl -X PUT 'http://localhost:1010/api/admin/rentals/507f1f77bcf86cd799439011/refund' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "refund_amount": 1800,
    "refund_reason": "Security deposit refund after damage assessment"
  }'
```

### Request Body

- `refund_amount` (Number, optional) - Refund amount (defaults to rental total_amount if not provided)
- `refund_reason` (String, optional) - Reason for refund

### Response (200 OK)

```json
{
  "message": "Refund processed successfully",
  "success": true,
  "rental": {
    "_id": "507f1f77bcf86cd799439011",
    "refund_status": "PROCESSED",
    "refund_amount": 1800,
    "refund_reason": "Security deposit refund after damage assessment",
    "refund_date": "2025-01-25T10:30:00.000Z",
    ...
  }
}
```

---

## Filter Examples

### Get Active Rentals

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?rental_status=ACTIVE' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Get Rentals Needing Refund

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?security_deposit_refund_status=PENDING&rental_status=COMPLETED' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Get Rentals by User

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?created_by=507f1f77bcf86cd799439012' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Get Rentals for Specific Product

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?product_id=507f1f77bcf86cd799439020' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Get Rentals in Date Range

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals?rental_start_date_from=2025-01-01&rental_end_date_to=2025-12-31' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

---

## Use Cases

1. **Refund Management**: Filter by `security_deposit_refund_status=PENDING` to find rentals needing refunds
2. **Active Rentals**: Filter by `rental_status=ACTIVE` to monitor current rentals
3. **User Rentals**: Filter by `created_by=USER_ID` to see all rentals for a specific user
4. **Product Rentals**: Filter by `product_id=PRODUCT_ID` to see all rentals for a specific product
5. **Date Analysis**: Filter by date ranges to analyze rental patterns
6. **Payment Issues**: Filter by `payment_status=FAILED` to find payment issues

---

## Related Endpoints

### Damage Assessment

To assess damage and adjust security deposit refund, use:

```bash
PUT /api/rentals/:id/assess-damage
```

See Rental API documentation for details.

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
  "error": "Rental not found"
}
```

---

## Quick Reference

### Get All Rentals

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Get Rental by ID

```bash
curl -X GET 'http://localhost:1010/api/admin/rentals/RENTAL_ID' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN'
```

### Process Refund

```bash
curl -X PUT 'http://localhost:1010/api/admin/rentals/RENTAL_ID/refund' \
  -H 'Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"refund_amount":1800,"refund_reason":"Refund processed"}'
```

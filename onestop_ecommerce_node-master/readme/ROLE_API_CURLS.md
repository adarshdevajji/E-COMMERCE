# Role API - CURL Examples & Field Reference

## Base URL

```
http://localhost:1010/api/roles
```

## Authentication & Access Control

**All endpoints require Admin Authentication**

**Important:** All role management operations require **admin role**. Only admins can view, create, update, or delete roles.

Include the access token in the Authorization header:

```
Authorization: Bearer YOUR_ADMIN_ACCESS_TOKEN
```

---

## Field Reference

### Mandatory Fields (for CREATE)

- `role_id` (String, unique) - Custom role ID
- `role_name` (String, unique) - Role name (unique identifier)
- `role_display_name` (String) - Display name for the role

### Optional Fields

- `is_active` (Boolean, default: true) - Role active status
- `created_by` (ObjectId) - User ID who created (auto-set from token)
- `created_date` (Date) - Creation date (auto-set)
- `updated_by` (ObjectId) - User ID who updated (auto-set from token)
- `updated_date` (Date) - Update date (auto-set)

---

## 1. GET ALL ROLES

### Request

```bash
curl -X GET 'http://localhost:1010/api/roles' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "role_id": "ROLE001",
    "role_name": "admin",
    "role_display_name": "Administrator",
    "is_active": true,
    "created_by": "507f1f77bcf86cd799439012",
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_by": "507f1f77bcf86cd799439012",
    "updated_date": "2024-01-01T00:00:00.000Z"
  },
  {
    "_id": "507f1f77bcf86cd799439013",
    "role_id": "ROLE002",
    "role_name": "user",
    "role_display_name": "User",
    "is_active": true,
    "created_by": "507f1f77bcf86cd799439012",
    "created_date": "2024-01-01T00:00:00.000Z",
    "updated_by": "507f1f77bcf86cd799439012",
    "updated_date": "2024-01-01T00:00:00.000Z"
  }
]
```

---

## 2. GET ROLE BY ID

### Request

```bash
curl -X GET 'http://localhost:1010/api/roles/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

### Response

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "role_id": "ROLE001",
  "role_name": "admin",
  "role_display_name": "Administrator",
  "is_active": true,
  "created_by": "507f1f77bcf86cd799439012",
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_by": "507f1f77bcf86cd799439012",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

---

## 3. CREATE ROLE

### Minimal Request (Only Mandatory Fields)

```bash
curl -X POST 'http://localhost:1010/api/roles' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "role_id": "ROLE001",
    "role_name": "admin",
    "role_display_name": "Administrator"
  }'
```

### Full Request (All Fields)

```bash
curl -X POST 'http://localhost:1010/api/roles' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "role_id": "ROLE002",
    "role_name": "user",
    "role_display_name": "User",
    "is_active": true
  }'
```

### Response (201 Created)

```json
{
  "_id": "507f1f77bcf86cd799439013",
  "role_id": "ROLE002",
  "role_name": "user",
  "role_display_name": "User",
  "is_active": true,
  "created_by": "507f1f77bcf86cd799439012",
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_by": "507f1f77bcf86cd799439012",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

---

## 4. UPDATE ROLE

### Partial Update (Update Only Specific Fields)

```bash
curl -X PUT 'http://localhost:1010/api/roles/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "role_display_name": "Updated Administrator",
    "is_active": false
  }'
```

### Full Update (Update Multiple Fields)

```bash
curl -X PUT 'http://localhost:1010/api/roles/507f1f77bcf86cd799439011' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{
    "role_name": "super_admin",
    "role_display_name": "Super Administrator",
    "is_active": true
  }'
```

### Response (200 OK)

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "role_id": "ROLE001",
  "role_name": "super_admin",
  "role_display_name": "Super Administrator",
  "is_active": true,
  "created_by": "507f1f77bcf86cd799439012",
  "created_date": "2024-01-01T00:00:00.000Z",
  "updated_by": "507f1f77bcf86cd799439012",
  "updated_date": "2024-01-01T00:00:00.000Z"
}
```

---

## 5. DELETE ROLE

### Request

```bash
curl -X DELETE 'http://localhost:1010/api/roles/507f1f77bcf86cd799439011' \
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
  "error": "Missing required fields: role_id, role_name, role_display_name"
}
```

### 400 Bad Request (Duplicate)

```json
{
  "error": "role_id already exists"
}
```

or

```json
{
  "error": "role_name already exists"
}
```

### 404 Not Found

```json
{
  "error": "Role not found"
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
curl -X POST 'http://localhost:1010/api/roles' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"role_id":"ROLE001","role_name":"admin","role_display_name":"Administrator"}'
```

### Update Role Display Name Only

```bash
curl -X PUT 'http://localhost:1010/api/roles/ROLE_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"role_display_name":"Updated Display Name"}'
```

### Get All Roles

```bash
curl -X GET 'http://localhost:1010/api/roles' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

### Delete Role

```bash
curl -X DELETE 'http://localhost:1010/api/roles/ROLE_ID' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

---

## Field Notes

### role_id

- Must be unique
- String type
- Example: `"ROLE001"`, `"ROLE002"`

### role_name

- Must be unique
- Used as identifier for the role
- String type
- Example: `"admin"`, `"user"`, `"manager"`

### role_display_name

- Display name shown to users
- String type
- Example: `"Administrator"`, `"User"`, `"Manager"`

### is_active

- Boolean flag to enable/disable role
- Default: `true`
- Example: `true`, `false`

---

## Common Role Examples

### Admin Role

```json
{
  "role_id": "ROLE001",
  "role_name": "admin",
  "role_display_name": "Administrator",
  "is_active": true
}
```

### User Role

```json
{
  "role_id": "ROLE002",
  "role_name": "user",
  "role_display_name": "User",
  "is_active": true
}
```

### Manager Role

```json
{
  "role_id": "ROLE003",
  "role_name": "manager",
  "role_display_name": "Manager",
  "is_active": true
}
```

# User API Documentation

This document provides comprehensive API documentation for User management, including registration, login, OTP verification, and user profile management.

## Base URL

```
http://localhost:1010/api/users
```

## Table of Contents

1. [User Registration](#1-user-registration)
2. [OTP Verification](#2-otp-verification)
3. [Resend OTP](#3-resend-otp)
4. [User Login](#4-user-login)
5. [Get User Profile](#5-get-user-profile)
6. [Get All Users](#6-get-all-users)
7. [Get User by ID](#7-get-user-by-id)
8. [Update User](#8-update-user)
9. [Delete User](#9-delete-user)

---

## 1. User Registration

Register a new user. An OTP will be sent to the provided email address for verification.

**Endpoint:** `POST /api/users/register`

**Authentication:** Not required

**Request Body:**

```json
{
  "firstname": "John",
  "lastname": "Doe",
  "email": "john.doe@example.com",
  "password": "SecurePassword123",
  "gender": "male"
}
```

**Note:**

- `username` is **optional** - if not provided, it will be auto-generated from the email (part before @)
- If `username` is provided, it must be unique
- Auto-generated username format: email prefix (e.g., `john.doe` from `john.doe@example.com`)
- If auto-generated username already exists, numbers will be appended (e.g., `john.doe1`, `john.doe2`)

**Response (201 Created):**

```json
{
  "message": "Registration successful. Please check your email for OTP verification code.",
  "user": {
    "_id": "69319e9448fde099eac40449",
    "user_id": "USRABC123XYZ",
    "firstname": "John",
    "lastname": "Doe",
    "username": "johndoe",
    "email": "john.doe@example.com",
    "gender": "male",
    "email_verified": false,
    "is_active": true,
    "role_id": {
      "_id": "...",
      "role_name": "user",
      "role_display_name": "User"
    },
    "created_date": "2025-01-15T10:30:00.000Z"
  },
  "email_verified": false,
  "requires_otp_verification": true
}
```

**Special Case - Email Already Exists (Not Verified):**
If the email is already registered but not verified, the system will resend the OTP:

```json
{
  "message": "Email already registered but not verified. OTP sent to your email.",
  "user_id": "69319e9448fde099eac40449",
  "email_verified": false,
  "requires_otp_verification": true
}
```

**cURL Example (without username - auto-generated):**

```bash
curl -X POST http://localhost:1010/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "firstname": "John",
    "lastname": "Doe",
    "email": "john.doe@example.com",
    "password": "SecurePassword123",
    "gender": "male"
  }'
```

**cURL Example (with custom username):**

```bash
curl -X POST http://localhost:1010/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "firstname": "John",
    "lastname": "Doe",
    "username": "johndoe",
    "email": "john.doe@example.com",
    "password": "SecurePassword123",
    "gender": "male"
  }'
```

**Username Auto-Generation Examples:**

- Email: `john.doe@example.com` → Username: `john.doe`
- Email: `john.doe@example.com` (if `john.doe` exists) → Username: `john.doe1`
- Email: `user+123@gmail.com` → Username: `user123` (special chars removed)
- Email: `test.user.name@domain.com` → Username: `test.user.name` (truncated to 30 chars if needed)

**Error Responses:**

- `400 Bad Request`: Missing required fields, invalid email format, invalid gender, username/email already exists (and verified)
- `500 Internal Server Error`: Server error

**Required Fields:**

- `firstname` (required)
- `lastname` (required)
- `email` (required, must be valid email format)
- `password` (required)
- `gender` (required, must be: "male", "female", or "others")

**Optional Fields:**

- `username` (optional - auto-generated from email if not provided)

---

## 2. OTP Verification

Verify the OTP code sent to the user's email and activate the account.

**Endpoint:** `POST /api/users/verify-otp`

**Authentication:** Not required

**Request Body:**

```json
{
  "user_id": "69319e9448fde099eac40449",
  "otp": "123456"
}
```

**Response (200 OK):**

```json
{
  "message": "Email verified successfully. Account activated.",
  "user": {
    "_id": "69319e9448fde099eac40449",
    "user_id": "USRABC123XYZ",
    "firstname": "John",
    "lastname": "Doe",
    "username": "johndoe",
    "email": "john.doe@example.com",
    "gender": "male",
    "email_verified": true,
    "is_active": true,
    "role_id": {
      "_id": "...",
      "role_name": "user",
      "role_display_name": "User"
    }
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL Example:**

```bash
curl -X POST http://localhost:1010/api/users/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "69319e9448fde099eac40449",
    "otp": "123456"
  }'
```

**Error Responses:**

- `400 Bad Request`: Missing fields, invalid OTP, OTP expired, max attempts exceeded, OTP already used
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

**Notes:**

- OTP expires after 10 minutes (configurable via `OTP_EXPIRY_MINUTES` env variable)
- Maximum 3 verification attempts per OTP
- Once verified, the OTP cannot be reused

---

## 3. Resend OTP

Resend OTP code to user's email address.

**Endpoint:** `POST /api/users/resend-otp`

**Authentication:** Not required

**Request Body:**

```json
{
  "email": "john.doe@example.com"
}
```

**Response (200 OK):**

```json
{
  "message": "OTP has been resent to your email. Please check your inbox.",
  "user_id": "69319e9448fde099eac40449"
}
```

**cURL Example:**

```bash
curl -X POST http://localhost:1010/api/users/resend-otp \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@example.com"
  }'
```

**Error Responses:**

- `400 Bad Request`: Missing email, email already verified
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

---

## 4. User Login

Login with email and password. Email must be verified before login.

**Endpoint:** `POST /api/users/login`

**Authentication:** Not required

**Request Body:**

```json
{
  "email": "john.doe@example.com",
  "password": "SecurePassword123"
}
```

**Response (200 OK):**

```json
{
  "user": {
    "_id": "69319e9448fde099eac40449",
    "user_id": "USRABC123XYZ",
    "firstname": "John",
    "lastname": "Doe",
    "username": "johndoe",
    "email": "john.doe@example.com",
    "gender": "male",
    "email_verified": true,
    "is_active": true,
    "role_id": {
      "_id": "...",
      "role_name": "user",
      "role_display_name": "User"
    }
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**cURL Example:**

```bash
curl -X POST http://localhost:1010/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@example.com",
    "password": "SecurePassword123"
  }'
```

**Error Responses:**

- `400 Bad Request`: Missing fields, invalid password, email not verified
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

**Important Notes:**

- Login now uses **email** instead of username
- Email must be verified (`email_verified: true`) before login
- If email is not verified, user will receive an error message suggesting to verify email first

---

## 5. Get User Profile

Get the authenticated user's profile information.

**Endpoint:** `GET /api/users/me`

**Authentication:** Required (Bearer Token)

**Headers:**

```
Authorization: Bearer <access_token>
```

**Response (200 OK):**

```json
{
  "_id": "69319e9448fde099eac40449",
  "user_id": "USRABC123XYZ",
  "firstname": "John",
  "lastname": "Doe",
  "username": "johndoe",
  "email": "john.doe@example.com",
  "gender": "male",
  "email_verified": true,
  "is_active": true,
  "role_id": {
    "_id": "...",
    "role_name": "user",
    "role_display_name": "User"
  },
  "created_date": "2025-01-15T10:30:00.000Z",
  "updated_date": "2025-01-15T10:30:00.000Z"
}
```

**cURL Example:**

```bash
curl -X GET http://localhost:1010/api/users/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Error Responses:**

- `401 Unauthorized`: Invalid or missing token
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

---

## 6. Get All Users (Admin Only)

Get a list of all users with optional search filters. **This endpoint is restricted to admin users only.**

**Endpoint:** `GET /api/users`

**Authentication:** Required (Bearer Token)

**Authorization:** Admin role required

**Query Parameters (all optional):**

- `name` - Search in firstname and lastname (combined search, case-insensitive)
  - Example: `name=John` will match users with "John" in firstname or lastname, or "John Doe" as full name
- `email` - Search in email (partial or full, case-insensitive)
  - Example: `email=gmail` will match all Gmail addresses
  - Example: `email=john.doe@example.com` will match exact email
- `role_id` - Filter by role ID (exact match)
  - Example: `role_id=692e803b646844b4890aa09e`
- `gender` - Filter by gender: "male", "female", or "others"
  - Example: `gender=male`
- `email_verified` - Filter by verification status: "true" or "false"
  - Example: `email_verified=true`
- `is_active` - Filter by active status: "true" or "false"
  - Example: `is_active=true`
- `limit` - Maximum number of users to return (default: 100, max: 100)
  - Example: `limit=50` - Returns up to 50 users
- `skip` - Number of users to skip for pagination (default: 0)
  - Example: `skip=100` - Skips first 100 users (for page 2)

**Headers:**

```
Authorization: Bearer <access_token>
```

**Response (200 OK):**

```json
{
  "users": [
    {
      "_id": "69319e9448fde099eac40449",
      "user_id": "USRABC123XYZ",
      "firstname": "John",
      "lastname": "Doe",
      "username": "johndoe",
      "email": "john.doe@example.com",
      "gender": "male",
      "email_verified": true,
      "is_active": true,
      "role_id": {
        "_id": "...",
        "role_name": "user",
        "role_display_name": "User"
      },
      "created_date": "2025-01-15T10:30:00.000Z"
    },
    ...
  ],
  "total": 150,
  "limit": 100,
  "skip": 0,
  "hasMore": true
}
```

**Response Fields:**

- `users` - Array of user objects (max 100 per request)
- `total` - Total number of users matching the query (before pagination)
- `limit` - Maximum number of users returned (default: 100, max: 100)
- `skip` - Number of users skipped (for pagination)
- `hasMore` - Boolean indicating if there are more users available

**cURL Examples:**

Get all users:

```bash
curl -X GET http://localhost:1010/api/users \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Search by name (combined firstname and lastname):

```bash
curl -X GET "http://localhost:1010/api/users?name=John" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Search by email (partial):

```bash
curl -X GET "http://localhost:1010/api/users?email=gmail" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Filter by role:

```bash
curl -X GET "http://localhost:1010/api/users?role_id=692e803b646844b4890aa09e" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Filter by gender:

```bash
curl -X GET "http://localhost:1010/api/users?gender=male" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Filter by verification status:

```bash
curl -X GET "http://localhost:1010/api/users?email_verified=true" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Combined filters (multiple filters):

```bash
curl -X GET "http://localhost:1010/api/users?name=John&email_verified=true&gender=male" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Get users with pagination (first 50 users):

```bash
curl -X GET "http://localhost:1010/api/users?limit=50&skip=0" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Get next page (users 51-100):

```bash
curl -X GET "http://localhost:1010/api/users?limit=50&skip=50" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Search with pagination:

```bash
curl -X GET "http://localhost:1010/api/users?name=John&limit=50&skip=0" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Pagination Notes:**

- If no filters are provided, all users are returned (with pagination, max 100 per request)
- Maximum 100 users per request (even if `limit` > 100)
- Default limit is 100 if not specified
- Use `skip` parameter for pagination (e.g., skip=0 for page 1, skip=100 for page 2)
- `hasMore` field indicates if more users are available

**Error Responses:**

- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: Admin role required
- `500 Internal Server Error`: Server error

---

## 7. Get User Statistics (Admin Only)

Get user statistics and counts for admin dashboard. **This endpoint is restricted to admin users only.**

**Endpoint:** `GET /api/users/stats`

**Authentication:** Required (Bearer Token)

**Authorization:** Admin role required

**Headers:**

```
Authorization: Bearer <access_token>
```

**Response (200 OK):**

```json
{
  "total_users": 150,
  "by_gender": {
    "female": 75,
    "male": 70,
    "others": 5
  },
  "by_verification": {
    "verified": 120,
    "non_verified": 30
  },
  "by_status": {
    "active": 145,
    "inactive": 5
  },
  "by_role": [
    {
      "role_id": "692e803b646844b4890aa09e",
      "role_name": "user",
      "role_display_name": "User",
      "count": 140
    },
    {
      "role_id": "692e8045646844b4890aa0a0",
      "role_name": "admin",
      "role_display_name": "Admin",
      "count": 10
    }
  ]
}
```

**cURL Example:**

```bash
curl -X GET http://localhost:1010/api/users/stats \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Error Responses:**

- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: Admin role required
- `500 Internal Server Error`: Server error

**Statistics Included:**

- `total_users` - Total number of users
- `by_gender` - Counts by gender (female, male, others)
- `by_verification` - Counts by email verification status (verified, non_verified)
- `by_status` - Counts by account status (active, inactive)
- `by_role` - Counts by role with role details

---

## 8. Get User by ID

Get a specific user by their ID.

**Endpoint:** `GET /api/users/:id`

**Authentication:** Required (Bearer Token)

**Parameters:**

- `id` (path parameter): User MongoDB `_id`

**Response (200 OK):**

```json
{
  "_id": "69319e9448fde099eac40449",
  "user_id": "USRABC123XYZ",
  "firstname": "John",
  "lastname": "Doe",
  "username": "johndoe",
  "email": "john.doe@example.com",
  "gender": "male",
  "email_verified": true,
  "is_active": true,
  "role_id": {...},
  "created_date": "2025-01-15T10:30:00.000Z"
}
```

**cURL Example:**

```bash
curl -X GET http://localhost:1010/api/users/69319e9448fde099eac40449 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Error Responses:**

- `401 Unauthorized`: Invalid or missing token
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

---

## 9. Update User

Update user information. Users can update their own profile. Admins can update any user.

**Authorization Rules:**

- Users can only update their own profile (matching `id` with their user ID)
- Admins can update any user
- Only admins can update `role_id`

**Endpoint:** `PUT /api/users/:id`

**Authentication:** Required (Bearer Token)

**Parameters:**

- `id` (path parameter): User MongoDB `_id`

**Request Body (all fields optional):**

```json
{
  "firstname": "Jane",
  "lastname": "Smith",
  "username": "janesmith",
  "email": "jane.smith@example.com",
  "gender": "female",
  "role_id": "692e803b646844b4890aa09e"
}
```

**Notes:**

- Password cannot be updated through this endpoint
- `role_id` can only be updated by admins
- Regular users can only update their own profile

**Response (200 OK):**

```json
{
  "_id": "69319e9448fde099eac40449",
  "user_id": "USRABC123XYZ",
  "firstname": "Jane",
  "lastname": "Smith",
  "username": "janesmith",
  "email": "jane.smith@example.com",
  "gender": "female",
  "email_verified": true,
  "is_active": true,
  "role_id": {...},
  "updated_date": "2025-01-15T11:00:00.000Z"
}
```

**cURL Example:**

```bash
curl -X PUT http://localhost:1010/api/users/69319e9448fde099eac40449 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "firstname": "Jane",
    "lastname": "Smith"
  }'
```

**Error Responses:**

- `400 Bad Request`: Invalid gender, duplicate email/username, invalid role_id
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: Cannot update another user's profile or assign roles without admin privileges
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

---

## 10. Assign Role to User (Admin Only)

Assign or update a user's role. **This endpoint is restricted to admin users only.**

**Endpoint:** `PUT /api/users/:id/role`

**Authentication:** Required (Bearer Token)

**Authorization:** Admin role required

**Parameters:**

- `id` (path parameter): User MongoDB `_id`

**Request Body:**

```json
{
  "role_id": "692e803b646844b4890aa09e"
}
```

**Response (200 OK):**

```json
{
  "message": "Role assigned successfully",
  "user": {
    "_id": "69319e9448fde099eac40449",
    "user_id": "USRABC123XYZ",
    "firstname": "John",
    "lastname": "Doe",
    "username": "johndoe",
    "email": "john.doe@example.com",
    "role_id": {
      "_id": "692e803b646844b4890aa09e",
      "role_name": "admin",
      "role_display_name": "Admin"
    },
    "email_verified": true,
    "is_active": true
  }
}
```

**cURL Example:**

```bash
curl -X PUT http://localhost:1010/api/users/69319e9448fde099eac40449/role \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "role_id": "692e803b646844b4890aa09e"
  }'
```

**Error Responses:**

- `400 Bad Request`: Missing role_id, invalid role_id, role not found, inactive role
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: Admin role required
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

**Notes:**

- Only admins can assign roles
- Role must exist and be active
- You can also use the general update endpoint (`PUT /api/users/:id`) with `role_id` if you're an admin

---

## 11. Delete User (Admin Only)

Delete a user account. **This endpoint is restricted to admin users only.**

**Endpoint:** `DELETE /api/users/:id`

**Authentication:** Required (Bearer Token)

**Authorization:** Admin role required

**Parameters:**

- `id` (path parameter): User MongoDB `_id`

**Response (204 No Content):**
No response body.

**cURL Example:**

```bash
curl -X DELETE http://localhost:1010/api/users/69319e9448fde099eac40449 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Error Responses:**

- `401 Unauthorized`: Invalid or missing token
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

---

## Registration and Login Flow

### Complete Registration Flow:

1. **Register User** → `POST /api/users/register`

   - User provides registration details
   - System creates user with `email_verified: false`
   - OTP is sent to user's email
   - Response includes `requires_otp_verification: true`

2. **Verify OTP** → `POST /api/users/verify-otp`

   - User enters OTP code
   - System verifies OTP
   - Sets `email_verified: true`
   - Returns access and refresh tokens
   - User is now logged in

3. **Login** → `POST /api/users/login`
   - User provides email and password
   - System checks email verification
   - Returns tokens if verified

### Edge Cases:

- **Email Already Exists (Not Verified):**

  - Registration endpoint will resend OTP instead of creating duplicate user
  - User can complete verification with the new OTP

- **Email Not Verified During Login:**

  - Login will fail with error message
  - User can use resend OTP endpoint to get a new code

- **OTP Expired:**
  - User can request a new OTP using resend endpoint
  - Old OTPs are automatically invalidated

---

## Environment Variables Required

For email functionality, configure these in your `.env` file:

```env
# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@onestop.com

# OTP Configuration
OTP_EXPIRY_MINUTES=10
```

**Note:** For Gmail, you need to use an App Password, not your regular password. Enable 2-factor authentication and generate an App Password from your Google Account settings.

---

## Frontend Integration Guide

### Registration Flow:

```javascript
// Step 1: Register
const registerResponse = await fetch(
  "http://localhost:1010/api/users/register",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstname: "John",
      lastname: "Doe",
      // username: "johndoe", // Optional - auto-generated from email if not provided
      email: "john.doe@example.com",
      password: "SecurePassword123",
      gender: "male",
    }),
  }
);

const registerData = await registerResponse.json();

// Check if OTP verification is required
if (registerData.requires_otp_verification) {
  // Show OTP input form
  // Step 2: Verify OTP
  const verifyResponse = await fetch(
    "http://localhost:1010/api/users/verify-otp",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: registerData.user._id,
        otp: userEnteredOTP,
      }),
    }
  );

  const verifyData = await verifyResponse.json();
  // Store tokens
  localStorage.setItem("accessToken", verifyData.accessToken);
  localStorage.setItem("refreshToken", verifyData.refreshToken);
}
```

### Login Flow:

```javascript
// Login with email and password
const loginResponse = await fetch("http://localhost:1010/api/users/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: "john.doe@example.com",
    password: "SecurePassword123",
  }),
});

if (loginResponse.ok) {
  const loginData = await loginResponse.json();
  // Store tokens
  localStorage.setItem("accessToken", loginData.accessToken);
  localStorage.setItem("refreshToken", loginData.refreshToken);
} else {
  const error = await loginResponse.json();
  // Handle error (e.g., email not verified)
  if (error.error.includes("not verified")) {
    // Show resend OTP option
  }
}
```

### Resend OTP:

```javascript
const resendResponse = await fetch(
  "http://localhost:1010/api/users/resend-otp",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "john.doe@example.com",
    }),
  }
);

const resendData = await resendResponse.json();
// Show success message
```

### Admin Dashboard - User Search:

```javascript
// Search users by name
const searchUsers = async (searchTerm) => {
  const response = await fetch(
    `http://localhost:1010/api/users?name=${encodeURIComponent(searchTerm)}`,
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
    }
  );
  return await response.json();
};

// Search users by email
const searchByEmail = async (email) => {
  const response = await fetch(
    `http://localhost:1010/api/users?email=${encodeURIComponent(email)}`,
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
    }
  );
  return await response.json();
};

// Filter users by role
const filterByRole = async (roleId) => {
  const response = await fetch(
    `http://localhost:1010/api/users?role_id=${roleId}`,
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
    }
  );
  return await response.json();
};

// Combined search with pagination
const combinedSearch = async (filters) => {
  const params = new URLSearchParams();
  if (filters.name) params.append("name", filters.name);
  if (filters.email) params.append("email", filters.email);
  if (filters.role_id) params.append("role_id", filters.role_id);
  if (filters.gender) params.append("gender", filters.gender);
  if (filters.email_verified !== undefined)
    params.append("email_verified", filters.email_verified);
  if (filters.is_active !== undefined)
    params.append("is_active", filters.is_active);
  if (filters.limit) params.append("limit", filters.limit);
  if (filters.skip) params.append("skip", filters.skip);

  const response = await fetch(
    `http://localhost:1010/api/users?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
    }
  );
  return await response.json();
};

// Get all users with pagination
const getAllUsers = async (page = 1, limit = 100) => {
  const skip = (page - 1) * limit;
  const response = await fetch(
    `http://localhost:1010/api/users?limit=${limit}&skip=${skip}`,
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
    }
  );
  const data = await response.json();
  return {
    users: data.users,
    total: data.total,
    currentPage: page,
    totalPages: Math.ceil(data.total / limit),
    hasMore: data.hasMore,
  };
};
```

### Admin Dashboard - User Statistics:

```javascript
// Get user statistics for dashboard
const getUserStats = async () => {
  const response = await fetch("http://localhost:1010/api/users/stats", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
    },
  });
  return await response.json();
};

// Usage example
const stats = await getUserStats();
console.log(`Total Users: ${stats.total_users}`);
console.log(`Female Users: ${stats.by_gender.female}`);
console.log(`Male Users: ${stats.by_gender.male}`);
console.log(`Verified Users: ${stats.by_verification.verified}`);
console.log(`Non-Verified Users: ${stats.by_verification.non_verified}`);
```

---

## Summary of Changes

### Breaking Changes:

1. **Login now uses `email` instead of `username`**

   - Old: `{ "username": "...", "password": "..." }`
   - New: `{ "email": "...", "password": "..." }`

2. **Registration no longer returns tokens immediately**

   - User must verify OTP first
   - Tokens are returned after OTP verification

3. **Username is now optional during registration**
   - If not provided, username is auto-generated from email (part before @)
   - Auto-generated username ensures uniqueness by appending numbers if needed
   - Example: `john.doe@example.com` → username: `john.doe` (or `john.doe1` if exists)

### New Features:

1. Email verification via OTP
2. OTP verification endpoint
3. Resend OTP endpoint
4. Email logging for tracking
5. Email templates for better UX

### Security Improvements:

1. Email verification required before login
2. OTP expiration (10 minutes default)
3. Maximum verification attempts (3 attempts)
4. Automatic OTP invalidation after use

### Admin Features:

1. **Get All Users with Search** - Admin-only endpoint to list all users with search filters (`GET /api/users`)
   - Search by name (combined firstname and lastname)
   - Search by email (partial or full)
   - Filter by role, gender, verification status, active status
2. **Get User Statistics** - Admin-only endpoint for dashboard statistics (`GET /api/users/stats`)
   - Total users count
   - Counts by gender (female, male, others)
   - Counts by verification status (verified, non_verified)
   - Counts by account status (active, inactive)
   - Counts by role with role details
3. **Assign Role** - Admin-only endpoint to assign/update user roles (`PUT /api/users/:id/role`)
4. **Delete User** - Admin-only endpoint to delete users (`DELETE /api/users/:id`)
5. **Admin Middleware** - Automatic role-based access control (`adminAuth` middleware)
6. **Role Validation** - Validates role exists and is active before assignment
7. **Update User with Role** - Admins can update any user, including role assignment via `PUT /api/users/:id`

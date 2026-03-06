# Access Control Summary

## Overview

This document summarizes all access control rules and changes implemented in the API.

---

## Access Control Rules

### 1. Products (`/api/products`)

| Endpoint            | Method | Access                                                             | Notes                                                                                                                                                                     |
| ------------------- | ------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/products`     | GET    | **Public** (if not authenticated) or **Seller** (if authenticated) | - Not authenticated: Returns all active and approved products<br>- Authenticated seller: Returns only their own products<br>- Supports filters and sorting (newest first) |
| `/api/products/:id` | GET    | **Public**                                                         | Anyone can view product details                                                                                                                                           |
| `/api/products`     | POST   | **Seller**                                                         | Any authenticated user can create products                                                                                                                                |
| `/api/products/:id` | PUT    | **Creator Only**                                                   | Only the product creator can update. Admins can use `/api/admin/products/:id`                                                                                             |
| `/api/products/:id` | DELETE | **Creator Only**                                                   | Only the product creator can delete. Admins can use `/api/admin/products/:id`                                                                                             |

**Filters Available:**

- `name`, `category_id`, `sub_category_id`, `is_active`, `status`, `in_stock`, `is_support_for_rental`, `min_price`, `max_price`, `sort`, `sort_by`

---

### 2. Admin Products (`/api/admin/products`)

| Endpoint                  | Method | Access         | Notes                                                                                 |
| ------------------------- | ------ | -------------- | ------------------------------------------------------------------------------------- |
| `/api/admin/products`     | GET    | **Admin Only** | Returns all products (no creator filter). Supports all filters including `created_by` |
| `/api/admin/products/:id` | GET    | **Admin Only** | Can view any product                                                                  |
| `/api/admin/products/:id` | PUT    | **Admin Only** | Can update any product (bypasses creator check)                                       |
| `/api/admin/products/:id` | DELETE | **Admin Only** | Can delete any product (bypasses creator check)                                       |

**Use Cases:**

- Manage unwanted products created by sellers
- Edit inappropriate product listings
- Review and approve/reject products
- Monitor all seller products

**Filters Available:**

- All product filters plus `created_by` (filter by seller)

---

### 3. Categories (`/api/categories`)

| Endpoint              | Method | Access         | Notes                             |
| --------------------- | ------ | -------------- | --------------------------------- |
| `/api/categories`     | GET    | **Public**     | Anyone can view categories        |
| `/api/categories/:id` | GET    | **Public**     | Anyone can view category details  |
| `/api/categories`     | POST   | **Admin Only** | Only admins can create categories |
| `/api/categories/:id` | PUT    | **Admin Only** | Only admins can update categories |
| `/api/categories/:id` | DELETE | **Admin Only** | Only admins can delete categories |

---

### 4. Roles (`/api/roles`)

| Endpoint         | Method | Access         | Notes                             |
| ---------------- | ------ | -------------- | --------------------------------- |
| `/api/roles`     | GET    | **Admin Only** | Only admins can view roles        |
| `/api/roles/:id` | GET    | **Admin Only** | Only admins can view role details |
| `/api/roles`     | POST   | **Admin Only** | Only admins can create roles      |
| `/api/roles/:id` | PUT    | **Admin Only** | Only admins can update roles      |
| `/api/roles/:id` | DELETE | **Admin Only** | Only admins can delete roles      |

---

### 5. SubCategories (`/api/subcategories`)

| Endpoint                                  | Method | Access         | Notes                                     |
| ----------------------------------------- | ------ | -------------- | ----------------------------------------- |
| `/api/subcategories`                      | GET    | **Public**     | Anyone can view subcategories             |
| `/api/subcategories/:id`                  | GET    | **Public**     | Anyone can view subcategory details       |
| `/api/subcategories/category/:categoryId` | GET    | **Public**     | Anyone can view subcategories by category |
| `/api/subcategories`                      | POST   | **Admin Only** | Only admins can create subcategories      |
| `/api/subcategories/:id`                  | PUT    | **Admin Only** | Only admins can update subcategories      |
| `/api/subcategories/:id`                  | DELETE | **Admin Only** | Only admins can delete subcategories      |

---

### 6. Rentals (`/api/rentals`)

| Endpoint                         | Method | Access         | Notes                                                                          |
| -------------------------------- | ------ | -------------- | ------------------------------------------------------------------------------ |
| `/api/rentals`                   | GET    | **User**       | Returns only rentals created by the authenticated user. Supports status filter |
| `/api/rentals/:id`               | GET    | **User**       | Can only view their own rentals                                                |
| `/api/rentals`                   | POST   | **User**       | Create single product rental (backward compatibility)                          |
| `/api/rentals/from-cart`         | POST   | **User**       | Create rental from cart (multiple products)                                    |
| `/api/rentals/:id/return`        | PUT    | **User**       | Return rental items (all or specific items)                                    |
| `/api/rentals/:id/cancel`        | PUT    | **User**       | Cancel own rental                                                              |
| `/api/rentals/:id/assess-damage` | PUT    | **Admin Only** | Assess damage and adjust security deposit refund                               |

**Filters Available (for user rentals):**

- `status` (rental_status)

---

### 7. Admin Rentals (`/api/admin/rentals`)

| Endpoint                        | Method | Access         | Notes                                                            |
| ------------------------------- | ------ | -------------- | ---------------------------------------------------------------- |
| `/api/admin/rentals`            | GET    | **Admin Only** | Returns all rentals (no user filter). Supports extensive filters |
| `/api/admin/rentals/:id`        | GET    | **Admin Only** | Can view any rental                                              |
| `/api/admin/rentals/:id/refund` | PUT    | **Admin Only** | Process refund for any rental                                    |

**Use Cases:**

- View all rentals for refund processing
- Monitor rental activity
- Process refunds
- Manage rental statuses

**Filters Available:**

- `created_by`, `rental_status`, `payment_status`, `security_deposit_refund_status`, `product_id`, date ranges, `sort`, `sort_by`

---

## Sorting

**All list endpoints support sorting:**

- `sort=newest` (default) - Newest first (created_date descending)
- `sort=oldest` - Oldest first (created_date ascending)
- `sort_by=FIELD_NAME` - Sort by specific field (default: "created_date")

---

## Filter Examples

### Products

```bash
# Public: Get all active products
GET /api/products?is_active=true&status=APPROVED

# Seller: Get my products
GET /api/products (with auth token)

# Admin: Get all products by specific seller
GET /api/admin/products?created_by=SELLER_ID

# Filter by category and price
GET /api/products?category_id=CAT_ID&min_price=50&max_price=200
```

### Rentals

```bash
# User: Get my active rentals
GET /api/rentals?status=ACTIVE

# Admin: Get all completed rentals needing refund
GET /api/admin/rentals?rental_status=COMPLETED&security_deposit_refund_status=PENDING

# Admin: Get rentals by user
GET /api/admin/rentals?created_by=USER_ID
```

---

## Error Responses

### Access Denied (403)

```json
{
  "error": "Access denied. Admin role required."
}
```

### Unauthorized (401)

```json
{
  "error": "Invalid or expired token"
}
```

### Ownership Error (400)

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

## Migration Notes

### Breaking Changes

1. **Product GET `/api/products`**:

   - **Before**: Always returned all products
   - **After**: Returns seller's products if authenticated, all public products if not authenticated

2. **Product PUT/DELETE**:

   - **Before**: Any authenticated user could update/delete
   - **After**: Only creator can update/delete (admins can use admin routes)

3. **Category/Role/SubCategory CRUD**:
   - **Before**: Any authenticated user could manage
   - **After**: Admin only

### Non-Breaking Changes

- All existing API responses remain the same
- All existing request payloads remain the same
- New filters are optional (backward compatible)
- New admin routes are additions (don't affect existing routes)

---

## Quick Reference

### Seller Access

- ✅ View own products
- ✅ Create products
- ✅ Update own products
- ✅ Delete own products
- ✅ View own rentals
- ✅ Create rentals
- ✅ Return own rentals
- ❌ View other sellers' products
- ❌ Update other sellers' products
- ❌ Manage categories/roles/subcategories

### Admin Access

- ✅ View all products
- ✅ Create products
- ✅ Update any product
- ✅ Delete any product
- ✅ View all rentals
- ✅ Process refunds
- ✅ Assess damage
- ✅ Manage categories
- ✅ Manage roles
- ✅ Manage subcategories

### Public Access

- ✅ View all active products
- ✅ View product details
- ✅ View categories
- ✅ View subcategories
- ❌ Create/update/delete anything

---

## Related Documentation

- [Product API](./PRODUCT_API_CURLS.md)
- [Admin Product API](./ADMIN_PRODUCT_API_CURLS.md)
- [Rental API](./RENTAL_API_CURLS.md)
- [Admin Rental API](./ADMIN_RENTAL_API_CURLS.md)
- [Category API](./CATEGORY_API_CURLS.md)
- [Role API](./ROLE_API_CURLS.md)
- [SubCategory API](./SUB_CATEGORY_API_CURLS.md)

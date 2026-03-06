# API Documentation Index

This folder contains comprehensive API documentation for all functional modules in the e-commerce application.

## Available Documentation

### 1. [User API](./USER_API_CURLS.md)

Complete documentation for User Management including:

- **User Registration** with OTP email verification
- **OTP Verification** to activate account
- **Resend OTP** for email verification
- **User Login** (now uses email instead of username)
- **Get User Profile** (authenticated user)
- **Get All Users** (admin)
- **Get User by ID**
- **Update User**
- **Delete User**
- Complete registration and login flow guide
- Frontend integration examples

**⚠️ Breaking Changes:**
- Login now uses `email` instead of `username`
- Registration requires OTP verification before account activation
- Email verification is mandatory before login

### 2. [Product API](./PRODUCT_API_CURLS.md)

Complete documentation for Product CRUD operations including:

- GET all products (public)
- GET product by ID (public)
- CREATE product
- UPDATE product
- DELETE product
- Field reference and examples

### 3. [Category API](./CATEGORY_API_CURLS.md)

Complete documentation for Category CRUD operations including:

- GET all categories (public) - **Now includes subcategories in response**
- GET category by ID (public) - **Now includes subcategories in response**
- CREATE category
- UPDATE category
- DELETE category
- Field reference and examples

### 4. [SubCategory API](./SUB_CATEGORY_API_CURLS.md)

Complete documentation for SubCategory CRUD operations including:

- GET all subcategories (public)
- GET subcategory by ID (public)
- GET subcategories by category ID (public) - **Useful for product form dropdowns**
- CREATE subcategory
- UPDATE subcategory
- DELETE subcategory
- Field reference and examples

### 5. [Role API](./ROLE_API_CURLS.md)

Complete documentation for Role CRUD operations including:

- GET all roles
- GET role by ID
- CREATE role
- UPDATE role
- DELETE role
- Field reference and examples

### 6. [Public API](./PUBLIC_API_CURLS.md)

Documentation for public endpoints available without authentication:

- Search products with filters
- Filter by name, category, colors, sizes, price range, etc.
- All query parameters and examples

### 7. [Cart API](./CART_API_CURLS.md)

Complete documentation for Shopping Cart operations including:

- GET user's cart
- ADD item to cart (auto-increments quantity if exists)
- UPDATE cart item quantity
- REMOVE item from cart
- CLEAR entire cart
- Quantity validation and product availability checks

### 8. [Wishlist API](./WISHLIST_API_CURLS.md)

Complete documentation for Wishlist operations including:

- GET user's wishlist
- ADD item to wishlist (throws error if duplicate)
- REMOVE item from wishlist
- CLEAR entire wishlist
- Product variant support (size/color)

### 9. [Rental API](./RENTAL_API_CURLS.md)

Complete documentation for Product Rental operations including:

- GET user's rentals (with status filter)
- GET rental by ID
- CREATE rental (with date range)
- CHECKOUT rental (add shipping address)
- RETURN rental (complete rental)
- CANCEL rental
- Razorpay payment integration
- Product availability tracking (rented_quantity)
- Automatic product status management

### 10. [Address API](./ADDRESS_API_CURLS.md)

Complete documentation for User Address Management including:

- GET all user addresses
- GET address by ID
- CREATE address
- UPDATE address
- DELETE address (soft delete)
- SET default address
- Address reuse for orders and rentals

### 11. [Order API](./ORDER_API_CURLS.md)

Complete documentation for Order Management including:

- GET user's orders (with filters: status, type, payment_status)
- GET order by ID
- CREATE order from cart (checkout)
- CREATE order from rental (checkout)
- CANCEL order
- Order status management
- Automatic product quantity updates
- Order tracking support

### 12. [Payment API](./PAYMENT_API_CURLS.md)

Complete documentation for Razorpay Payment Integration including:

- CREATE Razorpay payment order
- VERIFY payment for orders
- VERIFY payment for rentals
- Razorpay webhook handler
- Frontend integration guide
- Payment signature verification
- Security best practices

## Quick Links

- **Base URL**: `http://localhost:1010/api`
- **Authentication**: Most endpoints require JWT token in `Authorization: Bearer YOUR_ACCESS_TOKEN` header
- **Public Endpoints**: Product, Category, and SubCategory GET endpoints, Public search API

## Common Features

All APIs include:

- Comprehensive field references
- cURL examples for all operations
- Error response documentation
- Quick reference commands
- Use case examples

## Notes

- All authenticated endpoints require a valid JWT access token
- User information is automatically extracted from the token
- All timestamps are in ISO 8601 format
- Product IDs and Category IDs are MongoDB ObjectIds

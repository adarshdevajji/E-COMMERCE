# Rental Vote System - API Documentation

## Overview
The Rental Vote System allows users to vote/request rental support for products that don't currently support rental. Sellers can see which products have rental requests and enable rental support based on demand.

---

## Features

1. **User Voting**: Users can vote for rental support on products
2. **Vote Removal**: Users can remove their vote
3. **Vote Count Display**: Vote count is shown on product details
4. **Seller Dashboard**: Sellers can see products with rental requests, sorted by vote count
5. **Milestone Notifications**: Sellers receive email notifications when vote count reaches milestones (100, 200, 300, etc.)

---

## API Endpoints

### 1. Vote for Rental
**POST** `/api/votes/products/:id`

Vote for rental support on a product.

**Authentication**: Required

**Request**:
```bash
curl -X POST 'http://localhost:1010/api/votes/products/692d8db9e823f2afbcb8b284' \
  -H 'Authorization: Bearer YOUR_TOKEN'
```

**Response** (Success - 200):
```json
{
  "message": "Vote recorded successfully",
  "success": true,
  "voteCount": 1,
  "isMilestone": false
}
```

**Response** (Milestone - 200):
```json
{
  "message": "Vote recorded successfully",
  "success": true,
  "voteCount": 100,
  "isMilestone": true
}
```

**Error Responses**:
- `400 Bad Request`: "You have already voted for this product"
- `400 Bad Request`: "This product already supports rental"
- `404 Not Found`: "Product not found"

---

### 2. Remove Vote
**DELETE** `/api/votes/products/:id`

Remove your vote for rental support.

**Authentication**: Required

**Request**:
```bash
curl -X DELETE 'http://localhost:1010/api/votes/products/692d8db9e823f2afbcb8b284' \
  -H 'Authorization: Bearer YOUR_TOKEN'
```

**Response** (Success - 200):
```json
{
  "message": "Vote removed successfully",
  "success": true,
  "voteCount": 0
}
```

**Error Responses**:
- `400 Bad Request`: "You have not voted for this product"
- `404 Not Found`: "Product not found"

---

### 3. Get Vote Info (Authenticated)
**GET** `/api/votes/products/:id`

Get vote count and check if the current user has voted.

**Authentication**: Required

**Request**:
```bash
curl -X GET 'http://localhost:1010/api/votes/products/692d8db9e823f2afbcb8b284' \
  -H 'Authorization: Bearer YOUR_TOKEN'
```

**Response** (Success - 200):
```json
{
  "product_id": "692d8db9e823f2afbcb8b284",
  "voteCount": 42,
  "hasVoted": true
}
```

---

### 4. Get Vote Count (Public)
**GET** `/api/votes/products/:id/count`

Get vote count for a product (public endpoint, no authentication required).

**Request**:
```bash
curl -X GET 'http://localhost:1010/api/votes/products/692d8db9e823f2afbcb8b284'
```

**Response** (Success - 200):
```json
{
  "product_id": "692d8db9e823f2afbcb8b284",
  "voteCount": 42
}
```

---

### 5. Get Products with Rental Requests (Seller)
**GET** `/api/seller/rental-requests`

Get products with rental requests for the authenticated seller.

**Authentication**: Required (Seller only)

**Query Parameters**:
- `status` (optional): Filter by product status (e.g., "APPROVED", "PENDING")
- `is_active` (optional): Filter by active status (true/false)
- `sortBy` (optional): Sort field - "voteCount" or "created_date" (default: "voteCount")
- `sortOrder` (optional): Sort order - "asc" or "desc" (default: "desc")
- `limit` (optional): Number of results per page (default: 100)
- `skip` (optional): Number of results to skip (default: 0)

**Request**:
```bash
curl -X GET 'http://localhost:1010/api/seller/rental-requests?sortBy=voteCount&sortOrder=desc&limit=20' \
  -H 'Authorization: Bearer YOUR_TOKEN'
```

**Response** (Success - 200):
```json
{
  "products": [
    {
      "_id": "692d8db9e823f2afbcb8b284",
      "product_id": "PROD123",
      "name": "Product Name",
      "price": 1000,
      "rental_vote_count": 150,
      "is_support_for_rental": false,
      "category_id": { ... },
      "sub_category_id": { ... },
      "created_by": { ... },
      ...
    }
  ],
  "total": 5,
  "limit": 20,
  "skip": 0
}
```

**Note**: Only products that don't support rental (`is_support_for_rental !== true`) are shown.

---

## Product Response Changes

All product API responses now include `rental_vote_count` field:

```json
{
  "_id": "692d8db9e823f2afbcb8b284",
  "product_id": "PROD123",
  "name": "Product Name",
  "price": 1000,
  "rental_vote_count": 42,  // NEW FIELD
  "is_support_for_rental": false,
  ...
}
```

**Affected Endpoints**:
- `GET /api/products` - List products
- `GET /api/products/:id` - Get product by ID
- `GET /api/admin/products` - Admin product list
- `GET /api/admin/products/:id` - Admin get product by ID

---

## Business Rules

1. **One Vote Per User**: Each user can vote only once per product
2. **Vote Removal**: Users can remove their vote at any time
3. **Rental Products**: Users cannot vote for products that already support rental
4. **Milestone Notifications**: Sellers receive email notifications at vote counts: 100, 200, 300, 400, etc.
5. **Seller Visibility**: Only the product creator (seller) can see their products in the rental requests list
6. **Vote Count Display**: Vote count is always shown, even if 0

---

## Email Notifications

### Rental Vote Milestone Notification
**Trigger**: When vote count reaches a milestone (100, 200, 300, etc.)
**Recipient**: Product creator (seller)
**Content**:
- Product name and details
- Current vote count
- Call-to-action to enable rental support
- Links to edit product and view product

**Template**: `rentalVoteMilestone.html`

---

## UI Implementation Recommendations

### Product Detail Page
1. **Vote Button**: Show "Request Rental" button if:
   - Product doesn't support rental (`is_support_for_rental === false`)
   - User is authenticated
   - User hasn't voted yet (`hasVoted === false`)

2. **Remove Vote Button**: Show "Remove Request" button if:
   - Product doesn't support rental
   - User is authenticated
   - User has voted (`hasVoted === true`)

3. **Vote Count Display**: Always show vote count:
   - "42 users requested rental support"
   - Display prominently but don't overwhelm the UI

### Seller Dashboard
1. **Rental Requests Section**: 
   - Show products sorted by vote count (highest first)
   - Display vote count prominently
   - Quick action button to "Enable Rental Support"
   - Filter options: status, active/inactive
   - Pagination support

2. **Product List View**:
   - Show vote count badge on each product card
   - Highlight products with high vote counts
   - Sort by vote count option

### Product List/Catalog
1. **Vote Count Badge**: 
   - Show small badge with vote count on products that don't support rental
   - Example: "150 rental requests"

---

## Example UI Flow

### User Flow
1. User browses products
2. User finds a product they want to rent (but it doesn't support rental)
3. User clicks "Request Rental Support" button
4. Vote is recorded, vote count increases
5. User can see "You requested rental support" status
6. User can remove their vote if needed

### Seller Flow
1. Seller logs into dashboard
2. Seller navigates to "Rental Requests" section
3. Seller sees products sorted by vote count
4. Seller sees product with 100+ votes
5. Seller receives email notification at milestone (100, 200, etc.)
6. Seller clicks "Enable Rental Support" on high-demand product
7. Seller edits product to add rental price and security deposit
8. Product now supports rental, votes are no longer shown in rental requests list

---

## Error Handling

All endpoints return standard error responses:

```json
{
  "error": "Error message here"
}
```

**Common Error Codes**:
- `400 Bad Request`: Invalid request, duplicate vote, etc.
- `401 Unauthorized`: Missing or invalid authentication token
- `404 Not Found`: Product not found
- `500 Internal Server Error`: Server error

---

## Testing Checklist

- [ ] User can vote for rental on a product
- [ ] User cannot vote twice for the same product
- [ ] User can remove their vote
- [ ] Vote count increments/decrements correctly
- [ ] Users cannot vote for products that already support rental
- [ ] Vote count is shown on all product responses
- [ ] Seller can see their products with rental requests
- [ ] Seller receives email notification at 100, 200, 300 votes
- [ ] Products with rental support don't appear in rental requests list
- [ ] Sorting by vote count works correctly
- [ ] Filtering works correctly
- [ ] Pagination works correctly

---

## Notes

- Vote count is always included in product responses (defaults to 0 if no votes)
- Only products that don't support rental can receive votes
- Milestone notifications are sent asynchronously (won't block the vote operation)
- Vote data is stored permanently (no history tracking, but vote date is stored)
- Sellers can filter and sort rental requests by various criteria


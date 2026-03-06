# UI Changes Required for Rental System Enhancements

## Overview
This document outlines all UI changes required due to the rental system enhancements, including multi-product rental support, security deposits, and improved return flow.

---

## 1. Product Creation/Edit Form

### 1.1 New Fields for Rental Products

**When `is_support_for_rental` checkbox is checked, show additional fields:**

#### Required Fields:
- **`rental_price`** (Number, required)
  - Label: "Rental Price Per Day"
  - Type: Number input
  - Validation: Must be > 0
  - Help text: "Price per day for renting this product"

- **`security_deposit`** (Number, required)
  - Label: "Security Deposit"
  - Type: Number input
  - Validation: Must be >= 0
  - Help text: "Security deposit amount per item (will be refunded on return)"

#### Existing Fields (No changes):
- `rental_price_period` (daily/weekly/monthly) - already exists
- `is_support_for_rental` - already exists

### 1.2 Validation Rules
- If `is_support_for_rental` is `true`, both `rental_price` and `security_deposit` are **required**
- If `is_support_for_rental` is `false`, hide these fields
- Show validation errors if user tries to save without these fields when rental is enabled

### 1.3 API Response Changes
- Product API now returns `security_deposit` field for rental products
- Ensure UI displays this field in product details

---

## 2. Cart Page Changes

### 2.1 Filter Rental Products
- Add a filter/toggle: **"Show Rental Products Only"**
- When enabled, display only products where `is_support_for_rental === true`
- This helps users identify which items can be rented

### 2.2 Rental Product Indicators
- Add a badge/icon on cart items that are rental products
- Display: "Rental Available" or similar indicator
- Show `security_deposit` amount for each rental product in cart

### 2.3 Checkbox Selection for Rental Checkout
- Add checkboxes to each rental product in cart
- Allow users to select multiple rental products
- Add a "Select All Rental Products" checkbox
- Selected items will be used when creating rental from cart

### 2.4 Cart Item Display
For rental products, show:
- Product name, image, quantity
- **Rental Price:** `rental_price` per `rental_price_period`
- **Security Deposit:** `security_deposit` per item
- **Total Security Deposit:** `security_deposit * quantity`
- Checkbox for rental selection

---

## 3. Rental Creation Flow

### 3.1 New Endpoint: Create Rental from Cart

**Endpoint:** `POST /api/rentals/from-cart`

**Request Body:**
```json
{
  "rental_start_date": "2025-01-15",
  "rental_end_date": "2025-01-20",
  "cart_item_ids": ["cart_item_id_1", "cart_item_id_2"] // Optional: if not provided, all rental items from cart will be used
}
```

**Response:**
```json
{
  "message": "Rental created successfully from cart",
  "success": true,
  "rental": {
    "_id": "rental_id",
    "rental_items": [
      {
        "rental_item_id": "unique_uuid",
        "product_id": { /* product object */ },
        "quantity": 2,
        "size": "",
        "color": "",
        "rental_price": 500,
        "security_deposit": 1000,
        "return_status": "NOT_RETURNED"
      }
    ],
    "rental_start_date": "2025-01-15",
    "rental_end_date": "2025-01-20",
    "rental_days": 6,
    "total_rental_amount": 1000,
    "total_security_deposit": 2000,
    "total_amount": 3000,
    "rental_status": "PENDING_PAYMENT",
    "payment_status": "PENDING"
  }
}
```

### 3.2 UI Flow for Rental from Cart

1. **Cart Page:**
   - User selects rental products using checkboxes
   - Click "Rent Selected Items" button
   - Navigate to rental date selection page

2. **Rental Date Selection Page:**
   - Show selected products list
   - Date picker for `rental_start_date`
   - Date picker for `rental_end_date`
   - Display calculated amounts:
     - Total Rental Amount (sum of all items' rental costs)
     - Total Security Deposit (sum of all items' security deposits)
     - **Grand Total** (rental amount + security deposit)
   - Show breakdown per product
   - "Proceed to Payment" button

3. **After Rental Creation:**
   - Remove selected items from cart automatically
   - Show success message
   - Redirect to rental details or payment page

### 3.3 Backward Compatibility: Single Product Rental

**Endpoint:** `POST /api/rentals` (still works for single product)

**Request Body:**
```json
{
  "product_id": "product_id",
  "rental_start_date": "2025-01-15",
  "rental_end_date": "2025-01-20",
  "size": "", // optional
  "color": "" // optional
}
```

**Note:** This endpoint still works but now creates a rental with a single item in `rental_items` array.

---

## 4. Rental Display/Listing Page

### 4.1 Rental List Structure

**API Response Structure Changed:**

**Old Structure (deprecated):**
```json
{
  "product_id": { /* product object */ },
  "rental_price": 500,
  "total_amount": 3000
}
```

**New Structure:**
```json
{
  "rental_items": [
    {
      "rental_item_id": "unique_uuid",
      "product_id": { /* product object */ },
      "quantity": 2,
      "rental_price": 500,
      "security_deposit": 1000,
      "return_status": "NOT_RETURNED"
    }
  ],
  "total_rental_amount": 1000,
  "total_security_deposit": 2000,
  "total_amount": 3000,
  "rental_status": "ACTIVE"
}
```

### 4.2 UI Display Requirements

**Rental Card/Item Display:**
- Show rental status badge: `PENDING_PAYMENT`, `ACTIVE`, `PARTIALLY_RETURNED`, `COMPLETED`, `CANCELLED`
- Display all rental items in the rental:
  - Product name, image
  - Quantity
  - Size/Color (if applicable)
  - Individual rental price
  - Individual security deposit
- Show totals:
  - **Rental Amount:** `total_rental_amount`
  - **Security Deposit:** `total_security_deposit`
  - **Total Paid:** `total_amount`
- Show dates: Start date, End date, Rental days
- Show payment status

### 4.3 Rental Status Indicators

- **PENDING_PAYMENT:** Yellow badge, "Payment Pending"
- **ACTIVE:** Green badge, "Active Rental"
- **PARTIALLY_RETURNED:** Orange badge, "Partially Returned"
- **COMPLETED:** Blue badge, "Completed"
- **CANCELLED:** Red badge, "Cancelled"

---

## 5. Rental Details Page

### 5.1 Display All Rental Items

Show a list/table of all items in the rental:
- Product image and name
- Quantity
- Size/Color
- Rental price per item
- Security deposit per item
- **Return Status** for each item:
  - `NOT_RETURNED` - Show "Not Returned" badge
  - `RETURNED` - Show "Returned" badge (green)
  - `DAMAGED` - Show "Damaged" badge (red)
  - `LOST` - Show "Lost" badge (red)

### 5.2 Security Deposit Information

Display:
- **Total Security Deposit Paid:** `total_security_deposit`
- **Security Deposit Refund Status:** 
  - `NONE` - "Not Refunded"
  - `PENDING` - "Refund Pending"
  - `PROCESSED` - "Refunded" (green)
  - `PARTIALLY_PROCESSED` - "Partially Refunded" (orange)
  - `FAILED` - "Refund Failed" (red)
- **Security Deposit Refund Amount:** `security_deposit_refund_amount`
- **Damage Deductions:** `security_deposit_deduction_amount` (if any)

### 5.3 Return Actions

**Return Button Options:**
1. **Return All Items** - Button: "Return All Items"
2. **Return Selected Items** - Checkboxes next to each item, "Return Selected" button

---

## 6. Return Flow

### 6.1 Return Endpoint

**Endpoint:** `PUT /api/rentals/:id/return`

**Request Body Options:**

**Option 1: Return All Items**
```json
{
  "return_all": true
}
```

**Option 2: Return Specific Items**
```json
{
  "rental_item_ids": ["rental_item_id_1", "rental_item_id_2"]
}
```

**Response:**
```json
{
  "message": "Rental returned successfully",
  "success": true,
  "rental": {
    // Updated rental object with return_status updated
    "rental_status": "PARTIALLY_RETURNED" or "COMPLETED",
    "security_deposit_refund_status": "PROCESSED" or "PARTIALLY_PROCESSED",
    "security_deposit_refund_amount": 2000
  }
}
```

### 6.2 UI Flow for Returns

1. **Return Selection Page:**
   - Show all rental items with return status
   - For items with `return_status: "NOT_RETURNED"`:
     - Show checkbox
     - Show product details
     - Show security deposit amount for that item
   - "Return All" button
   - "Return Selected" button
   - Show total refund amount that will be processed

2. **Return Confirmation:**
   - Show summary of items being returned
   - Show total refund amount
   - Confirm action

3. **After Return:**
   - Show success message
   - Display refund status
   - Update rental status display
   - Show refund transaction details (if available)

### 6.3 Return Status Updates

- After returning items, the rental status will be:
  - `PARTIALLY_RETURNED` - if some items still not returned
  - `COMPLETED` - if all items returned
- Security deposit refund is processed automatically
- Show refund amount and status

---

## 7. Admin: Damage Assessment

### 7.1 Admin Endpoint

**Endpoint:** `PUT /api/rentals/:id/assess-damage` (Admin only)

**Request Body:**
```json
{
  "rental_item_id": "rental_item_id",
  "damage_amount": 500,
  "notes": "Minor scratches on surface"
}
```

**Response:**
```json
{
  "message": "Damage assessment completed successfully",
  "success": true,
  "rental": {
    // Updated rental with damage assessment
    "rental_items": [
      {
        "rental_item_id": "rental_item_id",
        "damage_assessment": {
          "assessed": true,
          "assessed_by": { /* admin user object */ },
          "assessed_date": "2025-01-25T10:30:00Z",
          "damage_amount": 500,
          "notes": "Minor scratches on surface"
        },
        "return_status": "DAMAGED"
      }
    ],
    "security_deposit_deduction_amount": 500,
    "security_deposit_refund_amount": 1500 // (2000 - 500)
  }
}
```

### 7.2 Admin UI Requirements

**Damage Assessment Page:**
- List all returned items (`return_status: "RETURNED"`)
- For each item:
  - Product details
  - Security deposit amount
  - "Assess Damage" button
- Damage Assessment Form:
  - Item details
  - Damage amount input (0 to security_deposit)
  - Notes textarea
  - "Submit Assessment" button
- Show calculated refund amount after deduction
- Display assessment history

---

## 8. Payment Flow Changes

### 8.1 Payment Amount

**Important:** The payment amount now includes:
- **Rental Amount** (`total_rental_amount`)
- **Security Deposit** (`total_security_deposit`)
- **Total** (`total_amount`)

**Display on Payment Page:**
```
Rental Amount: ₹1,000
Security Deposit: ₹2,000 (Refundable)
─────────────────────────
Total to Pay: ₹3,000
```

### 8.2 Payment Breakdown

Show clear breakdown:
- Per product rental cost
- Per product security deposit
- Total rental amount
- Total security deposit
- Grand total

---

## 9. Data Structure Changes Summary

### 9.1 Product Object
**Added Fields:**
- `security_deposit` (Number) - Required if `is_support_for_rental` is true

### 9.2 Rental Object
**Removed Fields:**
- `product_id` (replaced with `rental_items` array)
- `size` (moved to `rental_items[].size`)
- `color` (moved to `rental_items[].color`)
- `rental_price` (replaced with `total_rental_amount`)

**Added Fields:**
- `rental_items` (Array) - Array of rental item objects
- `total_rental_amount` (Number) - Sum of rental costs
- `total_security_deposit` (Number) - Sum of security deposits
- `security_deposit_refund_status` (String)
- `security_deposit_refund_amount` (Number)
- `security_deposit_deduction_amount` (Number)

**Changed Fields:**
- `total_amount` - Now includes security deposit
- `rental_status` - Added `PARTIALLY_RETURNED` status

### 9.3 Rental Item Object
```json
{
  "rental_item_id": "unique_uuid",
  "product_id": "ObjectId",
  "quantity": 2,
  "size": "",
  "color": "",
  "rental_price": 500,
  "security_deposit": 1000,
  "return_status": "NOT_RETURNED" | "RETURNED" | "DAMAGED" | "LOST",
  "return_date": "Date",
  "return_quantity": 2,
  "damage_assessment": {
    "assessed": true,
    "assessed_by": "ObjectId",
    "assessed_date": "Date",
    "damage_amount": 500,
    "notes": "string"
  }
}
```

---

## 10. API Endpoints Summary

### 10.1 New Endpoints
- `POST /api/rentals/from-cart` - Create rental from cart (multiple products)

### 10.2 Updated Endpoints
- `POST /api/rentals` - Still works, but now creates rental with new structure
- `PUT /api/rentals/:id/return` - Now accepts `rental_item_ids` or `return_all`
- `GET /api/rentals/:id` - Returns rental with new structure

### 10.3 New Admin Endpoints
- `PUT /api/rentals/:id/assess-damage` - Admin damage assessment

---

## 11. Error Handling

### 11.1 Validation Errors
- If `is_support_for_rental` is true but `rental_price` or `security_deposit` missing: Show error
- If security deposit is negative: Show validation error
- If rental items not available: Show "No units available" error

### 11.2 Return Errors
- If trying to return already returned item: Show error
- If rental not in ACTIVE or PARTIALLY_RETURNED status: Show error

---

## 12. UI/UX Recommendations

### 12.1 Visual Indicators
- Use color coding for rental status badges
- Highlight security deposit as "Refundable"
- Show refund status clearly
- Display damage assessment information prominently

### 12.2 User Guidance
- Add tooltips explaining security deposit
- Show refund timeline information
- Display rental period calculation (daily/weekly/monthly)
- Show available quantity before rental creation

### 12.3 Responsive Design
- Ensure cart selection works on mobile
- Make rental item list scrollable if many items
- Optimize damage assessment form for mobile

---

## 13. Testing Checklist for UI Team

- [ ] Product creation with rental fields
- [ ] Product edit with rental fields
- [ ] Cart filtering for rental products
- [ ] Cart item selection with checkboxes
- [ ] Rental creation from cart (multiple products)
- [ ] Single product rental (backward compatibility)
- [ ] Rental list display with new structure
- [ ] Rental details page with all items
- [ ] Return all items flow
- [ ] Return selected items flow
- [ ] Security deposit display
- [ ] Refund status display
- [ ] Payment page with security deposit
- [ ] Admin damage assessment flow
- [ ] Error handling for all scenarios
- [ ] Mobile responsiveness

---

## 14. Migration Notes

### 14.1 Backward Compatibility
- Old single-product rental endpoint still works
- Old rental data structure will need migration (backend handles this)
- UI should handle both old and new structures during transition

### 14.2 Data Migration
- Existing rentals will need to be migrated to new structure (backend task)
- UI should gracefully handle missing fields during transition period

---

## 15. Contact & Support

For questions or clarifications about these changes, please contact the backend development team.

**Key Points to Remember:**
1. Security deposit is now part of rental payment
2. Multiple products can be rented in one transaction
3. Returns can be partial (item-by-item)
4. Security deposit refund is automated
5. Admin can assess damage and adjust refunds

---

**Document Version:** 1.0  
**Last Updated:** January 2025  
**Related Documents:** RENTAL_API_CURLS.md (if exists)


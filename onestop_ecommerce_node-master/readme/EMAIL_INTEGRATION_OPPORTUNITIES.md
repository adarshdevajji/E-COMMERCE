# Email Integration Opportunities

## Overview

This document lists email notification opportunities for **features that are already implemented** in the system. Emails are categorized by priority and business impact.

---

## ✅ Already Implemented Email Features

1. **Email Verification (OTP)**

   - Location: `services/otpService.js` → `createAndSendOTP()`
   - Template: `emailVerification.html`
   - Trigger: User registration, email verification
   - Status: ✅ Implemented

2. **Resend OTP**

   - Location: `services/otpService.js` → `resendOTP()`
   - Template: `otpResend.html`
   - Trigger: User requests OTP resend
   - Status: ✅ Implemented

3. **Price Change Notification**
   - Location: `services/productService.js` → `updateProduct()`
   - Template: `priceChangeNotification.html`
   - Trigger: Product price decreases
   - Recipients: All users who have product in cart (BCC)
   - Status: ✅ Implemented

---

## 🔴 High Priority - Order Management (✅ Feature Implemented)

### 1. Order Confirmation Email

- **Location**: `services/paymentService.js` → `processOrderPayment()`
- **Trigger**: When order payment is successful (order_status: PENDING → CONFIRMED)
- **Line**: After line 184 where `order_status: "CONFIRMED"` is set
- **Recipients**: Customer (order.user_id)
- **Content**:
  - Order ID, order date
  - Order items with details (name, quantity, price, size, color)
  - Shipping address
  - Payment details (amount, method, transaction ID)
  - Order total breakdown (subtotal, tax, shipping, discount, total)
  - Estimated delivery date
  - Order tracking link
- **Template**: `orderConfirmation.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Order payment processing implemented

### 2. Order Shipped Notification

- **Location**: `services/orderService.js` → `updateOrderStatus()` (when status = "SHIPPED")
- **Trigger**: Admin updates order status to "SHIPPED"
- **Line**: After line 329 where `shipped_date` is set
- **Recipients**: Customer
- **Content**:
  - Order ID
  - Shipping carrier and tracking number (if available from `shipping_provider`)
  - Expected delivery date
  - Tracking link
  - Shipping address
- **Template**: `orderShipped.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Order status update with SHIPPED implemented

### 3. Order Delivered Notification

- **Location**: `services/orderService.js` → `updateOrderStatus()` (when status = "DELIVERED")
- **Trigger**: Admin updates order status to "DELIVERED"
- **Line**: After line 331 where `delivered_date` is set
- **Recipients**: Customer
- **Content**:
  - Order ID
  - Delivery confirmation
  - Delivery date
  - Request for feedback/review
  - Return policy information
- **Template**: `orderDelivered.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Order status update with DELIVERED implemented

### 4. Order Cancellation Notification

- **Location**: `services/orderService.js` → `updateOrderStatus()` (when status = "CANCELLED")
- **Trigger**: Order is cancelled (by user or admin)
- **Line**: After line 333 where `cancelled_date` and `cancellation_reason` are set
- **Recipients**: Customer
- **Content**:
  - Order ID
  - Cancellation reason (from `cancellation_reason` field)
  - Refund information (if applicable)
  - Cancellation date
- **Template**: `orderCancelled.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Order cancellation with reason implemented

### 5. Order Refund Notification

- **Location**: `services/orderService.js` → `updateOrderStatus()` (when status = "REFUNDED")
- **Trigger**: Order is refunded
- **Line**: After line 339 where order status is updated to "REFUNDED"
- **Recipients**: Customer
- **Content**:
  - Order ID
  - Refund amount
  - Refund method
  - Expected refund processing time
  - Refund transaction ID (if available)
- **Template**: `orderRefunded.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Order status update with REFUNDED implemented

### 6. Payment Failed Notification

- **Location**: `services/paymentService.js` → `processOrderPayment()` (on payment failure)
- **Trigger**: Payment verification fails (when `isValid` is false)
- **Line**: After line 167 where error is thrown for invalid signature
- **Recipients**: Customer
- **Content**:
  - Order ID
  - Payment failure reason
  - Instructions to retry payment
  - Payment link
- **Template**: `paymentFailed.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Payment failure handling implemented

---

## 🔴 High Priority - Rental Management (✅ Feature Implemented)

### 7. Rental Confirmation Email

- **Location**: `services/paymentService.js` → `processRentalPayment()` OR `services/rentalService.js` → `activateRental()`
- **Trigger**: Rental payment is successful (rental_status: PENDING_PAYMENT → ACTIVE)
- **Line**: After line 267 in `processRentalPayment()` where `rental_status: "ACTIVE"` is set, OR after line 287 in `activateRental()`
- **Recipients**: Customer (rental.created_by)
- **Content**:
  - Rental ID
  - Rental items with details (from `rental_items` array)
  - Rental period (start date, end date, days)
  - Rental amount breakdown (rental amount, security deposit, total)
  - Payment details (transaction ID, method)
  - Shipping address
  - Return instructions
- **Template**: `rentalConfirmation.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Rental payment processing and activation implemented

### 8. Rental Return Confirmation

- **Location**: `services/rentalService.js` → `returnRental()`
- **Trigger**: Items are returned (return_status: NOT_RETURNED → RETURNED)
- **Line**: After line 513 where rental status is updated to "COMPLETED" or "PARTIALLY_RETURNED"
- **Recipients**: Customer
- **Content**:
  - Rental ID
  - Returned items (from `rental_items` with `return_status: "RETURNED"`)
  - Return date
  - Security deposit refund status (`security_deposit_refund_status`)
  - Refund amount (from `security_deposit_refund_amount`)
  - Expected refund processing time
- **Template**: `rentalReturnConfirmation.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Rental return with automatic refund processing implemented

### 9. Rental Cancellation Notification

- **Location**: `services/rentalService.js` → `cancelRental()`
- **Trigger**: Rental is cancelled
- **Line**: After line 595 where `rental_status: "CANCELLED"` is set
- **Recipients**: Customer
- **Content**:
  - Rental ID
  - Cancellation reason (if provided)
  - Refund information (if applicable)
  - Cancellation date
- **Template**: `rentalCancelled.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Rental cancellation implemented

### 10. Security Deposit Refund Notification

- **Location**: `services/rentalService.js` → `returnRental()` OR `services/rentalService.js` → `assessDamage()`
- **Trigger**: Security deposit refund is processed
- **Line**:
  - After line 519 in `returnRental()` where `security_deposit_refund_status: "PROCESSED"` is set
  - After line 373 in `assessDamage()` where refund is updated
- **Recipients**: Customer
- **Content**:
  - Rental ID
  - Original security deposit amount (`total_security_deposit`)
  - Deduction amount (`security_deposit_deduction_amount`)
  - Refund amount (`security_deposit_refund_amount`)
  - Refund transaction ID (if available)
  - Damage assessment details (if applicable)
- **Template**: `securityDepositRefund.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Security deposit refund processing implemented

### 11. Rental Damage Assessment Notification

- **Location**: `services/rentalService.js` → `assessDamage()`
- **Trigger**: Admin assesses damage on returned items
- **Line**: After line 378 where rental is updated with damage assessment
- **Recipients**: Customer
- **Content**:
  - Rental ID
  - Damaged items (from `rental_items` with damage assessment)
  - Damage assessment details (from `damage_assessment` object)
  - Deduction amount (`damage_amount`)
  - Adjusted refund amount (`security_deposit_refund_amount`)
  - Notes from admin (`notes`)
- **Template**: `rentalDamageAssessment.html`
- **Priority**: 🔴 High
- **Feature Status**: ✅ Admin damage assessment implemented

---

## 🟡 Medium Priority - User Account Management (✅ Feature Implemented)

### 12. Welcome Email (After Registration)

- **Location**: `services/userService.js` → `register()` (after successful registration)
- **Trigger**: New user registration successful
- **Line**: After line 342 where OTP is created and sent
- **Recipients**: New user
- **Content**:
  - Welcome message
  - Account details (username, email)
  - Next steps (verify email with OTP)
  - Getting started guide
  - Support contact
- **Template**: `welcomeEmail.html`
- **Priority**: 🟡 Medium
- **Feature Status**: ✅ User registration implemented

### 13. Account Status Change Notification

- **Location**: `services/userService.js` → `updateUser()` (when `is_active` changes)
- **Trigger**: Account is activated/deactivated (is_active field changes)
- **Line**: After line 555 where user is updated
- **Recipients**: User
- **Content**:
  - Account status change (active/inactive)
  - Reason (if provided)
  - Action required (if any)
  - Contact support information
- **Template**: `accountStatusChange.html`
- **Priority**: 🟡 Medium
- **Feature Status**: ✅ User account status update implemented (is_active field)

---

## 🟡 Medium Priority - Product Management (✅ Feature Implemented)

### 14. Product Approval Notification (to Seller)

- **Location**: `services/productService.js` → `updateProduct()` OR admin product update (when status changes to "APPROVED")
- **Trigger**: Admin approves a product (status: PENDING/HOLD → APPROVED)
- **Line**: After product status is updated to "APPROVED"
- **Recipients**: Product creator (product.created_by)
- **Content**:
  - Product name
  - Product ID
  - Approval confirmation
  - Product link
- **Template**: `productApproved.html`
- **Priority**: 🟡 Medium
- **Feature Status**: ✅ Product status update implemented (PENDING, HOLD, APPROVED, RENTED)

### 15. Product Rejection/Hold Notification (to Seller)

- **Location**: `services/productService.js` → `updateProduct()` OR admin product update (when status changes to "HOLD")
- **Trigger**: Admin puts product on hold or rejects (status → "HOLD")
- **Line**: After product status is updated to "HOLD"
- **Recipients**: Product creator
- **Content**:
  - Product name
  - Product ID
  - Hold/rejection reason (if available)
  - Next steps
- **Template**: `productRejected.html`
- **Priority**: 🟡 Medium
- **Feature Status**: ✅ Product status update with HOLD implemented

### 16. Product Out of Stock Notification (to Seller)

- **Location**: `services/productService.js` → `updateProduct()` OR pre-save hook in Product model
- **Trigger**: Product quantity reaches 0 (in_stock: true → false)
- **Line**: In Product model pre-save hook or after quantity update
- **Recipients**: Product creator
- **Content**:
  - Product name
  - Product ID
  - Current quantity
  - Restock reminder
- **Template**: `productOutOfStock.html`
- **Priority**: 🟡 Medium
- **Feature Status**: ✅ Product quantity and in_stock management implemented

---

## 🟢 Low Priority - Admin Notifications (✅ Feature Implemented)

### 17. New Order Notification (to Admin)

- **Location**: `services/orderService.js` → `createOrderFromCart()` OR `createOrderFromRental()`
- **Trigger**: New order is created
- **Line**:
  - After line 164 in `createOrderFromCart()` where order is created
  - After line 274 in `createOrderFromRental()` where order is created
- **Recipients**: Admin users (BCC)
- **Content**:
  - Order ID
  - Order type (PURCHASE/RENTAL)
  - Customer details
  - Order amount
  - Order items summary
- **Template**: `adminNewOrder.html`
- **Priority**: 🟢 Low
- **Feature Status**: ✅ Order creation implemented

### 18. New Rental Notification (to Admin)

- **Location**: `services/rentalService.js` → `addRental()` OR `addRentalFromCart()`
- **Trigger**: New rental is created
- **Line**:
  - After line 215 in `addRental()` where rental is created
  - After rental creation in `addRentalFromCart()`
- **Recipients**: Admin users (BCC)
- **Content**:
  - Rental ID
  - Customer details
  - Rental items
  - Rental period
  - Total amount
- **Template**: `adminNewRental.html`
- **Priority**: 🟢 Low
- **Feature Status**: ✅ Rental creation implemented

### 19. Payment Failure Alert (to Admin)

- **Location**: `services/paymentService.js` → `processOrderPayment()` OR `processRentalPayment()` (on failure)
- **Trigger**: Payment verification fails
- **Line**: After line 167 in `processOrderPayment()` or similar in `processRentalPayment()` where error is thrown
- **Recipients**: Admin users
- **Content**:
  - Order/Rental ID
  - Customer details
  - Payment amount
  - Failure reason
  - Transaction details
- **Template**: `adminPaymentFailure.html`
- **Priority**: 🟢 Low
- **Feature Status**: ✅ Payment failure handling implemented

### 20. Low Stock Alert (to Seller/Admin)

- **Location**: `services/productService.js` → `updateProduct()` (when quantity < threshold)
- **Trigger**: Product quantity falls below threshold (e.g., 5 units)
- **Line**: After quantity is updated, check if below threshold
- **Recipients**: Product creator (seller) and Admin (BCC)
- **Content**:
  - Product name
  - Product ID
  - Current quantity
  - Threshold
  - Restock reminder
- **Template**: `lowStockAlert.html`
- **Priority**: 🟢 Low
- **Feature Status**: ✅ Product quantity management implemented

---

## 📋 Implementation Checklist

### Phase 1: High Priority (Orders & Rentals) - ✅ Features Implemented

- [ ] Order Confirmation Email (Feature: ✅ Order payment processing)
- [ ] Order Shipped Notification (Feature: ✅ Order status update)
- [ ] Order Delivered Notification (Feature: ✅ Order status update)
- [ ] Order Cancellation Notification (Feature: ✅ Order cancellation)
- [ ] Order Refund Notification (Feature: ✅ Order status update)
- [ ] Payment Failed Notification (Feature: ✅ Payment failure handling)
- [ ] Rental Confirmation Email (Feature: ✅ Rental payment processing)
- [ ] Rental Return Confirmation (Feature: ✅ Rental return)
- [ ] Rental Cancellation Notification (Feature: ✅ Rental cancellation)
- [ ] Security Deposit Refund Notification (Feature: ✅ Security deposit refund)
- [ ] Rental Damage Assessment Notification (Feature: ✅ Damage assessment)

### Phase 2: Medium Priority (User & Product) - ✅ Features Implemented

- [ ] Welcome Email (Feature: ✅ User registration)
- [ ] Account Status Change Notification (Feature: ✅ User account update)
- [ ] Product Approval Notification (Feature: ✅ Product status update)
- [ ] Product Rejection/Hold Notification (Feature: ✅ Product status update)
- [ ] Product Out of Stock Notification (Feature: ✅ Product quantity management)

### Phase 3: Low Priority (Admin & Alerts) - ✅ Features Implemented

- [ ] New Order Notification (to Admin) (Feature: ✅ Order creation)
- [ ] New Rental Notification (to Admin) (Feature: ✅ Rental creation)
- [ ] Payment Failure Alert (to Admin) (Feature: ✅ Payment failure handling)
- [ ] Low Stock Alert (Feature: ✅ Product quantity management)

---

## 📝 Notes

1. **BCC Usage**: For notifications to multiple users (e.g., price change, back in stock), use BCC to protect user privacy.

2. **Email Logging**: All emails should be logged in `EmailLog` model with appropriate `purpose` enum values.

3. **Template Variables**: Use consistent variable naming across templates (e.g., `{{user_name}}`, `{{order_id}}`, `{{product_name}}`).

4. **Error Handling**: All email sends should be wrapped in try-catch and not block the main operation.

5. **Async Sending**: Use async/await with `.catch()` to send emails asynchronously without blocking the API response.

6. **Environment Variables**: Use `UI_BASE_URL` for all links in emails.

---

## 🔧 Technical Implementation Notes

### Email Service Functions Needed

```javascript
// Order emails (✅ Features implemented)
sendOrderConfirmation(order, user);
sendOrderShipped(order, user, trackingInfo);
sendOrderDelivered(order, user);
sendOrderCancelled(order, user, reason);
sendOrderRefunded(order, user, refundDetails);
sendPaymentFailed(order, user, error);

// Rental emails (✅ Features implemented)
sendRentalConfirmation(rental, user);
sendRentalReturnConfirmation(rental, user, returnedItems);
sendRentalCancelled(rental, user, reason);
sendSecurityDepositRefund(rental, user, refundDetails);
sendRentalDamageAssessment(rental, user, damageDetails);

// Product emails (✅ Features implemented)
sendProductApproved(product, seller);
sendProductRejected(product, seller, reason);
sendProductOutOfStock(product, seller);

// User emails (✅ Features implemented)
sendWelcomeEmail(user);
sendAccountStatusChange(user, isActive, reason);

// Admin emails (✅ Features implemented)
sendAdminNewOrder(order);
sendAdminNewRental(rental);
sendAdminPaymentFailure(order / rental, error);
sendLowStockAlert(product, seller, admin);
```

### EmailLog Purpose Enum Values Needed

**Current enum values in `models/EmailLog.js`:**

- `EMAIL_VERIFICATION` ✅
- `PASSWORD_RESET` (if implemented)
- `ORDER_CONFIRMATION` (needs to be added)
- `RENTAL_CONFIRMATION` (needs to be added)
- `OTHER` ✅

**Add to `models/EmailLog.js` enum (for implemented features):**

- `ORDER_CONFIRMATION`
- `ORDER_SHIPPED`
- `ORDER_DELIVERED`
- `ORDER_CANCELLED`
- `ORDER_REFUNDED`
- `PAYMENT_FAILED`
- `RENTAL_CONFIRMATION`
- `RENTAL_RETURN_CONFIRMATION`
- `RENTAL_CANCELLED`
- `SECURITY_DEPOSIT_REFUND`
- `RENTAL_DAMAGE_ASSESSMENT`
- `WELCOME_EMAIL`
- `ACCOUNT_STATUS_CHANGE`
- `PRODUCT_APPROVED`
- `PRODUCT_REJECTED`
- `PRODUCT_OUT_OF_STOCK`
- `ADMIN_NEW_ORDER`
- `ADMIN_NEW_RENTAL`
- `ADMIN_PAYMENT_FAILURE`
- `LOW_STOCK_ALERT`

---

## Summary

**Total Email Integration Points: 20** (for implemented features only)

- ✅ **Already Implemented Email Features**: 3

  - Email Verification (OTP)
  - Resend OTP
  - Price Change Notification

- 🔴 **High Priority (11 emails)**: All features implemented

  - Order Confirmation
  - Order Shipped
  - Order Delivered
  - Order Cancellation
  - Order Refund
  - Payment Failed
  - Rental Confirmation
  - Rental Return Confirmation
  - Rental Cancellation
  - Security Deposit Refund
  - Rental Damage Assessment

- 🟡 **Medium Priority (5 emails)**: All features implemented

  - Welcome Email
  - Account Status Change
  - Product Approval
  - Product Rejection/Hold
  - Product Out of Stock

- 🟢 **Low Priority (4 emails)**: All features implemented
  - New Order Notification (Admin)
  - New Rental Notification (Admin)
  - Payment Failure Alert (Admin)
  - Low Stock Alert

**Recommended Implementation Order:**

1. **Start with Order Confirmation** (most critical for user experience)
2. **Then Rental Confirmation** (critical for rental flow)
3. **Order/Rental status change notifications** (shipped, delivered, cancelled)
4. **Return and refund notifications** (security deposit, damage assessment)
5. **User and product notifications** (welcome, account status, product status)
6. **Admin notifications** (alerts and monitoring)

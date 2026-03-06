const RentalRepository = require("../repository/rentalRepository");
const ProductRepository = require("../repository/productRepository");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const {
  calculateRentalAmount,
  calculateMultipleRentalAmount,
  validateRentalDates,
} = require("../utils/rentalUtils");
const CartRepository = require("../repository/cartRepository");
const logger = require("../logger");

async function getRentals(userId, status = null) {
  logger.info(
    `RentalService: getRentals - Fetching rentals for user: ${userId}, status: ${
      status || "all"
    }`
  );
  try {
    const rentals = await RentalRepository.findByUserId(userId, status);
    logger.info(
      `RentalService: getRentals - Successfully fetched ${rentals.length} rentals for user: ${userId}`
    );
    return rentals;
  } catch (error) {
    logger.error(
      `RentalService: getRentals - Error fetching rentals for user ${userId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getRentalById(userId, rentalId) {
  logger.info(
    `RentalService: getRentalById - Fetching rental: ${rentalId} for user: ${userId}`
  );
  try {
    const rental = await RentalRepository.findById(rentalId);
    if (!rental) {
      logger.warn(
        `RentalService: getRentalById - Rental not found: ${rentalId}`
      );
      throw new NotFoundError("Rental not found");
    }

    // Verify rental belongs to user (unless admin)
    if (rental.created_by && rental.created_by._id && rental.created_by._id.toString() !== userId.toString()) {
      // Check if user is admin
      const UserRepository = require("../repository/userRepository");
      const user = await UserRepository.findById(userId);
      if (user && user.role_id) {
        await user.populate("role_id");
      }
      const isAdmin = user?.role_id?.role_name?.toLowerCase() === "admin";
      
      if (!isAdmin) {
        logger.warn(
          `RentalService: getRentalById - Unauthorized: Rental does not belong to user`
        );
        throw new BadRequestError("Unauthorized");
      }
    }

    logger.info(
      `RentalService: getRentalById - Successfully fetched rental: ${rentalId}`
    );
    return rental;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `RentalService: getRentalById - Error fetching rental: ${error.message}`,
      error
    );
    throw error;
  }
}

async function addRental(userId, data) {
  logger.info(
    `RentalService: addRental - Creating rental for user: ${userId}, product: ${data.product_id}`
  );
  try {
    // Validate required fields
    const { product_id, rental_start_date, rental_end_date } = data;
    if (!product_id) {
      logger.warn(
        "RentalService: addRental - Missing required field: product_id"
      );
      throw new BadRequestError("product_id is required");
    }
    if (!rental_start_date) {
      logger.warn(
        "RentalService: addRental - Missing required field: rental_start_date"
      );
      throw new BadRequestError("rental_start_date is required");
    }
    if (!rental_end_date) {
      logger.warn(
        "RentalService: addRental - Missing required field: rental_end_date"
      );
      throw new BadRequestError("rental_end_date is required");
    }

    // Validate dates
    const dateValidation = validateRentalDates(
      rental_start_date,
      rental_end_date
    );
    if (!dateValidation.isValid) {
      logger.warn(
        `RentalService: addRental - Invalid dates: ${dateValidation.error}`
      );
      throw new BadRequestError(dateValidation.error);
    }

    // Check if product exists and get product details
    const product = await ProductRepository.findById(product_id);
    if (!product) {
      logger.warn(
        `RentalService: addRental - Product not found: ${product_id}`
      );
      throw new NotFoundError("Product not found");
    }

    // Check if product supports rental
    if (!product.is_support_for_rental) {
      logger.warn(
        `RentalService: addRental - Product does not support rental: ${product_id}`
      );
      throw new BadRequestError("Product does not support rental");
    }

    // Check if product is active
    if (!product.is_active) {
      logger.warn(
        `RentalService: addRental - Product is not active: ${product_id}`
      );
      throw new BadRequestError("Product is not active");
    }

    // Calculate available quantity
    const availableQuantity = product.quantity - (product.rented_quantity || 0);
    if (availableQuantity < 1) {
      logger.warn(
        `RentalService: addRental - No units available for rental. Available: ${availableQuantity}`
      );
      throw new BadRequestError("No units available for rental");
    }

    // Normalize size and color
    const normalizedSize =
      data.size && data.size.trim() !== "" ? data.size.trim() : "";
    const normalizedColor =
      data.color && data.color.trim() !== "" ? data.color.trim() : "";

    // Check if user already has an active rental for this product (same size/color)
    const existingRental = await RentalRepository.findByUserAndProduct(
      userId,
      product_id,
      normalizedSize,
      normalizedColor
    );

    if (existingRental) {
      logger.warn(
        `RentalService: addRental - User already has an active rental for this product: ${existingRental._id}`
      );
      throw new BadRequestError(
        "You already have an active rental for this product"
      );
    }

    // Calculate rental amount
    const rentalCalculation = calculateRentalAmount(
      product,
      rental_start_date,
      rental_end_date
    );

    // Validate security deposit
    if (!product.security_deposit || product.security_deposit < 0) {
      throw new BadRequestError("Product security_deposit is required for rental");
    }

    // Create rental_items array (single item for backward compatibility)
    const rentalItems = [{
      rental_item_id: require("uuid").v4(),
      product_id: product_id,
      quantity: 1,
      size: normalizedSize,
      color: normalizedColor,
      rental_price: rentalCalculation.total_amount,
      security_deposit: product.security_deposit,
      return_status: "NOT_RETURNED",
    }];

    const totalSecurityDeposit = product.security_deposit;
    const totalAmount = rentalCalculation.total_amount + totalSecurityDeposit;

    // Create rental record (without auto-activation - wait for payment)
    const rental = await RentalRepository.create({
      created_by: userId,
      rental_items: rentalItems,
      rental_start_date: new Date(rental_start_date),
      rental_end_date: new Date(rental_end_date),
      rental_status: "PENDING_PAYMENT",
      payment_status: "PENDING",
      rental_days: rentalCalculation.rental_days,
      total_rental_amount: rentalCalculation.total_amount,
      total_security_deposit: totalSecurityDeposit,
      total_amount: totalAmount,
    });

    // Don't auto-activate - wait for payment confirmation
    // User needs to checkout with address and payment

    logger.info(
      `RentalService: addRental - Successfully created and activated rental: ${rental._id}`
    );

    // Return updated rental
    return await RentalRepository.findById(rental._id);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle duplicate key errors (unique constraint violation)
    if (error.code === 11000) {
      logger.warn(
        `RentalService: addRental - Duplicate rental: ${error.message}`
      );
      throw new BadRequestError(
        "You already have an active rental for this product"
      );
    }
    logger.error(
      `RentalService: addRental - Error creating rental: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to create rental");
  }
}

// Helper function to activate rental (updates product rented_quantity and status)
async function activateRental(rentalId) {
  logger.info(
    `RentalService: activateRental - Activating rental: ${rentalId}`
  );
  try {
    const rental = await RentalRepository.findById(rentalId);
    if (!rental) {
      throw new NotFoundError("Rental not found");
    }

    // Update all products in rental_items
    for (const item of rental.rental_items) {
      const product = await ProductRepository.findById(item.product_id);
      if (!product) {
        logger.warn(`Product not found: ${item.product_id}`);
        continue;
      }

      // Increment rented_quantity by item quantity
      const newRentedQuantity = (product.rented_quantity || 0) + item.quantity;
      const availableQuantity = (product.quantity || 0) - newRentedQuantity;
      const inStock = availableQuantity > 0;
      
      const updateData = {
        rented_quantity: newRentedQuantity,
        in_stock: inStock,
        updated_date: new Date(),
      };

      // Update status to RENTED only if all units are rented
      if (newRentedQuantity >= product.quantity) {
        updateData.status = "RENTED";
      }

      await ProductRepository.update(item.product_id, updateData);
    }

    // Update rental status to ACTIVE
    await RentalRepository.update(rentalId, {
      rental_status: "ACTIVE",
      payment_status: "PAID",
      payment_date: new Date(),
      rental_activated_date: new Date(),
      payment_confirmed_date: new Date(),
    });

    logger.info(
      `RentalService: activateRental - Successfully activated rental: ${rentalId}`
    );
  } catch (error) {
    logger.error(
      `RentalService: activateRental - Error activating rental: ${error.message}`,
      error
    );
    throw error;
  }
}

// Admin function to assess damage and adjust security deposit refund
async function assessDamage(rentalId, adminId, data) {
  logger.info(
    `RentalService: assessDamage - Assessing damage for rental: ${rentalId} by admin: ${adminId}`
  );
  try {
    const { rental_item_id, damage_amount, notes } = data;

    if (!rental_item_id) {
      throw new BadRequestError("rental_item_id is required");
    }

    if (damage_amount === undefined || damage_amount === null || damage_amount < 0) {
      throw new BadRequestError("damage_amount is required and must be 0 or greater");
    }

    // Get rental
    const rental = await RentalRepository.findById(rentalId);
    if (!rental) {
      throw new NotFoundError("Rental not found");
    }

    // Find the rental item
    const rentalItem = rental.rental_items.find(
      item => item.rental_item_id === rental_item_id
    );

    if (!rentalItem) {
      throw new NotFoundError("Rental item not found");
    }

    // Check if item is returned
    if (rentalItem.return_status !== "RETURNED") {
      throw new BadRequestError("Can only assess damage for returned items");
    }

    // Update damage assessment for the item
    const updatedRentalItems = rental.rental_items.map(item => {
      if (item.rental_item_id === rental_item_id) {
        return {
          ...item.toObject(),
          damage_assessment: {
            assessed: true,
            assessed_by: adminId,
            assessed_date: new Date(),
            damage_amount: damage_amount,
            notes: notes || "",
          },
          return_status: damage_amount > 0 ? "DAMAGED" : "RETURNED",
        };
      }
      return item;
    });

    // Calculate total deduction amount
    const totalDeduction = rental.security_deposit_deduction_amount || 0;
    const newTotalDeduction = totalDeduction + damage_amount;

    // Calculate refund amount (security deposit - deductions)
    const totalSecurityDeposit = rental.total_security_deposit;
    const refundAmount = Math.max(0, totalSecurityDeposit - newTotalDeduction);

    // Update rental
    const updateData = {
      rental_items: updatedRentalItems,
      security_deposit_deduction_amount: newTotalDeduction,
      security_deposit_refund_amount: refundAmount,
      security_deposit_refund_status: "PROCESSED",
      security_deposit_refund_date: new Date(),
      updated_date: new Date(),
    };

    await RentalRepository.update(rentalId, updateData);

    logger.info(
      `RentalService: assessDamage - Successfully assessed damage for rental item: ${rental_item_id}. Damage amount: ${damage_amount}, Refund amount: ${refundAmount}`
    );

    // Send damage assessment and security deposit refund emails asynchronously
    const EmailService = require("./emailService");
    const User = require("../models/User");
    const updatedRental = await RentalRepository.findById(rentalId);
    if (updatedRental && updatedRental.created_by) {
      const user = await User.findById(updatedRental.created_by._id || updatedRental.created_by);
      if (user && user.email) {
        // Send damage assessment email
        EmailService.sendRentalDamageAssessment(updatedRental, user, { notes }).catch(emailError => {
          logger.error(`RentalService: assessDamage - Error sending damage assessment email: ${emailError.message}`, emailError);
        });
        // Send security deposit refund email
        EmailService.sendSecurityDepositRefund(updatedRental, user).catch(emailError => {
          logger.error(`RentalService: assessDamage - Error sending security deposit refund email: ${emailError.message}`, emailError);
        });
      }
    }

    return updatedRental;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `RentalService: assessDamage - Error: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to assess damage");
  }
}

async function returnRental(userId, rentalId, data = {}) {
  logger.info(
    `RentalService: returnRental - Returning rental: ${rentalId} for user: ${userId}`
  );
  try {
    // Get rental
    const rental = await RentalRepository.findById(rentalId);
    if (!rental) {
      logger.warn(
        `RentalService: returnRental - Rental not found: ${rentalId}`
      );
      throw new NotFoundError("Rental not found");
    }

    // Verify rental belongs to user (unless admin)
    if (rental.created_by && rental.created_by._id && rental.created_by._id.toString() !== userId.toString()) {
      // Check if user is admin
      const UserRepository = require("../repository/userRepository");
      const user = await UserRepository.findById(userId);
      if (user && user.role_id) {
        await user.populate("role_id");
      }
      const isAdmin = user?.role_id?.role_name?.toLowerCase() === "admin";
      
      if (!isAdmin) {
        logger.warn(
          `RentalService: returnRental - Unauthorized: Rental does not belong to user`
        );
        throw new BadRequestError("Unauthorized");
      }
    }

    // Check if rental is active or partially returned
    if (!["ACTIVE", "PARTIALLY_RETURNED"].includes(rental.rental_status)) {
      logger.warn(
        `RentalService: returnRental - Rental cannot be returned. Current status: ${rental.rental_status}`
      );
      throw new BadRequestError(
        `Rental cannot be returned. Current status: ${rental.rental_status}`
      );
    }

    const { rental_item_ids, return_all } = data;

    // Determine which items to return
    let itemsToReturn = [];
    if (return_all === true || return_all === "true") {
      // Return all items that are not yet returned
      itemsToReturn = rental.rental_items.filter(
        item => item.return_status === "NOT_RETURNED"
      );
    } else if (rental_item_ids && Array.isArray(rental_item_ids) && rental_item_ids.length > 0) {
      // Return specific items
      itemsToReturn = rental.rental_items.filter(
        item => rental_item_ids.includes(item.rental_item_id) && item.return_status === "NOT_RETURNED"
      );
      if (itemsToReturn.length === 0) {
        throw new BadRequestError("No valid items to return or items already returned");
      }
    } else {
      // Default: return all items (backward compatibility)
      itemsToReturn = rental.rental_items.filter(
        item => item.return_status === "NOT_RETURNED"
      );
    }

    if (itemsToReturn.length === 0) {
      throw new BadRequestError("No items to return");
    }

    // Update rental items: mark as returned
    const updatedRentalItems = rental.rental_items.map(item => {
      const itemToReturn = itemsToReturn.find(itr => itr.rental_item_id === item.rental_item_id);
      if (itemToReturn) {
        return {
          ...item.toObject(),
          return_status: "RETURNED",
          return_date: new Date(),
          return_quantity: item.quantity,
        };
      }
      return item;
    });

    // Calculate total security deposit to refund (full amount for returned items)
    let totalRefundAmount = 0;
    for (const item of itemsToReturn) {
      totalRefundAmount += item.security_deposit;
    }

    // Update products: decrement rented_quantity
    for (const item of itemsToReturn) {
      const product = await ProductRepository.findById(item.product_id);
      if (product) {
        const newRentedQuantity = Math.max(0, (product.rented_quantity || 0) - item.quantity);
        const availableQuantity = (product.quantity || 0) - newRentedQuantity;
        const inStock = availableQuantity > 0;
        
        const updateData = {
          rented_quantity: newRentedQuantity,
          in_stock: inStock,
          status: "APPROVED", // Always set back to APPROVED when units are returned
          updated_date: new Date(),
        };

        await ProductRepository.update(item.product_id, updateData);
      }
    }

    // Determine new rental status
    const allReturned = updatedRentalItems.every(item => item.return_status === "RETURNED");
    const newRentalStatus = allReturned ? "COMPLETED" : "PARTIALLY_RETURNED";

    // Update rental
    const updateData = {
      rental_items: updatedRentalItems,
      rental_status: newRentalStatus,
      updated_date: new Date(),
    };

    // If all items returned, mark security deposit refund as processed
    if (allReturned) {
      updateData.security_deposit_refund_status = "PROCESSED";
      updateData.security_deposit_refund_amount = rental.total_security_deposit;
      updateData.security_deposit_refund_date = new Date();
    } else {
      // Partial return - mark as partially processed
      const currentRefundAmount = rental.security_deposit_refund_amount || 0;
      updateData.security_deposit_refund_status = "PARTIALLY_PROCESSED";
      updateData.security_deposit_refund_amount = currentRefundAmount + totalRefundAmount;
      updateData.security_deposit_refund_date = new Date();
    }

    await RentalRepository.update(rentalId, updateData);

    // TODO: Integrate with payment service to process actual refund
    // For now, we just mark it as processed
    logger.info(
      `RentalService: returnRental - Successfully returned ${itemsToReturn.length} item(s) from rental: ${rentalId}. Refund amount: ${totalRefundAmount}`
    );

    // Send return confirmation and security deposit refund emails asynchronously
    const EmailService = require("./emailService");
    const User = require("../models/User");
    const updatedRental = await RentalRepository.findById(rentalId);
    if (updatedRental && updatedRental.created_by) {
      const user = await User.findById(updatedRental.created_by._id || updatedRental.created_by);
      if (user && user.email) {
        // Send return confirmation email
        EmailService.sendRentalReturnConfirmation(updatedRental, user, itemsToReturn).catch(emailError => {
          logger.error(`RentalService: returnRental - Error sending return confirmation email: ${emailError.message}`, emailError);
        });
        // Send security deposit refund email if all items returned
        if (allReturned) {
          EmailService.sendSecurityDepositRefund(updatedRental, user).catch(emailError => {
            logger.error(`RentalService: returnRental - Error sending security deposit refund email: ${emailError.message}`, emailError);
          });
        }
      }
    }

    return updatedRental;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `RentalService: returnRental - Error returning rental: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to return rental");
  }
}

async function cancelRental(userId, rentalId) {
  logger.info(
    `RentalService: cancelRental - Cancelling rental: ${rentalId} for user: ${userId}`
  );
  try {
    // Get rental
    const rental = await RentalRepository.findById(rentalId);
    if (!rental) {
      logger.warn(
        `RentalService: cancelRental - Rental not found: ${rentalId}`
      );
      throw new NotFoundError("Rental not found");
    }

    // Verify rental belongs to user (unless admin)
    if (rental.created_by && rental.created_by._id && rental.created_by._id.toString() !== userId.toString()) {
      // Check if user is admin
      const UserRepository = require("../repository/userRepository");
      const user = await UserRepository.findById(userId);
      if (user && user.role_id) {
        await user.populate("role_id");
      }
      const isAdmin = user?.role_id?.role_name?.toLowerCase() === "admin";
      
      if (!isAdmin) {
        logger.warn(
          `RentalService: cancelRental - Unauthorized: Rental does not belong to user`
        );
        throw new BadRequestError("Unauthorized");
      }
    }

    // Check if rental can be cancelled (only PENDING_PAYMENT or ACTIVE)
    if (!["PENDING_PAYMENT", "ACTIVE"].includes(rental.rental_status)) {
      logger.warn(
        `RentalService: cancelRental - Rental cannot be cancelled. Current status: ${rental.rental_status}`
      );
      throw new BadRequestError(
        `Rental cannot be cancelled. Current status: ${rental.rental_status}`
      );
    }

    // Update rental status
    await RentalRepository.update(rentalId, {
      rental_status: "CANCELLED",
      updated_date: new Date(),
    });

    // If rental was active, update product rented_quantity for all items
    if (rental.rental_status === "ACTIVE") {
      for (const item of rental.rental_items) {
        const product = await ProductRepository.findById(item.product_id);
        if (product) {
          const newRentedQuantity = Math.max(
            0,
            (product.rented_quantity || 0) - item.quantity
          );
          const availableQuantity = (product.quantity || 0) - newRentedQuantity;
          const inStock = availableQuantity > 0;
          
          const updateData = {
            rented_quantity: newRentedQuantity,
            in_stock: inStock,
            status: "APPROVED", // Always set back to APPROVED when units are returned
            updated_date: new Date(),
          };

          await ProductRepository.update(item.product_id, updateData);
        }
      }
    }

    logger.info(
      `RentalService: cancelRental - Successfully cancelled rental: ${rentalId}`
    );
    
    // Send cancellation email asynchronously
    const EmailService = require("./emailService");
    const User = require("../models/User");
    const updatedRental = await RentalRepository.findById(rentalId);
    if (updatedRental && updatedRental.created_by) {
      const user = await User.findById(updatedRental.created_by._id || updatedRental.created_by);
      if (user && user.email) {
        EmailService.sendRentalCancelled(updatedRental, user).catch(emailError => {
          logger.error(`RentalService: cancelRental - Error sending cancellation email: ${emailError.message}`, emailError);
        });
      }
    }
    
    return updatedRental;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `RentalService: cancelRental - Error cancelling rental: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to cancel rental");
  }
}

// Future: Payment confirmation (stub for now)
async function confirmRentalPayment(userId, rentalId, paymentData) {
  logger.info(
    `RentalService: confirmRentalPayment - Confirming payment for rental: ${rentalId}`
  );
  // TODO: Implement payment verification when payment gateway is integrated
  // For now, this is a placeholder
  throw new BadRequestError("Payment confirmation not yet implemented");
}

async function addRentalFromCart(userId, data) {
  logger.info(
    `RentalService: addRentalFromCart - Creating rental from cart for user: ${userId}`
  );
  try {
    const { rental_start_date, rental_end_date, cart_item_ids } = data;

    // Validate dates
    if (!rental_start_date || !rental_end_date) {
      throw new BadRequestError("rental_start_date and rental_end_date are required");
    }

    const dateValidation = validateRentalDates(rental_start_date, rental_end_date);
    if (!dateValidation.isValid) {
      throw new BadRequestError(dateValidation.error);
    }

    // Get all cart items for user
    const allCartItems = await CartRepository.findByUserId(userId);
    
    // Filter only rental products
    const rentalCartItems = allCartItems.filter(item => 
      item.product_id && item.product_id.is_support_for_rental === true
    );

    if (rentalCartItems.length === 0) {
      throw new BadRequestError("No rental products found in cart");
    }

    // If cart_item_ids provided, filter to only selected items
    let selectedCartItems = rentalCartItems;
    if (cart_item_ids && Array.isArray(cart_item_ids) && cart_item_ids.length > 0) {
      selectedCartItems = rentalCartItems.filter(item => 
        cart_item_ids.includes(item._id.toString())
      );
      if (selectedCartItems.length === 0) {
        throw new BadRequestError("No valid rental items selected from cart");
      }
    }

    // Validate all selected products
    const rentalItems = [];
    for (const cartItem of selectedCartItems) {
      const product = cartItem.product_id;
      
      if (!product.is_active) {
        throw new BadRequestError(`Product ${product.name} is not active`);
      }

      if (!product.rental_price || product.rental_price <= 0) {
        throw new BadRequestError(`Product ${product.name} has invalid rental price`);
      }

      if (product.security_deposit === undefined || product.security_deposit === null || product.security_deposit < 0) {
        throw new BadRequestError(`Product ${product.name} has invalid security deposit`);
      }

      // Check available quantity
      const availableQuantity = (product.quantity || 0) - (product.rented_quantity || 0);
      if (availableQuantity < cartItem.quantity) {
        throw new BadRequestError(
          `Insufficient quantity for ${product.name}. Available: ${availableQuantity}, Requested: ${cartItem.quantity}`
        );
      }

      rentalItems.push({
        product: product,
        quantity: cartItem.quantity,
        size: cartItem.size || "",
        color: cartItem.color || "",
      });
    }

    // Calculate rental amounts for all items
    const rentalCalculation = calculateMultipleRentalAmount(
      rentalItems,
      rental_start_date,
      rental_end_date
    );

    // Create rental_items array for the rental model
    const rentalItemsForModel = rentalItems.map((item, index) => {
      const breakdown = rentalCalculation.items_breakdown[index];
      return {
        rental_item_id: require("uuid").v4(),
        product_id: item.product._id,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        rental_price: breakdown.item_rental_amount,
        security_deposit: breakdown.total_item_security_deposit,
        return_status: "NOT_RETURNED",
      };
    });

    // Create rental record
    const rental = await RentalRepository.create({
      created_by: userId,
      rental_items: rentalItemsForModel,
      rental_start_date: new Date(rental_start_date),
      rental_end_date: new Date(rental_end_date),
      rental_status: "PENDING_PAYMENT",
      payment_status: "PENDING",
      rental_days: rentalCalculation.rental_days,
      total_rental_amount: rentalCalculation.total_rental_amount,
      total_security_deposit: rentalCalculation.total_security_deposit,
      total_amount: rentalCalculation.total_amount,
    });

    // Remove selected items from cart
    const cartItemIdsToRemove = selectedCartItems.map(item => item._id);
    for (const cartItemId of cartItemIdsToRemove) {
      await CartRepository.delete(cartItemId);
    }

    logger.info(
      `RentalService: addRentalFromCart - Successfully created rental: ${rental._id} with ${rentalItems.length} items`
    );

    return await RentalRepository.findById(rental._id);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `RentalService: addRentalFromCart - Validation error: ${messages.join(", ")}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      logger.warn(
        `RentalService: addRentalFromCart - Duplicate rental: ${error.message}`
      );
      throw new BadRequestError("Duplicate rental detected");
    }
    logger.error(
      `RentalService: addRentalFromCart - Error: ${error.message}`,
      error
    );
    // Return the actual error message for debugging
    throw new BadRequestError(`Failed to create rental from cart: ${error.message}`);
  }
}

async function checkoutRental(userId, data) {
  logger.info(
    `RentalService: checkoutRental - Processing rental checkout for user: ${userId}, rental: ${data.rental_id}`
  );
  try {
    const { rental_id, shipping_address_id } = data;

    if (!rental_id) {
      throw new BadRequestError("rental_id is required");
    }

    if (!shipping_address_id) {
      throw new BadRequestError("shipping_address_id is required");
    }

    // Verify rental exists and belongs to user
    const rental = await RentalRepository.findById(rental_id);
    if (!rental) {
      throw new NotFoundError("Rental not found");
    }

    // Verify rental belongs to user (unless admin)
    if (rental.created_by && rental.created_by._id && rental.created_by._id.toString() !== userId.toString()) {
      // Check if user is admin
      const UserRepository = require("../repository/userRepository");
      const user = await UserRepository.findById(userId);
      if (user && user.role_id) {
        await user.populate("role_id");
      }
      const isAdmin = user?.role_id?.role_name?.toLowerCase() === "admin";
      
      if (!isAdmin) {
        throw new BadRequestError("Unauthorized");
      }
    }

    // Verify address belongs to user
    const AddressRepository = require("../repository/addressRepository");
    const address = await AddressRepository.findByIdAndUserId(
      shipping_address_id,
      userId
    );
    if (!address) {
      throw new NotFoundError("Shipping address not found");
    }

    // Update rental with address
    const updatedRental = await RentalRepository.update(rental_id, {
      shipping_address_id: shipping_address_id,
    });

    logger.info(
      `RentalService: checkoutRental - Successfully updated rental with address: ${rental_id}`
    );

    return updatedRental;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `RentalService: checkoutRental - Error: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to process rental checkout");
  }
}

/**
 * Get all rentals with filters (admin only)
 * @param {Object} filters - Filter options
 * @returns {Array} Array of rentals
 */
async function getAllRentals(filters = {}) {
  logger.info(
    `RentalService: getAllRentals - Fetching all rentals with filters: ${JSON.stringify(filters)}`
  );
  try {
    const rentals = await RentalRepository.findAll(filters);
    logger.info(
      `RentalService: getAllRentals - Successfully fetched ${rentals.length} rentals`
    );
    return rentals;
  } catch (error) {
    logger.error(
      `RentalService: getAllRentals - Error fetching rentals: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Get rental by ID (admin only - no ownership check)
 * @param {String} rentalId - Rental ID
 * @returns {Object} Rental object
 */
async function getRentalByIdAdmin(rentalId) {
  logger.info(
    `RentalService: getRentalByIdAdmin - Fetching rental: ${rentalId} (admin)`
  );
  try {
    const rental = await RentalRepository.findById(rentalId);
    if (!rental) {
      logger.warn(
        `RentalService: getRentalByIdAdmin - Rental not found: ${rentalId}`
      );
      throw new NotFoundError("Rental not found");
    }

    logger.info(
      `RentalService: getRentalByIdAdmin - Successfully fetched rental: ${rentalId}`
    );
    return rental;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `RentalService: getRentalByIdAdmin - Error fetching rental: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getRentals,
  getRentalById,
  getAllRentals,
  getRentalByIdAdmin,
  addRental,
  addRentalFromCart,
  returnRental,
  cancelRental,
  confirmRentalPayment,
  checkoutRental,
  assessDamage,
  activateRental,
};

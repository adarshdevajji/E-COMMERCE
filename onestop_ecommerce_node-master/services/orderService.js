const OrderRepository = require("../repository/orderRepository");
const AddressRepository = require("../repository/addressRepository");
const CartRepository = require("../repository/cartRepository");
const ProductRepository = require("../repository/productRepository");
const RentalRepository = require("../repository/rentalRepository");
const { getShippingCharges } = require("./shippingService");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");
const Product = require("../models/Product");

async function getUserOrders(userId, filters = {}) {
  logger.info(
    `OrderService: getUserOrders - Fetching orders for user: ${userId}, filters: ${JSON.stringify(
      filters
    )}`
  );
  try {
    const orders = await OrderRepository.findByUserId(userId, filters);
    logger.info(
      `OrderService: getUserOrders - Successfully fetched ${orders.length} orders for user: ${userId}`
    );
    return orders;
  } catch (error) {
    logger.error(
      `OrderService: getUserOrders - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getOrderById(userId, orderId) {
  logger.info(
    `OrderService: getOrderById - Fetching order ${orderId} for user: ${userId}`
  );
  try {
    const order = await OrderRepository.findById(orderId);
    if (!order) {
      logger.warn(`OrderService: getOrderById - Order not found: ${orderId}`);
      throw new NotFoundError("Order not found");
    }

    // Verify order belongs to user
    if (order.user_id._id.toString() !== userId.toString()) {
      logger.warn(
        `OrderService: getOrderById - Unauthorized: Order does not belong to user`
      );
      throw new BadRequestError("Unauthorized");
    }

    logger.info(
      `OrderService: getOrderById - Successfully fetched order: ${orderId}`
    );
    return order;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(`OrderService: getOrderById - Error: ${error.message}`, error);
    throw error;
  }
}

async function createOrderFromCart(userId, data) {
  logger.info(
    `OrderService: createOrderFromCart - Creating order from cart for user: ${userId}`
  );
  try {
    const { shipping_address_id, payment_method, payment_details } = data;

    // Validate shipping address
    if (!shipping_address_id) {
      logger.warn(
        "OrderService: createOrderFromCart - Missing shipping_address_id"
      );
      throw new BadRequestError("shipping_address_id is required");
    }

    const address = await AddressRepository.findByIdAndUserId(
      shipping_address_id,
      userId
    );
    if (!address) {
      logger.warn(
        `OrderService: createOrderFromCart - Address not found: ${shipping_address_id}`
      );
      throw new NotFoundError("Shipping address not found");
    }

    // Get user's cart items
    const cartItems = await CartRepository.findByUserId(userId);
    if (!cartItems || cartItems.length === 0) {
      logger.warn("OrderService: createOrderFromCart - Cart is empty");
      throw new BadRequestError("Cart is empty");
    }

    // Build order items and calculate totals
    const orderItems = [];
    let subtotal = 0;

    for (const cartItem of cartItems) {
      const product = cartItem.product_id;
      if (!product) {
        logger.warn(
          `OrderService: createOrderFromCart - Product not found for cart item: ${cartItem._id}`
        );
        throw new NotFoundError("Product not found in cart");
      }

      // Verify product is still available
      if (!product.is_active || product.status !== "APPROVED") {
        throw new BadRequestError(
          `Product ${product.name} is no longer available`
        );
      }

      if (!product.in_stock) {
        throw new BadRequestError(`Product ${product.name} is out of stock`);
      }

      // Check quantity availability
      if (cartItem.quantity > (product.quantity || 0)) {
        throw new BadRequestError(
          `Insufficient quantity for product ${product.name}`
        );
      }

      const itemPrice = product.price || 0;
      const itemSubtotal = itemPrice * cartItem.quantity;
      subtotal += itemSubtotal;

      orderItems.push({
        product_id: product._id || product.id,
        product_name: product.name,
        quantity: cartItem.quantity,
        price: itemPrice,
        size: cartItem.size || "",
        color: cartItem.color || "",
        subtotal: itemSubtotal,
      });
    }

    // Get shipping charges
    const shippingCharges = await getShippingCharges();
    const tax = 0; // Fixed rate: no tax
    const discount = 0; // Can be added later for coupons
    const totalAmount = subtotal + tax + shippingCharges - discount;

    // Create order
    const order = await OrderRepository.create({
      user_id: userId,
      order_type: "PURCHASE",
      order_status: "PENDING", // Will be updated after payment
      order_items: orderItems,
      shipping_address_id: shipping_address_id,
      subtotal: subtotal,
      tax: tax,
      shipping_charges: shippingCharges,
      discount: discount,
      total_amount: totalAmount,
      payment_status: "PENDING",
      payment_method: payment_method,
    });

    logger.info(
      `OrderService: createOrderFromCart - Successfully created order: ${order._id} with order_id: ${order.order_id}`
    );

    // Clear cart after successful order creation
    await CartRepository.deleteByUserId(userId);
    logger.info(
      `OrderService: createOrderFromCart - Cleared cart for user: ${userId}`
    );

    return order;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Log the full error details for debugging
    logger.error(
      `OrderService: createOrderFromCart - Error: ${error.message}`,
      { error: error.message, stack: error.stack, name: error.name }
    );
    // Return more specific error message if it's a validation error
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors || {}).map((e) => e.message);
      throw new BadRequestError(
        `Order validation failed: ${messages.join(", ")}`
      );
    }
    // Return the actual error message if it's meaningful
    if (error.message && error.message !== "Failed to create order") {
      throw new BadRequestError(`Failed to create order: ${error.message}`);
    }
    throw new BadRequestError("Failed to create order");
  }
}

async function createOrderFromRental(userId, data) {
  logger.info(
    `OrderService: createOrderFromRental - Creating order from rental for user: ${userId}`
  );
  try {
    const { rental_id, shipping_address_id, payment_method } = data;

    // Validate rental
    if (!rental_id) {
      logger.warn("OrderService: createOrderFromRental - Missing rental_id");
      throw new BadRequestError("rental_id is required");
    }

    const rental = await RentalRepository.findById(rental_id);
    if (!rental) {
      logger.warn(
        `OrderService: createOrderFromRental - Rental not found: ${rental_id}`
      );
      throw new NotFoundError("Rental not found");
    }

    // Verify rental belongs to user
    if (rental.created_by._id.toString() !== userId.toString()) {
      logger.warn(
        `OrderService: createOrderFromRental - Unauthorized: Rental does not belong to user`
      );
      throw new BadRequestError("Unauthorized");
    }

    // Validate shipping address
    if (!shipping_address_id) {
      logger.warn(
        "OrderService: createOrderFromRental - Missing shipping_address_id"
      );
      throw new BadRequestError("shipping_address_id is required");
    }

    const address = await AddressRepository.findByIdAndUserId(
      shipping_address_id,
      userId
    );
    if (!address) {
      logger.warn(
        `OrderService: createOrderFromRental - Address not found: ${shipping_address_id}`
      );
      throw new NotFoundError("Shipping address not found");
    }

    // Update rental with address
    await RentalRepository.update(rental_id, {
      shipping_address_id: shipping_address_id,
    });

    // Get shipping charges
    const shippingCharges = await getShippingCharges();
    const tax = 0; // Fixed rate: no tax
    const discount = 0;
    const totalAmount = rental.total_amount + tax + shippingCharges - discount;

    // Create order
    const order = await OrderRepository.create({
      user_id: userId,
      order_type: "RENTAL",
      order_status: "PENDING", // Will be updated after payment
      rental_id: rental_id,
      shipping_address_id: shipping_address_id,
      subtotal: rental.total_amount,
      tax: tax,
      shipping_charges: shippingCharges,
      discount: discount,
      total_amount: totalAmount,
      payment_status: "PENDING",
      payment_method: payment_method,
    });

    logger.info(
      `OrderService: createOrderFromRental - Successfully created order: ${order._id} with order_id: ${order.order_id}`
    );

    return order;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `OrderService: createOrderFromRental - Error: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to create order");
  }
}

async function updateOrderStatus(orderId, userId, status, reason = null) {
  logger.info(
    `OrderService: updateOrderStatus - Updating order ${orderId} status to: ${status}`
  );
  try {
    const order = await OrderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found");
    }

    // Verify order belongs to user (for cancellation)
    if (status === "CANCELLED") {
      if (order.user_id._id.toString() !== userId.toString()) {
        throw new BadRequestError("Unauthorized");
      }
    }

    const validStatuses = [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
      "REFUNDED",
    ];
    if (!validStatuses.includes(status)) {
      throw new BadRequestError(`Invalid order status: ${status}`);
    }

    const updateData = {
      order_status: status,
      updated_date: new Date(),
    };

    if (status === "SHIPPED") {
      updateData.shipped_date = new Date();
    } else if (status === "DELIVERED") {
      updateData.delivered_date = new Date();
    } else if (status === "CANCELLED") {
      updateData.cancelled_date = new Date();
      if (reason) {
        updateData.cancellation_reason = reason;
      }
    }

    const updatedOrder = await OrderRepository.update(orderId, updateData);

    // Send status-specific emails asynchronously
    const EmailService = require("./emailService");
    const User = require("../models/User");
    const user = await User.findById(order.user_id._id || order.user_id);
    
    if (user && user.email) {
      if (status === "SHIPPED") {
        EmailService.sendOrderShipped(updatedOrder, user).catch(emailError => {
          logger.error(`OrderService: updateOrderStatus - Error sending order shipped email: ${emailError.message}`, emailError);
        });
      } else if (status === "DELIVERED") {
        EmailService.sendOrderDelivered(updatedOrder, user).catch(emailError => {
          logger.error(`OrderService: updateOrderStatus - Error sending order delivered email: ${emailError.message}`, emailError);
        });
      } else if (status === "CANCELLED") {
        EmailService.sendOrderCancelled(updatedOrder, user, reason).catch(emailError => {
          logger.error(`OrderService: updateOrderStatus - Error sending order cancelled email: ${emailError.message}`, emailError);
        });
      } else if (status === "REFUNDED") {
        EmailService.sendOrderRefunded(updatedOrder, user).catch(emailError => {
          logger.error(`OrderService: updateOrderStatus - Error sending order refunded email: ${emailError.message}`, emailError);
        });
      }
    }

    // If order is confirmed, update product quantities
    if (status === "CONFIRMED" && order.order_type === "PURCHASE") {
      for (const item of order.order_items) {
        // Fetch product to calculate new quantity and in_stock
        const product = await Product.findById(item.product_id._id);
        if (product) {
          const newQuantity = (product.quantity || 0) - item.quantity;
          const availableQuantity = newQuantity - (product.rented_quantity || 0);
          const inStock = availableQuantity > 0;
          
          await Product.findByIdAndUpdate(item.product_id._id, {
            $inc: { quantity: -item.quantity },
            $set: {
              in_stock: inStock,
              updated_date: new Date(),
            },
          });
          logger.info(
            `OrderService: updateOrderStatus - Updated product ${item.product_id._id} quantity to ${newQuantity}, in_stock: ${inStock}`
          );
        }
      }
    }

    logger.info(
      `OrderService: updateOrderStatus - Successfully updated order ${orderId} status to: ${status}`
    );
    return updatedOrder;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `OrderService: updateOrderStatus - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getUserOrders,
  getOrderById,
  createOrderFromCart,
  createOrderFromRental,
  updateOrderStatus,
};

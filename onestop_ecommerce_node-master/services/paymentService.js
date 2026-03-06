const Razorpay = require("razorpay");
const logger = require("../logger");
const OrderRepository = require("../repository/orderRepository");
const RentalRepository = require("../repository/rentalRepository");

// Initialize Razorpay instance
let razorpayInstance = null;

function getRazorpayInstance() {
  if (!razorpayInstance) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      logger.error(
        "PaymentService: Razorpay credentials not found in environment variables. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET"
      );
      const error = new Error("Razorpay credentials not configured");
      error.name = "RazorpayConfigError";
      throw error;
    }

    try {
      razorpayInstance = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });

      logger.info("PaymentService: Razorpay instance initialized");
    } catch (error) {
      logger.error(
        `PaymentService: Failed to initialize Razorpay instance: ${error.message}`
      );
      throw error;
    }
  }

  return razorpayInstance;
}

/**
 * Create Razorpay order for payment
 * @param {Number} amount - Amount in paise (smallest currency unit)
 * @param {String} currency - Currency code (default: INR)
 * @param {Object} notes - Additional notes/metadata
 * @returns {Object} Razorpay order object
 */
async function createRazorpayOrder(amount, currency = "INR", notes = {}) {
  logger.info(
    `PaymentService: createRazorpayOrder - Creating Razorpay order for amount: ${amount} ${currency}`
  );
  try {
    const razorpay = getRazorpayInstance();

    // Validate amount
    if (!amount || amount <= 0) {
      throw new Error("Invalid amount. Amount must be greater than 0");
    }

    const options = {
      amount: amount, // Amount in paise
      currency: currency,
      receipt: `receipt_${Date.now()}`,
      notes: notes,
    };

    const order = await razorpay.orders.create(options);
    logger.info(
      `PaymentService: createRazorpayOrder - Successfully created Razorpay order: ${order.id}`
    );
    return order;
  } catch (error) {
    logger.error(
      `PaymentService: createRazorpayOrder - Error: ${error.message}`,
      {
        error: error.message,
        stack: error.stack,
        name: error.name,
        statusCode: error.statusCode,
      }
    );

    // Preserve the original error if it's a configuration error
    if (error.name === "RazorpayConfigError") {
      throw error;
    }

    throw new Error(`Failed to create Razorpay order: ${error.message}`);
  }
}

/**
 * Verify Razorpay payment signature
 * @param {String} razorpay_order_id - Razorpay order ID
 * @param {String} razorpay_payment_id - Razorpay payment ID
 * @param {String} razorpay_signature - Razorpay signature
 * @returns {Boolean} True if signature is valid
 */
function verifyPaymentSignature(
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature
) {
  logger.info(
    `PaymentService: verifyPaymentSignature - Verifying payment signature for order: ${razorpay_order_id}`
  );
  try {
    const crypto = require("crypto");
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      throw new Error("Razorpay key secret not configured");
    }

    const generatedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isValid = generatedSignature === razorpay_signature;

    if (isValid) {
      logger.info(
        `PaymentService: verifyPaymentSignature - Payment signature verified successfully`
      );
    } else {
      logger.warn(
        `PaymentService: verifyPaymentSignature - Payment signature verification failed`
      );
    }

    return isValid;
  } catch (error) {
    logger.error(
      `PaymentService: verifyPaymentSignature - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Process payment for an order
 * @param {String} orderId - Order ID (MongoDB _id)
 * @param {Object} paymentData - Payment data from Razorpay
 * @returns {Object} Updated order
 */
async function processOrderPayment(orderId, paymentData) {
  logger.info(
    `PaymentService: processOrderPayment - Processing payment for order: ${orderId}`
  );
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      paymentData;

    // Verify payment signature
    const isValid = verifyPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      logger.warn(
        `PaymentService: processOrderPayment - Invalid payment signature for order: ${orderId}`
      );
      throw new Error("Invalid payment signature");
    }

    // Get order
    const order = await OrderRepository.findById(orderId);
    if (!order) {
      throw new Error("Order not found");
    }

    // Update order with payment details
    const updatedOrder = await OrderRepository.update(orderId, {
      payment_status: "PAID",
      payment_method: "razorpay",
      payment_transaction_id: razorpay_payment_id,
      payment_date: new Date(),
      payment_amount: order.total_amount,
      order_status: "CONFIRMED", // Move order to confirmed status
    });

    // Update product quantities if it's a purchase order
    if (order.order_type === "PURCHASE" && order.order_items) {
      const Product = require("../models/Product");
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
            `PaymentService: processOrderPayment - Updated product ${item.product_id._id} quantity to ${newQuantity}, in_stock: ${inStock}`
          );
        }
      }
    }

    logger.info(
      `PaymentService: processOrderPayment - Successfully processed payment for order: ${orderId}`
    );

    // Send order confirmation email asynchronously
    const EmailService = require("./emailService");
    const User = require("../models/User");
    const populatedOrder = await OrderRepository.findById(orderId);
    if (populatedOrder && populatedOrder.user_id) {
      const user = await User.findById(populatedOrder.user_id._id || populatedOrder.user_id);
      if (user && user.email) {
        EmailService.sendOrderConfirmation(populatedOrder, user).catch(emailError => {
          logger.error(`PaymentService: processOrderPayment - Error sending order confirmation email: ${emailError.message}`, emailError);
        });
      }
    }

    return updatedOrder;
  } catch (error) {
    logger.error(
      `PaymentService: processOrderPayment - Error: ${error.message}`,
      error
    );
    
    // Send payment failed email if order exists
    try {
      const order = await OrderRepository.findById(orderId);
      if (order) {
        const EmailService = require("./emailService");
        const User = require("../models/User");
        const user = await User.findById(order.user_id._id || order.user_id);
        if (user && user.email) {
          EmailService.sendPaymentFailed(order, user, error.message).catch(emailError => {
            logger.error(`PaymentService: processOrderPayment - Error sending payment failed email: ${emailError.message}`, emailError);
          });
        }
      }
    } catch (emailError) {
      logger.error(`PaymentService: processOrderPayment - Error sending payment failed email: ${emailError.message}`, emailError);
    }
    
    throw error;
  }
}

/**
 * Process payment for a rental
 * @param {String} rentalId - Rental ID (MongoDB _id)
 * @param {Object} paymentData - Payment data from Razorpay
 * @returns {Object} Updated rental
 */
async function processRentalPayment(rentalId, paymentData) {
  logger.info(
    `PaymentService: processRentalPayment - Processing payment for rental: ${rentalId}`
  );
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      paymentData;

    // Verify payment signature
    const isValid = verifyPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      logger.warn(
        `PaymentService: processRentalPayment - Invalid payment signature for rental: ${rentalId}`
      );
      throw new Error("Invalid payment signature");
    }

    // Get rental
    const rental = await RentalRepository.findById(rentalId);
    if (!rental) {
      throw new Error("Rental not found");
    }

    // Update rental with payment details and activate
    const updatedRental = await RentalRepository.update(rentalId, {
      payment_status: "PAID",
      payment_method: "razorpay",
      payment_transaction_id: razorpay_payment_id,
      payment_date: new Date(),
      payment_amount: rental.total_amount,
      payment_confirmed_date: new Date(),
      rental_status: "ACTIVE",
      rental_activated_date: new Date(),
    });

    // Update product rented_quantity for all items in rental
    const Product = require("../models/Product");
    const ProductRepository = require("../repository/productRepository");
    
    for (const item of rental.rental_items) {
      const product = await ProductRepository.findById(item.product_id);
      if (product) {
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
        } else {
          updateData.status = "APPROVED";
        }

        await ProductRepository.update(item.product_id, updateData);
        logger.info(
          `PaymentService: processRentalPayment - Updated product ${item.product_id} rented_quantity to ${newRentedQuantity}, in_stock: ${inStock}`
        );
      }
    }

    logger.info(
      `PaymentService: processRentalPayment - Successfully processed payment for rental: ${rentalId}`
    );

    // Send rental confirmation email asynchronously
    const EmailService = require("./emailService");
    const User = require("../models/User");
    const populatedRental = await RentalRepository.findById(rentalId);
    if (populatedRental && populatedRental.created_by) {
      const user = await User.findById(populatedRental.created_by._id || populatedRental.created_by);
      if (user && user.email) {
        EmailService.sendRentalConfirmation(populatedRental, user).catch(emailError => {
          logger.error(`PaymentService: processRentalPayment - Error sending rental confirmation email: ${emailError.message}`, emailError);
        });
      }
    }

    return updatedRental;
  } catch (error) {
    logger.error(
      `PaymentService: processRentalPayment - Error: ${error.message}`,
      error
    );
    
    // Send payment failed email if rental exists
    try {
      const rental = await RentalRepository.findById(rentalId);
      if (rental) {
        const EmailService = require("./emailService");
        const User = require("../models/User");
        const user = await User.findById(rental.created_by._id || rental.created_by);
        if (user && user.email) {
          EmailService.sendPaymentFailed(rental, user, error.message).catch(emailError => {
            logger.error(`PaymentService: processRentalPayment - Error sending payment failed email: ${emailError.message}`, emailError);
          });
        }
      }
    } catch (emailError) {
      logger.error(`PaymentService: processRentalPayment - Error sending payment failed email: ${emailError.message}`, emailError);
    }
    
    throw error;
  }
}

/**
 * Create payment order for checkout
 * @param {String} type - "order" or "rental"
 * @param {String} id - Order ID or Rental ID
 * @param {Number} amount - Amount in rupees (will be converted to paise)
 * @returns {Object} Razorpay order object
 */
async function createPaymentOrder(type, id, amount) {
  logger.info(
    `PaymentService: createPaymentOrder - Creating payment order for ${type}: ${id}, amount: ${amount}`
  );
  try {
    // Convert amount to paise (Razorpay uses smallest currency unit)
    const amountInPaise = Math.round(amount * 100);

    const notes = {
      type: type,
      id: id.toString(),
    };

    const razorpayOrder = await createRazorpayOrder(
      amountInPaise,
      "INR",
      notes
    );

    logger.info(
      `PaymentService: createPaymentOrder - Successfully created payment order: ${razorpayOrder.id}`
    );

    return {
      razorpay_order_id: razorpayOrder.id,
      amount: amount,
      currency: "INR",
      key: process.env.RAZORPAY_KEY_ID, // Frontend needs this for Razorpay checkout
    };
  } catch (error) {
    logger.error(
      `PaymentService: createPaymentOrder - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  createRazorpayOrder,
  verifyPaymentSignature,
  processOrderPayment,
  processRentalPayment,
  createPaymentOrder,
};

const express = require("express");
const router = express.Router();
const orderService = require("../services/orderService");
const auth = require("../middlewares/auth");
const logger = require("../logger");

// Get user's orders - requires authentication
router.get("/", auth, async (req, res, next) => {
  logger.info(
    `OrderRoute: GET / - Request received to get orders for user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const filters = {
      order_status: req.query.order_status,
      order_type: req.query.order_type,
      payment_status: req.query.payment_status,
    };
    const orders = await orderService.getUserOrders(
      req.user._id || req.user.id,
      filters
    );
    logger.info(
      `OrderRoute: GET / - Successfully returned ${orders.length} orders`
    );
    res.json(orders);
  } catch (err) {
    logger.error(`OrderRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Get single order by ID - requires authentication
router.get("/:id", auth, async (req, res, next) => {
  logger.info(
    `OrderRoute: GET /:id - Request received for order id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const order = await orderService.getOrderById(
      req.user._id || req.user.id,
      req.params.id
    );
    logger.info(
      `OrderRoute: GET /:id - Successfully returned order: ${req.params.id}`
    );
    res.json(order);
  } catch (err) {
    logger.error(`OrderRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Create order from cart (checkout) - requires authentication
router.post("/checkout/cart", auth, async (req, res, next) => {
  logger.info(
    `OrderRoute: POST /checkout/cart - Request received to checkout cart by user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const order = await orderService.createOrderFromCart(
      req.user._id || req.user.id,
      req.body
    );
    logger.info(
      `OrderRoute: POST /checkout/cart - Successfully created order: ${order._id}`
    );
    res.status(201).json({
      message: "Order created successfully",
      success: true,
      order: order
    });
  } catch (err) {
    logger.error(
      `OrderRoute: POST /checkout/cart - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

// Create order from rental (checkout) - requires authentication
router.post("/checkout/rental", auth, async (req, res, next) => {
  logger.info(
    `OrderRoute: POST /checkout/rental - Request received to checkout rental by user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const order = await orderService.createOrderFromRental(
      req.user._id || req.user.id,
      req.body
    );
    logger.info(
      `OrderRoute: POST /checkout/rental - Successfully created order: ${order._id}`
    );
    res.status(201).json({
      message: "Order created successfully",
      success: true,
      order: order
    });
  } catch (err) {
    logger.error(
      `OrderRoute: POST /checkout/rental - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

// Cancel order - requires authentication
router.put("/:id/cancel", auth, async (req, res, next) => {
  logger.info(
    `OrderRoute: PUT /:id/cancel - Request received to cancel order: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const { reason } = req.body;
    const order = await orderService.updateOrderStatus(
      req.params.id,
      req.user._id || req.user.id,
      "CANCELLED",
      reason
    );
    logger.info(
      `OrderRoute: PUT /:id/cancel - Successfully cancelled order: ${req.params.id}`
    );
    res.json({
      message: "Order cancelled successfully",
      success: true,
      order: order
    });
  } catch (err) {
    logger.error(`OrderRoute: PUT /:id/cancel - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;

const express = require("express");
const router = express.Router();
const cartService = require("../services/cartService");
const auth = require("../middlewares/auth");
const logger = require("../logger");

// Get user's cart - requires authentication
router.get("/", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `CartRoute: GET / - Request received to get cart for user: ${userId}`
  );
  try {
    const cartItems = await cartService.getCart(userId);
    logger.info(
      `CartRoute: GET / - Successfully returned ${cartItems.length} cart items`
    );
    res.json(cartItems);
  } catch (err) {
    logger.error(`CartRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Add item to cart - requires authentication
router.post("/", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `CartRoute: POST / - Request received to add item to cart by user: ${userId}`
  );
  try {
    const cartItem = await cartService.addToCart(userId, req.body);
    logger.info(
      `CartRoute: POST / - Successfully added item to cart: ${cartItem._id}`
    );
    res.status(201).json({
      message: "Item added to cart successfully",
      success: true,
      cartItem: cartItem
    });
  } catch (err) {
    logger.error(`CartRoute: POST / - Error: ${err.message}`, err);
    next(err);
  }
});

// Update cart item quantity - requires authentication
router.put("/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `CartRoute: PUT /:id - Request received to update cart item: ${req.params.id} by user: ${userId}`
  );
  try {
    const { quantity } = req.body;
    if (!quantity) {
      logger.warn("CartRoute: PUT /:id - Missing quantity in request body");
      return res.status(400).json({ error: "quantity is required" });
    }
    const cartItem = await cartService.updateQuantity(
      userId,
      req.params.id,
      quantity
    );
    logger.info(
      `CartRoute: PUT /:id - Successfully updated cart item: ${req.params.id}`
    );
    res.json({
      message: "Cart item quantity updated successfully",
      success: true,
      cartItem: cartItem
    });
  } catch (err) {
    logger.error(`CartRoute: PUT /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Remove item from cart - requires authentication
router.delete("/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `CartRoute: DELETE /:id - Request received to remove cart item: ${req.params.id} by user: ${userId}`
  );
  try {
    await cartService.removeFromCart(userId, req.params.id);
    logger.info(
      `CartRoute: DELETE /:id - Successfully removed cart item: ${req.params.id}`
    );
    res.status(200).json({
      message: "Item removed from cart successfully",
      success: true
    });
  } catch (err) {
    logger.error(`CartRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

  // Clear entire cart - requires authentication
  router.delete("/", auth, async (req, res, next) => {
    const userId = req.user._id || req.user.id;
    logger.info(
      `CartRoute: DELETE / - Request received to clear cart for user: ${userId}`
    );
    try {
      await cartService.clearCart(userId);
      logger.info(
        `CartRoute: DELETE / - Successfully cleared cart for user: ${userId}`
      );
      res.status(200).json({
        message: "Cart cleared successfully",
        success: true
      });
    } catch (err) {
      logger.error(`CartRoute: DELETE / - Error: ${err.message}`, err);
      next(err);
    }
  });

  // Checkout cart - requires authentication
  router.post("/checkout", auth, async (req, res, next) => {
    const userId = req.user._id || req.user.id;
    logger.info(
      `CartRoute: POST /checkout - Request received to checkout cart for user: ${userId}`
    );
    try {
      const order = await cartService.checkout(userId, req.body);
      logger.info(
        `CartRoute: POST /checkout - Successfully processed checkout, order: ${order._id}`
      );
      res.status(201).json({
        message: "Order created successfully",
        success: true,
        order: order
      });
    } catch (err) {
      logger.error(`CartRoute: POST /checkout - Error: ${err.message}`, err);
      next(err);
    }
  });

  module.exports = router;

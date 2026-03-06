const express = require("express");
const router = express.Router();
const wishlistService = require("../services/wishlistService");
const auth = require("../middlewares/auth");
const logger = require("../logger");

// Get user's wishlist - requires authentication
router.get("/", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `WishlistRoute: GET / - Request received to get wishlist for user: ${userId}`
  );
  try {
    const wishlistItems = await wishlistService.getWishlist(userId);
    logger.info(
      `WishlistRoute: GET / - Successfully returned ${wishlistItems.length} wishlist items`
    );
    res.json(wishlistItems);
  } catch (err) {
    logger.error(`WishlistRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Add item to wishlist - requires authentication
router.post("/", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `WishlistRoute: POST / - Request received to add item to wishlist by user: ${userId}`
  );
  try {
    const wishlistItem = await wishlistService.addToWishlist(userId, req.body);
    logger.info(
      `WishlistRoute: POST / - Successfully added item to wishlist: ${wishlistItem._id}`
    );
    res.status(201).json({
      message: "Item added to wishlist successfully",
      success: true,
      wishlistItem: wishlistItem
    });
  } catch (err) {
    logger.error(`WishlistRoute: POST / - Error: ${err.message}`, err);
    next(err);
  }
});

// Remove item from wishlist - requires authentication
router.delete("/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `WishlistRoute: DELETE /:id - Request received to remove wishlist item: ${req.params.id} by user: ${userId}`
  );
  try {
    await wishlistService.removeFromWishlist(userId, req.params.id);
    logger.info(
      `WishlistRoute: DELETE /:id - Successfully removed wishlist item: ${req.params.id}`
    );
    res.status(200).json({
      message: "Item removed from wishlist successfully",
      success: true
    });
  } catch (err) {
    logger.error(`WishlistRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Clear entire wishlist - requires authentication
router.delete("/", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `WishlistRoute: DELETE / - Request received to clear wishlist for user: ${userId}`
  );
  try {
    await wishlistService.clearWishlist(userId);
    logger.info(
      `WishlistRoute: DELETE / - Successfully cleared wishlist for user: ${userId}`
    );
    res.status(200).json({
      message: "Wishlist cleared successfully",
      success: true
    });
  } catch (err) {
    logger.error(`WishlistRoute: DELETE / - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;

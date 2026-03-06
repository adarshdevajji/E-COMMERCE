const WishlistRepository = require("../repository/wishlistRepository");
const ProductRepository = require("../repository/productRepository");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

async function getWishlist(userId) {
  logger.info(
    `WishlistService: getWishlist - Fetching wishlist for user: ${userId}`
  );
  try {
    const wishlistItems = await WishlistRepository.findByUserId(userId);
    logger.info(
      `WishlistService: getWishlist - Successfully fetched ${wishlistItems.length} wishlist items for user: ${userId}`
    );
    return wishlistItems;
  } catch (error) {
    logger.error(
      `WishlistService: getWishlist - Error fetching wishlist for user ${userId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function addToWishlist(userId, data) {
  logger.info(
    `WishlistService: addToWishlist - Adding product to wishlist for user: ${userId}, product: ${data.product_id}`
  );
  try {
    // Validate required fields
    const { product_id } = data;
    if (!product_id) {
      logger.warn(
        "WishlistService: addToWishlist - Missing required field: product_id"
      );
      throw new BadRequestError("product_id is required");
    }

    // Check if product exists and get product details
    const product = await ProductRepository.findById(product_id);
    if (!product) {
      logger.warn(
        `WishlistService: addToWishlist - Product not found: ${product_id}`
      );
      throw new NotFoundError("Product not found");
    }

    // Check if product is active and approved
    if (!product.is_active || product.status !== "APPROVED") {
      logger.warn(
        `WishlistService: addToWishlist - Product is not available: ${product_id}`
      );
      throw new BadRequestError("Product is not available");
    }

    // Normalize size and color (convert null/undefined to empty string for consistency with unique index)
    const normalizedSize =
      data.size && data.size.trim() !== "" ? data.size.trim() : "";
    const normalizedColor =
      data.color && data.color.trim() !== "" ? data.color.trim() : "";

    // Check if item already exists in wishlist
    const existingWishlistItem = await WishlistRepository.findByUserAndProduct(
      userId,
      product_id,
      normalizedSize,
      normalizedColor
    );

    if (existingWishlistItem) {
      logger.warn(
        `WishlistService: addToWishlist - Item already exists in wishlist: ${existingWishlistItem._id}`
      );
      throw new BadRequestError("Item already exists in wishlist");
    }

    // Create new wishlist item
    const wishlistItem = await WishlistRepository.create({
      created_by: userId,
      product_id: product_id,
      size: normalizedSize, // Empty string if not provided (model default)
      color: normalizedColor, // Empty string if not provided (model default)
    });

    logger.info(
      `WishlistService: addToWishlist - Successfully created wishlist item: ${wishlistItem._id}`
    );
    return wishlistItem;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle duplicate key errors (unique constraint violation)
    if (error.code === 11000) {
      logger.warn(
        `WishlistService: addToWishlist - Duplicate wishlist item: ${error.message}`
      );
      throw new BadRequestError("Item already exists in wishlist");
    }
    logger.error(
      `WishlistService: addToWishlist - Error adding to wishlist: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to add item to wishlist");
  }
}

async function removeFromWishlist(userId, wishlistItemId) {
  logger.info(
    `WishlistService: removeFromWishlist - Removing wishlist item: ${wishlistItemId} for user: ${userId}`
  );
  try {
    // Get wishlist item to verify it exists and belongs to user
    const wishlistItems = await WishlistRepository.findByUserId(userId);
    const wishlistItem = wishlistItems.find(
      (item) => item._id.toString() === wishlistItemId.toString()
    );

    if (!wishlistItem) {
      logger.warn(
        `WishlistService: removeFromWishlist - Wishlist item not found: ${wishlistItemId}`
      );
      throw new NotFoundError("Wishlist item not found");
    }

    // Verify wishlist item belongs to user
    if (wishlistItem.created_by._id.toString() !== userId.toString()) {
      logger.warn(
        `WishlistService: removeFromWishlist - Unauthorized: Wishlist item does not belong to user`
      );
      throw new BadRequestError("Unauthorized");
    }

    // Delete wishlist item
    await WishlistRepository.delete(wishlistItemId);
    logger.info(
      `WishlistService: removeFromWishlist - Successfully removed wishlist item: ${wishlistItemId}`
    );
    return { message: "Wishlist item removed successfully" };
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `WishlistService: removeFromWishlist - Error removing wishlist item: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to remove wishlist item");
  }
}

async function clearWishlist(userId) {
  logger.info(
    `WishlistService: clearWishlist - Clearing all wishlist items for user: ${userId}`
  );
  try {
    await WishlistRepository.deleteByUserId(userId);
    logger.info(
      `WishlistService: clearWishlist - Successfully cleared wishlist for user: ${userId}`
    );
    return { message: "Wishlist cleared successfully" };
  } catch (error) {
    logger.error(
      `WishlistService: clearWishlist - Error clearing wishlist: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to clear wishlist");
  }
}

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
};

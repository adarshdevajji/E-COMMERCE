const Wishlist = require("../models/Wishlist");
const logger = require("../logger");

async function findByUserId(userId) {
  logger.info(
    `WishlistRepository: findByUserId - Starting database query for user id: ${userId}`
  );
  try {
    const wishlistItems = await Wishlist.find({ created_by: userId })
      .populate("product_id")
      .populate("created_by", "user_id firstname lastname email username");
    logger.info(
      `WishlistRepository: findByUserId - Successfully retrieved ${wishlistItems.length} wishlist items for user: ${userId}`
    );
    return wishlistItems;
  } catch (error) {
    logger.error(
      `WishlistRepository: findByUserId - Database error for user ${userId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByUserAndProduct(userId, productId, size = "", color = "") {
  logger.info(
    `WishlistRepository: findByUserAndProduct - Starting database query for user: ${userId}, product: ${productId}, size: ${size}, color: ${color}`
  );
  try {
    const query = {
      created_by: userId,
      product_id: productId,
    };

    // Handle size: if provided (non-empty), match exactly; if empty, match null/undefined/empty string
    if (size && size !== "") {
      query.size = size;
    } else {
      // Match items where size is null, undefined, empty string, or doesn't exist
      query.$or = [{ size: null }, { size: "" }, { size: { $exists: false } }];
    }

    // Handle color: if provided (non-empty), match exactly; if empty, match null/undefined/empty string
    // Need to combine with size condition using $and
    const colorCondition = {};
    if (color && color !== "") {
      colorCondition.color = color;
    } else {
      colorCondition.$or = [
        { color: null },
        { color: "" },
        { color: { $exists: false } },
      ];
    }

    // Combine size and color conditions
    if (query.$or) {
      query.$and = [{ $or: query.$or }, colorCondition];
      delete query.$or;
    } else {
      Object.assign(query, colorCondition);
    }

    const wishlistItem = await Wishlist.findOne(query);
    if (wishlistItem) {
      logger.info(
        `WishlistRepository: findByUserAndProduct - Found existing wishlist item: ${wishlistItem._id}`
      );
    } else {
      logger.info(
        `WishlistRepository: findByUserAndProduct - No existing wishlist item found`
      );
    }
    return wishlistItem;
  } catch (error) {
    logger.error(
      `WishlistRepository: findByUserAndProduct - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `WishlistRepository: create - Starting database operation to create wishlist item for user: ${data.created_by}, product: ${data.product_id}`
  );
  try {
    const wishlistItem = new Wishlist(data);
    const savedWishlistItem = await wishlistItem.save();
    await savedWishlistItem.populate("product_id");
    await savedWishlistItem.populate(
      "created_by",
      "user_id firstname lastname email username"
    );
    logger.info(
      `WishlistRepository: create - Successfully created wishlist item in database: ${savedWishlistItem._id}`
    );
    return savedWishlistItem;
  } catch (error) {
    logger.error(
      `WishlistRepository: create - Database error creating wishlist item: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteWishlistItem(id) {
  logger.info(
    `WishlistRepository: deleteWishlistItem - Starting database operation to delete wishlist item id: ${id}`
  );
  try {
    const result = await Wishlist.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `WishlistRepository: deleteWishlistItem - Successfully deleted wishlist item from database: ${id}`
      );
    } else {
      logger.warn(
        `WishlistRepository: deleteWishlistItem - Wishlist item not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `WishlistRepository: deleteWishlistItem - Database error deleting wishlist item ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteByUserId(userId) {
  logger.info(
    `WishlistRepository: deleteByUserId - Starting database operation to delete all wishlist items for user: ${userId}`
  );
  try {
    const result = await Wishlist.deleteMany({ created_by: userId });
    logger.info(
      `WishlistRepository: deleteByUserId - Successfully deleted ${result.deletedCount} wishlist items for user: ${userId}`
    );
    return result;
  } catch (error) {
    logger.error(
      `WishlistRepository: deleteByUserId - Database error deleting wishlist items for user ${userId}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findByUserId,
  findByUserAndProduct,
  create,
  delete: deleteWishlistItem,
  deleteByUserId,
};

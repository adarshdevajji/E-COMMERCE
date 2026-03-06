const Cart = require("../models/Cart");
const logger = require("../logger");

async function findByUserId(userId) {
  logger.info(
    `CartRepository: findByUserId - Starting database query for user id: ${userId}`
  );
  try {
    const cartItems = await Cart.find({ created_by: userId })
      .populate("product_id")
      .populate("created_by", "user_id firstname lastname email username");
    logger.info(
      `CartRepository: findByUserId - Successfully retrieved ${cartItems.length} cart items for user: ${userId}`
    );
    return cartItems;
  } catch (error) {
    logger.error(
      `CartRepository: findByUserId - Database error for user ${userId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByUserAndProduct(userId, productId, size = "", color = "") {
  logger.info(
    `CartRepository: findByUserAndProduct - Starting database query for user: ${userId}, product: ${productId}, size: ${size}, color: ${color}`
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

    const cartItem = await Cart.findOne(query);
    if (cartItem) {
      logger.info(
        `CartRepository: findByUserAndProduct - Found existing cart item: ${cartItem._id}`
      );
    } else {
      logger.info(
        `CartRepository: findByUserAndProduct - No existing cart item found`
      );
    }
    return cartItem;
  } catch (error) {
    logger.error(
      `CartRepository: findByUserAndProduct - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `CartRepository: create - Starting database operation to create cart item for user: ${data.created_by}, product: ${data.product_id}`
  );
  try {
    const cartItem = new Cart(data);
    const savedCartItem = await cartItem.save();
    await savedCartItem.populate("product_id");
    await savedCartItem.populate(
      "created_by",
      "user_id firstname lastname email username"
    );
    logger.info(
      `CartRepository: create - Successfully created cart item in database: ${savedCartItem._id}`
    );
    return savedCartItem;
  } catch (error) {
    logger.error(
      `CartRepository: create - Database error creating cart item: ${error.message}`,
      error
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(
    `CartRepository: update - Starting database operation to update cart item id: ${id}`
  );
  try {
    data.updated_date = new Date();
    const cartItem = await Cart.findByIdAndUpdate(id, data, { new: true })
      .populate("product_id")
      .populate("created_by", "user_id firstname lastname email username");
    if (cartItem) {
      logger.info(
        `CartRepository: update - Successfully updated cart item in database: ${id}`
      );
    } else {
      logger.warn(
        `CartRepository: update - Cart item not found for update: ${id}`
      );
    }
    return cartItem;
  } catch (error) {
    logger.error(
      `CartRepository: update - Database error updating cart item ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteCartItem(id) {
  logger.info(
    `CartRepository: deleteCartItem - Starting database operation to delete cart item id: ${id}`
  );
  try {
    const result = await Cart.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `CartRepository: deleteCartItem - Successfully deleted cart item from database: ${id}`
      );
    } else {
      logger.warn(
        `CartRepository: deleteCartItem - Cart item not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `CartRepository: deleteCartItem - Database error deleting cart item ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteByUserId(userId) {
  logger.info(
    `CartRepository: deleteByUserId - Starting database operation to delete all cart items for user: ${userId}`
  );
  try {
    const result = await Cart.deleteMany({ created_by: userId });
    logger.info(
      `CartRepository: deleteByUserId - Successfully deleted ${result.deletedCount} cart items for user: ${userId}`
    );
    return result;
  } catch (error) {
    logger.error(
      `CartRepository: deleteByUserId - Database error deleting cart items for user ${userId}: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Find all users who have a specific product in their cart
 * @param {String} productId - Product ID
 * @returns {Array} Array of user objects with email addresses
 */
async function findUsersWithProductInCart(productId) {
  logger.info(
    `CartRepository: findUsersWithProductInCart - Finding users with product ${productId} in cart`
  );
  try {
    const cartItems = await Cart.find({ product_id: productId })
      .populate("created_by", "user_id email firstname lastname is_active");
    
    // Get unique users with their email addresses
    const users = [];
    const userIds = new Set();
    
    for (const cartItem of cartItems) {
      const user = cartItem.created_by;
      if (user && user.email && user.is_active && !userIds.has(user._id.toString())) {
        userIds.add(user._id.toString());
        users.push({
          _id: user._id,
          email: user.email,
          firstname: user.firstname || "",
          lastname: user.lastname || "",
        });
      }
    }
    
    logger.info(
      `CartRepository: findUsersWithProductInCart - Found ${users.length} unique users with product ${productId} in cart`
    );
    return users;
  } catch (error) {
    logger.error(
      `CartRepository: findUsersWithProductInCart - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findByUserId,
  findByUserAndProduct,
  create,
  update,
  delete: deleteCartItem,
  deleteByUserId,
  findUsersWithProductInCart,
};

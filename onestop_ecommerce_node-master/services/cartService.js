const CartRepository = require("../repository/cartRepository");
const ProductRepository = require("../repository/productRepository");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

async function getCart(userId) {
  logger.info(`CartService: getCart - Fetching cart for user: ${userId}`);
  try {
    const cartItems = await CartRepository.findByUserId(userId);
    logger.info(
      `CartService: getCart - Successfully fetched ${cartItems.length} cart items for user: ${userId}`
    );
    return cartItems;
  } catch (error) {
    logger.error(
      `CartService: getCart - Error fetching cart for user ${userId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function addToCart(userId, data) {
  logger.info(
    `CartService: addToCart - Adding product to cart for user: ${userId}, product: ${data.product_id}`
  );
  try {
    // Validate required fields
    const { product_id, quantity } = data;
    if (!product_id) {
      logger.warn(
        "CartService: addToCart - Missing required field: product_id"
      );
      throw new BadRequestError("product_id is required");
    }
    if (!quantity || quantity < 1) {
      logger.warn("CartService: addToCart - Invalid quantity");
      throw new BadRequestError("quantity must be at least 1");
    }

    // Check if product exists and get product details
    const product = await ProductRepository.findById(product_id);
    if (!product) {
      logger.warn(`CartService: addToCart - Product not found: ${product_id}`);
      throw new NotFoundError("Product not found");
    }

    // Check if product is active and approved
    if (!product.is_active || product.status !== "APPROVED") {
      logger.warn(
        `CartService: addToCart - Product is not available: ${product_id}`
      );
      throw new BadRequestError("Product is not available");
    }

    // Check if product is in stock
    if (!product.in_stock) {
      logger.warn(
        `CartService: addToCart - Product is out of stock: ${product_id}`
      );
      throw new BadRequestError("Product is out of stock");
    }

    // Check if requested quantity is available
    const requestedQuantity = Number(quantity);
    const availableQuantity = product.quantity || 0;

    // Normalize size and color (convert null/undefined to empty string for consistency with unique index)
    const normalizedSize =
      data.size && data.size.trim() !== "" ? data.size.trim() : "";
    const normalizedColor =
      data.color && data.color.trim() !== "" ? data.color.trim() : "";

    // Check if item already exists in cart
    const existingCartItem = await CartRepository.findByUserAndProduct(
      userId,
      product_id,
      normalizedSize,
      normalizedColor
    );

    let finalQuantity = requestedQuantity;
    if (existingCartItem) {
      // If item exists, add to existing quantity
      finalQuantity = existingCartItem.quantity + requestedQuantity;
      logger.info(
        `CartService: addToCart - Item already in cart, updating quantity from ${existingCartItem.quantity} to ${finalQuantity}`
      );
    }

    // Validate total quantity doesn't exceed available quantity
    if (finalQuantity > availableQuantity) {
      logger.warn(
        `CartService: addToCart - Insufficient quantity. Available: ${availableQuantity}, Requested: ${finalQuantity}`
      );
      throw new BadRequestError(
        `Insufficient quantity. Available: ${availableQuantity}, Requested: ${finalQuantity}`
      );
    }

    // Create or update cart item
    let cartItem;
    if (existingCartItem) {
      // Update existing cart item
      cartItem = await CartRepository.update(existingCartItem._id, {
        quantity: finalQuantity,
      });
      logger.info(
        `CartService: addToCart - Successfully updated cart item: ${cartItem._id}`
      );
    } else {
      // Create new cart item (use empty string for consistency with unique index)
      cartItem = await CartRepository.create({
        created_by: userId,
        product_id: product_id,
        quantity: requestedQuantity,
        size: normalizedSize, // Empty string if not provided (model default)
        color: normalizedColor, // Empty string if not provided (model default)
      });
      logger.info(
        `CartService: addToCart - Successfully created cart item: ${cartItem._id}`
      );
    }

    return cartItem;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle duplicate key errors (unique constraint violation)
    if (error.code === 11000) {
      logger.warn(
        `CartService: addToCart - Duplicate cart item: ${error.message}`
      );
      throw new BadRequestError("Item already exists in cart");
    }
    logger.error(
      `CartService: addToCart - Error adding to cart: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to add item to cart");
  }
}

async function updateQuantity(userId, cartItemId, quantity) {
  logger.info(
    `CartService: updateQuantity - Updating quantity for cart item: ${cartItemId}, user: ${userId}, new quantity: ${quantity}`
  );
  try {
    // Validate quantity
    if (!quantity || quantity < 1) {
      logger.warn("CartService: updateQuantity - Invalid quantity");
      throw new BadRequestError("quantity must be at least 1");
    }

    // Get cart item
    const cartItems = await CartRepository.findByUserId(userId);
    const cartItem = cartItems.find(
      (item) => item._id.toString() === cartItemId.toString()
    );

    if (!cartItem) {
      logger.warn(
        `CartService: updateQuantity - Cart item not found: ${cartItemId}`
      );
      throw new NotFoundError("Cart item not found");
    }

    // Verify cart item belongs to user
    if (cartItem.created_by._id.toString() !== userId.toString()) {
      logger.warn(
        `CartService: updateQuantity - Unauthorized: Cart item does not belong to user`
      );
      throw new BadRequestError("Unauthorized");
    }

    // Get product to check available quantity
    const product = await ProductRepository.findById(cartItem.product_id._id);
    if (!product) {
      logger.warn(
        `CartService: updateQuantity - Product not found: ${cartItem.product_id._id}`
      );
      throw new NotFoundError("Product not found");
    }

    // Check if requested quantity is available
    const requestedQuantity = Number(quantity);
    const availableQuantity = product.quantity || 0;

    if (requestedQuantity > availableQuantity) {
      logger.warn(
        `CartService: updateQuantity - Insufficient quantity. Available: ${availableQuantity}, Requested: ${requestedQuantity}`
      );
      throw new BadRequestError(
        `Insufficient quantity. Available: ${availableQuantity}, Requested: ${requestedQuantity}`
      );
    }

    // Update cart item
    const updatedCartItem = await CartRepository.update(cartItemId, {
      quantity: requestedQuantity,
    });

    logger.info(
      `CartService: updateQuantity - Successfully updated cart item: ${cartItemId}`
    );
    return updatedCartItem;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `CartService: updateQuantity - Error updating quantity: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to update cart item quantity");
  }
}

async function removeFromCart(userId, cartItemId) {
  logger.info(
    `CartService: removeFromCart - Removing cart item: ${cartItemId} for user: ${userId}`
  );
  try {
    // Get cart item to verify it exists and belongs to user
    const cartItems = await CartRepository.findByUserId(userId);
    const cartItem = cartItems.find(
      (item) => item._id.toString() === cartItemId.toString()
    );

    if (!cartItem) {
      logger.warn(
        `CartService: removeFromCart - Cart item not found: ${cartItemId}`
      );
      throw new NotFoundError("Cart item not found");
    }

    // Verify cart item belongs to user
    if (cartItem.created_by._id.toString() !== userId.toString()) {
      logger.warn(
        `CartService: removeFromCart - Unauthorized: Cart item does not belong to user`
      );
      throw new BadRequestError("Unauthorized");
    }

    // Delete cart item
    await CartRepository.delete(cartItemId);
    logger.info(
      `CartService: removeFromCart - Successfully removed cart item: ${cartItemId}`
    );
    return { message: "Cart item removed successfully" };
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `CartService: removeFromCart - Error removing cart item: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to remove cart item");
  }
}

async function clearCart(userId) {
  logger.info(
    `CartService: clearCart - Clearing all cart items for user: ${userId}`
  );
  try {
    await CartRepository.deleteByUserId(userId);
    logger.info(
      `CartService: clearCart - Successfully cleared cart for user: ${userId}`
    );
    return { message: "Cart cleared successfully" };
  } catch (error) {
    logger.error(
      `CartService: clearCart - Error clearing cart: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to clear cart");
  }
}

async function checkout(userId, data) {
  logger.info(
    `CartService: checkout - Processing checkout for user: ${userId}`
  );
  try {
    const OrderService = require("./orderService");

    // Create order from cart
    const order = await OrderService.createOrderFromCart(userId, data);

    // Clear cart after successful order creation
    await clearCart(userId);

    logger.info(
      `CartService: checkout - Successfully processed checkout and cleared cart for user: ${userId}, order: ${order._id}`
    );

    return order;
  } catch (error) {
    logger.error(
      `CartService: checkout - Error during checkout: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getCart,
  addToCart,
  updateQuantity,
  removeFromCart,
  clearCart,
  checkout,
};

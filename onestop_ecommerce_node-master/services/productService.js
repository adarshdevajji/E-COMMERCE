const ProductRepository = require("../repository/productRepository");
const CategoryRepository = require("../repository/categoryRepository");
const SubCategoryRepository = require("../repository/subCategoryRepository");
const CartRepository = require("../repository/cartRepository");
const VoteRepository = require("../repository/voteRepository");
const EmailService = require("./emailService");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

/**
 * Helper function to add vote counts to products
 */
async function addVoteCountsToProducts(products) {
  if (!products || products.length === 0) return products;
  
  try {
    const productIds = products.map(p => p._id || p.id);
    const voteCounts = await VoteRepository.getVoteCountsByProducts(productIds);
    
    return products.map(product => {
      const productId = (product._id || product.id).toString();
      const voteCount = voteCounts[productId] || 0;
      return {
        ...product.toObject ? product.toObject() : product,
        rental_vote_count: voteCount,
      };
    });
  } catch (error) {
    logger.error(`ProductService: addVoteCountsToProducts - Error: ${error.message}`, error);
    // Return products without vote counts if there's an error
    return products.map(product => ({
      ...product.toObject ? product.toObject() : product,
      rental_vote_count: 0,
    }));
  }
}

async function getAllProducts(filters = {}) {
  logger.info(
    `ProductService: getAllProducts - Starting to fetch all products with filters: ${JSON.stringify(filters)}`
  );
  try {
    const products = await ProductRepository.findAll(filters);
    // Add vote counts to products
    const productsWithVotes = await addVoteCountsToProducts(products);
    logger.info(
      `ProductService: getAllProducts - Successfully fetched ${productsWithVotes.length} products`
    );
    return productsWithVotes;
  } catch (error) {
    logger.error(
      `ProductService: getAllProducts - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Get products created by a specific seller
 * @param {String} sellerId - Seller user ID
 * @param {Object} filters - Optional filters
 * @returns {Array} Array of products
 */
async function getProductsBySeller(sellerId, filters = {}) {
  logger.info(
    `ProductService: getProductsBySeller - Fetching products for seller: ${sellerId}`
  );
  try {
    const products = await ProductRepository.findByCreator(sellerId, filters);
    // Add vote counts to products
    const productsWithVotes = await addVoteCountsToProducts(products);
    logger.info(
      `ProductService: getProductsBySeller - Successfully fetched ${productsWithVotes.length} products for seller: ${sellerId}`
    );
    return productsWithVotes;
  } catch (error) {
    logger.error(
      `ProductService: getProductsBySeller - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getProductById(id) {
  logger.info(
    `ProductService: getProductById - Fetching product with id: ${id}`
  );
  try {
  const product = await ProductRepository.findById(id);
  if (!product) {
      logger.warn(
        `ProductService: getProductById - Product not found with id: ${id}`
      );
      throw new NotFoundError("Product not found");
    }
    
    // Add vote count to product
    const voteCount = await VoteRepository.getVoteCountByProduct(id);
    const productWithVote = {
      ...product.toObject ? product.toObject() : product,
      rental_vote_count: voteCount,
    };
    
    logger.info(
      `ProductService: getProductById - Successfully fetched product: ${id}`
    );
    return productWithVote;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `ProductService: getProductById - Error fetching product ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function createProduct(data) {
  logger.info(
    `ProductService: createProduct - Creating new product: ${
      data.name || "unknown"
    }`
  );
  try {
    // Validate required fields
    const { product_id, name, price } = data;
    const missingFields = [];
    if (!product_id) missingFields.push("product_id");
    if (!name) missingFields.push("name");
    if (price === undefined || price === null) missingFields.push("price");

    if (missingFields.length > 0) {
      logger.warn(
        `ProductService: createProduct - Missing required fields: ${missingFields.join(
          ", "
        )}`
      );
      throw new BadRequestError(
        `Missing required fields: ${missingFields.join(", ")}`
      );
    }

    // Validate price is a number and positive
    if (typeof price !== "number" || price < 0) {
      logger.warn(
        `ProductService: createProduct - Invalid price value: ${price}`
      );
      throw new BadRequestError("Price must be a positive number");
    }

    // Validate status enum if provided
    if (data.status) {
      const validStatuses = ["PENDING", "HOLD", "APPROVED", "RENTED"];
      if (!validStatuses.includes(data.status)) {
        logger.warn(
          `ProductService: createProduct - Invalid status value: ${data.status}`
        );
        throw new BadRequestError(
          `Invalid status. Must be one of: ${validStatuses.join(", ")}`
        );
      }
    }

    // Validate category_id if provided
    if (data.category_id) {
      logger.info(
        `ProductService: createProduct - Validating category_id: ${data.category_id}`
      );
      const category = await CategoryRepository.findById(data.category_id);
      if (!category) {
        logger.warn(
          `ProductService: createProduct - Category not found: ${data.category_id}`
        );
        throw new BadRequestError("Invalid category_id. Category not found.");
      }
      logger.info(
        `ProductService: createProduct - Category validated: ${category.category_name}`
      );
    }

    // Validate subcategory_id if provided
    if (data.sub_category_id) {
      logger.info(
        `ProductService: createProduct - Validating sub_category_id: ${data.sub_category_id}`
      );
      const subCategory = await SubCategoryRepository.findById(
        data.sub_category_id
      );
      if (!subCategory) {
        logger.warn(
          `ProductService: createProduct - SubCategory not found: ${data.sub_category_id}`
        );
        throw new BadRequestError(
          "Invalid sub_category_id. SubCategory not found."
        );
      }
      // Validate that subcategory belongs to the provided category
      if (
        data.category_id &&
        subCategory.category_id._id.toString() !== data.category_id.toString()
      ) {
        logger.warn(
          `ProductService: createProduct - SubCategory does not belong to category: ${data.category_id}`
        );
        throw new BadRequestError(
          "SubCategory does not belong to the provided category."
        );
      }
      logger.info(
        `ProductService: createProduct - SubCategory validated: ${subCategory.sub_category_name}`
      );
    }

    // Validate rental fields if is_support_for_rental is true
    if (data.is_support_for_rental === true || data.is_support_for_rental === "true") {
      if (!data.rental_price || data.rental_price <= 0) {
        logger.warn(
          `ProductService: createProduct - Rental product missing or invalid rental_price`
        );
        throw new BadRequestError(
          "rental_price is required and must be greater than 0 when is_support_for_rental is true"
        );
      }
      if (!data.security_deposit || data.security_deposit < 0) {
        logger.warn(
          `ProductService: createProduct - Rental product missing or invalid security_deposit`
        );
        throw new BadRequestError(
          "security_deposit is required and must be 0 or greater when is_support_for_rental is true"
        );
      }
      logger.info(
        `ProductService: createProduct - Rental fields validated: rental_price=${data.rental_price}, security_deposit=${data.security_deposit}`
      );
    }

    // Automatically set in_stock based on quantity
    // Calculate available quantity (quantity - rented_quantity)
    const quantity = data.quantity || 0;
    const rentedQuantity = data.rented_quantity || 0;
    const availableQuantity = quantity - rentedQuantity;
    data.in_stock = availableQuantity > 0;

    const product = await ProductRepository.create(data);
    logger.info(
      `ProductService: createProduct - Successfully created product: ${product._id} - ${product.name}`
    );
    return product;
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `ProductService: createProduct - Validation error: ${messages.join(
          ", "
        )}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `ProductService: createProduct - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `ProductService: createProduct - Error creating product: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to create product. Please check your input."
    );
  }
}

async function updateProduct(id, data, userId = null) {
  logger.info(
    `ProductService: updateProduct - Starting update for product id: ${id} by user: ${userId || "unknown"}`
  );
  try {
    // Check if user is trying to update someone else's product (unless admin)
    // If userId is null, it means admin is updating (skip ownership check)
    if (userId) {
      const currentProduct = await ProductRepository.findById(id);
      if (currentProduct && currentProduct.created_by && currentProduct.created_by.toString() !== userId.toString()) {
        // Check if user is admin
        const UserRepository = require("../repository/userRepository");
        const user = await UserRepository.findById(userId);
        if (user && user.role_id) {
          await user.populate("role_id");
        }
        const isAdmin = user?.role_id?.role_name?.toLowerCase() === "admin";
        
        if (!isAdmin) {
          logger.warn(
            `ProductService: updateProduct - User ${userId} attempted to update product ${id} created by ${currentProduct.created_by}`
          );
          throw new BadRequestError("You can only update your own products");
        }
      }
    }
    // Validate price if provided
    if (data.price !== undefined && data.price !== null) {
      if (typeof data.price !== "number" || data.price < 0) {
        logger.warn(
          `ProductService: updateProduct - Invalid price value: ${data.price}`
        );
        throw new BadRequestError("Price must be a positive number");
      }
    }

    // Validate status enum if provided
    if (data.status) {
      const validStatuses = ["PENDING", "HOLD", "APPROVED", "RENTED"];
      if (!validStatuses.includes(data.status)) {
        logger.warn(
          `ProductService: updateProduct - Invalid status value: ${data.status}`
        );
        throw new BadRequestError(
          `Invalid status. Must be one of: ${validStatuses.join(", ")}`
        );
      }
    }

    // Validate category_id if provided
    if (data.category_id) {
      logger.info(
        `ProductService: updateProduct - Validating category_id: ${data.category_id}`
      );
      const category = await CategoryRepository.findById(data.category_id);
      if (!category) {
        logger.warn(
          `ProductService: updateProduct - Category not found: ${data.category_id}`
        );
        throw new BadRequestError("Invalid category_id. Category not found.");
      }
      logger.info(
        `ProductService: updateProduct - Category validated: ${category.category_name}`
      );
    }

    // Validate subcategory_id if provided
    if (data.sub_category_id) {
      logger.info(
        `ProductService: updateProduct - Validating sub_category_id: ${data.sub_category_id}`
      );
      const subCategory = await SubCategoryRepository.findById(
        data.sub_category_id
      );
      if (!subCategory) {
        logger.warn(
          `ProductService: updateProduct - SubCategory not found: ${data.sub_category_id}`
        );
        throw new BadRequestError(
          "Invalid sub_category_id. SubCategory not found."
        );
      }
      // Validate that subcategory belongs to the provided category (if category_id is also being updated)
      if (data.category_id) {
        if (
          subCategory.category_id._id.toString() !== data.category_id.toString()
        ) {
          logger.warn(
            `ProductService: updateProduct - SubCategory does not belong to category: ${data.category_id}`
          );
          throw new BadRequestError(
            "SubCategory does not belong to the provided category."
          );
        }
      } else {
        // If category_id is not being updated, get the product and validate against existing category
        const existingProduct = await ProductRepository.findById(id);
        if (
          existingProduct &&
          existingProduct.category_id &&
          subCategory.category_id._id.toString() !==
            existingProduct.category_id.toString()
        ) {
          logger.warn(
            `ProductService: updateProduct - SubCategory does not belong to existing category`
          );
          throw new BadRequestError(
            "SubCategory does not belong to the product's category."
          );
        }
      }
      logger.info(
        `ProductService: updateProduct - SubCategory validated: ${subCategory.sub_category_name}`
      );
    }

    // Validate rental fields if is_support_for_rental is being set to true
    // Get current product to check if rental support is being enabled
    const currentProduct = await ProductRepository.findById(id);
    const isEnablingRental = 
      (data.is_support_for_rental === true || data.is_support_for_rental === "true") &&
      (!currentProduct || !currentProduct.is_support_for_rental);
    
    const isRentalProduct = 
      data.is_support_for_rental === true || 
      data.is_support_for_rental === "true" ||
      (currentProduct && currentProduct.is_support_for_rental);

    if (isEnablingRental || (isRentalProduct && (data.rental_price !== undefined || data.security_deposit !== undefined))) {
      // If enabling rental or updating rental fields, validate them
      const rentalPrice = data.rental_price !== undefined ? data.rental_price : (currentProduct?.rental_price);
      const securityDeposit = data.security_deposit !== undefined ? data.security_deposit : (currentProduct?.security_deposit);
      
      if (isEnablingRental) {
        // Enabling rental - both fields must be provided
        if (!rentalPrice || rentalPrice <= 0) {
          throw new BadRequestError(
            "rental_price is required and must be greater than 0 when enabling rental support"
          );
        }
        if (securityDeposit === undefined || securityDeposit === null || securityDeposit < 0) {
          throw new BadRequestError(
            "security_deposit is required and must be 0 or greater when enabling rental support"
          );
        }
      } else {
        // Updating existing rental product - validate if provided
        if (data.rental_price !== undefined && (!data.rental_price || data.rental_price <= 0)) {
          throw new BadRequestError("rental_price must be greater than 0");
        }
        if (data.security_deposit !== undefined && data.security_deposit < 0) {
          throw new BadRequestError("security_deposit must be 0 or greater");
        }
      }
      logger.info(
        `ProductService: updateProduct - Rental fields validated: rental_price=${rentalPrice}, security_deposit=${securityDeposit}`
      );
    }

    // Automatically update in_stock based on quantity if quantity or rented_quantity is being updated
    if (data.quantity !== undefined || data.rented_quantity !== undefined) {
      // Get current product to calculate available quantity
      if (currentProduct) {
        const quantity = data.quantity !== undefined ? data.quantity : currentProduct.quantity;
        const rentedQuantity = data.rented_quantity !== undefined ? data.rented_quantity : currentProduct.rented_quantity;
        const availableQuantity = (quantity || 0) - (rentedQuantity || 0);
        data.in_stock = availableQuantity > 0;
        logger.info(
          `ProductService: updateProduct - Auto-updated in_stock to ${data.in_stock} based on available quantity: ${availableQuantity}`
        );
      }
    }

    // Check if price is being updated and if it decreased
    const oldPrice = currentProduct?.price;
    const newPrice = data.price;
    const priceChanged = newPrice !== undefined && 
                         newPrice !== null && 
                         oldPrice !== undefined && 
                         oldPrice !== null && 
                         newPrice !== oldPrice &&
                         newPrice < oldPrice; // Only notify if price decreased

  // Get old product data to check for status and quantity changes
  const oldStatus = currentProduct?.status;
  const oldQuantity = currentProduct?.quantity || 0;
  const oldInStock = currentProduct?.in_stock;
  
  const product = await ProductRepository.update(id, data);
  if (!product) {
      logger.warn(
        `ProductService: updateProduct - Product not found for update: ${id}`
      );
      throw new NotFoundError("Product not found");
    }
    logger.info(
      `ProductService: updateProduct - Successfully updated product: ${id}`
    );
    
    // Send product status change emails (approval/rejection) asynchronously
    if (data.status && oldStatus && oldStatus !== data.status) {
      const EmailService = require("./emailService");
      const UserRepository = require("../repository/userRepository");
      
      // Get seller (product creator)
      const sellerId = product.created_by?._id || product.created_by;
      if (sellerId) {
        const seller = await UserRepository.findById(sellerId);
        if (seller && seller.email) {
          if (data.status === "APPROVED") {
            EmailService.sendProductApproved(product, seller).catch(emailError => {
              logger.error(`ProductService: updateProduct - Error sending product approval email: ${emailError.message}`, emailError);
            });
          } else if (data.status === "HOLD") {
            EmailService.sendProductRejected(product, seller).catch(emailError => {
              logger.error(`ProductService: updateProduct - Error sending product rejection email: ${emailError.message}`, emailError);
            });
          }
        }
      }
    }
    
    // Send out of stock notification if product just went out of stock
    const newQuantity = data.quantity !== undefined ? data.quantity : (product.quantity || 0);
    const newInStock = data.in_stock !== undefined ? data.in_stock : product.in_stock;
    if (oldQuantity > 0 && newQuantity === 0 && oldInStock !== false && newInStock === false) {
      const EmailService = require("./emailService");
      const UserRepository = require("../repository/userRepository");
      
      // Get seller (product creator)
      const sellerId = product.created_by?._id || product.created_by;
      if (sellerId) {
        const seller = await UserRepository.findById(sellerId);
        if (seller && seller.email) {
          EmailService.sendProductOutOfStock(product, seller).catch(emailError => {
            logger.error(`ProductService: updateProduct - Error sending product out of stock email: ${emailError.message}`, emailError);
          });
        }
      }
    }

    // Send price change notification if price decreased
    if (priceChanged) {
      logger.info(
        `ProductService: updateProduct - Price decreased from ₹${oldPrice} to ₹${newPrice}. Sending notifications to users with product in cart.`
      );
      
      // Send notification asynchronously (don't block the response)
      setImmediate(async () => {
        try {
          // Get all users who have this product in their cart
          const users = await CartRepository.findUsersWithProductInCart(id);
          
          if (users.length > 0) {
            // Get updated product with populated fields for email
            const productForEmail = await ProductRepository.findById(id);
            
            // Send price change notification email
            const emailResult = await EmailService.sendPriceChangeNotification(
              users,
              productForEmail,
              oldPrice,
              newPrice
            );
            
            logger.info(
              `ProductService: updateProduct - Price change notification sent. Result: ${JSON.stringify(emailResult)}`
            );
          } else {
            logger.info(
              `ProductService: updateProduct - No users have this product in their cart. Skipping notification.`
            );
          }
        } catch (emailError) {
          // Log error but don't fail the product update
          logger.error(
            `ProductService: updateProduct - Error sending price change notification: ${emailError.message}`,
            emailError
          );
        }
      });
    }

    // Add vote count to updated product
    const voteCount = await VoteRepository.getVoteCountByProduct(id);
    const productWithVote = {
      ...product.toObject ? product.toObject() : product,
      rental_vote_count: voteCount,
    };
    
    return productWithVote;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `ProductService: updateProduct - Validation error: ${messages.join(
          ", "
        )}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `ProductService: updateProduct - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `ProductService: updateProduct - Error updating product ${id}: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to update product. Please check your input."
    );
  }
}

async function deleteProduct(id, userId = null) {
  logger.info(
    `ProductService: deleteProduct - Starting deletion for product id: ${id} by user: ${userId || "unknown"}`
  );
  try {
    // Check if user is trying to delete someone else's product (unless admin)
    // If userId is null, it means admin is deleting (skip ownership check)
    if (userId) {
      const product = await ProductRepository.findById(id);
      if (product && product.created_by && product.created_by.toString() !== userId.toString()) {
        // Check if user is admin
        const UserRepository = require("../repository/userRepository");
        const user = await UserRepository.findById(userId);
        if (user && user.role_id) {
          await user.populate("role_id");
        }
        const isAdmin = user?.role_id?.role_name?.toLowerCase() === "admin";
        
        if (!isAdmin) {
          logger.warn(
            `ProductService: deleteProduct - User ${userId} attempted to delete product ${id} created by ${product.created_by}`
          );
          throw new BadRequestError("You can only delete your own products");
        }
      }
    }

    const result = await ProductRepository.delete(id);
    if (!result) {
      logger.warn(
        `ProductService: deleteProduct - Product not found for deletion: ${id}`
      );
      throw new NotFoundError("Product not found");
    }
    logger.info(
      `ProductService: deleteProduct - Successfully deleted product: ${id}`
    );
    return result;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `ProductService: deleteProduct - Error deleting product ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getAllProducts,
  getProductsBySeller,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};

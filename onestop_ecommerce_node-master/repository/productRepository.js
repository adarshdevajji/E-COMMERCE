const Product = require("../models/Product");
const logger = require("../logger");

async function findAll(filters = {}) {
  logger.info(
    `ProductRepository: findAll - Starting database query to find all products with filters: ${JSON.stringify(filters)}`
  );
  try {
    const query = {};

    // Filter by created_by (seller)
    if (filters.created_by) {
      query.created_by = filters.created_by;
    }

    // Filter by is_active
    if (filters.is_active !== undefined) {
      query.is_active = filters.is_active === "true" || filters.is_active === true;
    }

    // Filter by status
    if (filters.status) {
      query.status = filters.status;
    }

    // Filter by category_id
    if (filters.category_id) {
      query.category_id = filters.category_id;
    }

    // Filter by sub_category_id
    if (filters.sub_category_id) {
      query.sub_category_id = filters.sub_category_id;
    }

    // Filter by in_stock
    if (filters.in_stock !== undefined) {
      query.in_stock = filters.in_stock === "true" || filters.in_stock === true;
    }

    // Filter by is_support_for_rental
    if (filters.is_support_for_rental !== undefined) {
      query.is_support_for_rental = filters.is_support_for_rental === "true" || filters.is_support_for_rental === true;
    }

    // Filter by name (search)
    if (filters.name) {
      query.name = { $regex: filters.name, $options: "i" };
    }

    // Filter by price range
    if (filters.min_price !== undefined || filters.max_price !== undefined) {
      query.price = {};
      if (filters.min_price !== undefined) {
        query.price.$gte = Number(filters.min_price);
      }
      if (filters.max_price !== undefined) {
        query.price.$lte = Number(filters.max_price);
      }
    }

    // Build query with sorting (newest first by default)
    const sortOrder = filters.sort === "oldest" ? 1 : -1;
    const sortField = filters.sort_by || "created_date";

    const products = await Product.find(query)
      .populate("category_id")
      .populate("sub_category_id")
      .populate({
        path: "created_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      })
      .populate({
        path: "updated_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      })
      .sort({ [sortField]: sortOrder });

    logger.info(
      `ProductRepository: findAll - Successfully retrieved ${products.length} products from database`
    );
    return products;
  } catch (error) {
    logger.error(
      `ProductRepository: findAll - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Find products by creator (seller)
 * @param {String} creatorId - Creator user ID
 * @param {Object} filters - Optional filters
 * @returns {Array} Array of products
 */
async function findByCreator(creatorId, filters = {}) {
  logger.info(
    `ProductRepository: findByCreator - Finding products created by: ${creatorId}`
  );
  try {
    const query = { created_by: creatorId };

    // Apply additional filters
    if (filters.is_active !== undefined) {
      query.is_active = filters.is_active === "true" || filters.is_active === true;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.name) {
      query.name = { $regex: filters.name, $options: "i" };
    }

    const sortOrder = filters.sort === "oldest" ? 1 : -1;
    const sortField = filters.sort_by || "created_date";

    const products = await Product.find(query)
      .populate("category_id")
      .populate("sub_category_id")
      .populate({
        path: "created_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      })
      .populate({
        path: "updated_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      })
      .sort({ [sortField]: sortOrder });

    logger.info(
      `ProductRepository: findByCreator - Found ${products.length} products for creator: ${creatorId}`
    );
    return products;
  } catch (error) {
    logger.error(
      `ProductRepository: findByCreator - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findById(id) {
  logger.info(
    `ProductRepository: findById - Starting database query for product id: ${id}`
  );
  try {
    const product = await Product.findById(id)
      .populate("category_id")
      .populate("sub_category_id")
      .populate({
        path: "created_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      })
      .populate({
        path: "updated_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      });
    if (product) {
      logger.info(
        `ProductRepository: findById - Successfully found product with id: ${id}`
      );
    } else {
      logger.info(
        `ProductRepository: findById - Product not found with id: ${id}`
      );
    }
    return product;
  } catch (error) {
    logger.error(
      `ProductRepository: findById - Database error for id ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `ProductRepository: create - Starting database operation to create product: ${
      data.name || "unknown"
    }`
  );
  try {
  const product = new Product(data);
    const savedProduct = await product.save();
    // Populate all related fields after creation
    await savedProduct.populate("category_id");
    await savedProduct.populate("sub_category_id");
    await savedProduct.populate({
      path: "created_by",
      select: "user_id firstname lastname username email role_id",
      populate: {
        path: "role_id",
        select: "role_id role_name role_display_name is_active"
      }
    });
    await savedProduct.populate({
      path: "updated_by",
      select: "user_id firstname lastname username email role_id",
      populate: {
        path: "role_id",
        select: "role_id role_name role_display_name is_active"
      }
    });
    logger.info(
      `ProductRepository: create - Successfully created product in database: ${savedProduct._id} - ${savedProduct.name}`
    );
    return savedProduct;
  } catch (error) {
    logger.error(
      `ProductRepository: create - Database error creating product: ${error.message}`,
      error
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(
    `ProductRepository: update - Starting database operation to update product id: ${id}`
  );
  try {
    const product = await Product.findByIdAndUpdate(id, data, { new: true })
      .populate("category_id")
      .populate("sub_category_id")
      .populate({
        path: "created_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      })
      .populate({
        path: "updated_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      });
    if (product) {
      logger.info(
        `ProductRepository: update - Successfully updated product in database: ${id}`
      );
    } else {
      logger.warn(
        `ProductRepository: update - Product not found for update: ${id}`
      );
    }
    return product;
  } catch (error) {
    logger.error(
      `ProductRepository: update - Database error updating product ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteProduct(id) {
  logger.info(
    `ProductRepository: deleteProduct - Starting database operation to delete product id: ${id}`
  );
  try {
    const result = await Product.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `ProductRepository: deleteProduct - Successfully deleted product from database: ${id}`
      );
    } else {
      logger.warn(
        `ProductRepository: deleteProduct - Product not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `ProductRepository: deleteProduct - Database error deleting product ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function searchProducts(filters) {
  logger.info(
    `ProductRepository: searchProducts - Starting search with filters: ${JSON.stringify(
      filters
    )}`
  );
  try {
    const query = {};

    // Only return active and approved products for public search (default filters)
    query.is_active = true;
    query.status = "APPROVED";

    // Search by name (case-insensitive partial match)
    if (filters.name) {
      query.name = { $regex: filters.name, $options: "i" };
    }

    // Filter by category_id or category_ids (support both singular and plural)
    if (filters.category_ids) {
      // Handle array of category IDs
      const categoryIds = Array.isArray(filters.category_ids)
        ? filters.category_ids
        : [filters.category_ids];
      query.category_id = { $in: categoryIds };
    } else if (filters.category_id) {
      // Support singular form for backward compatibility
      query.category_id = filters.category_id;
    }

    // Filter by sub_category_id or sub_category_ids (support both singular and plural)
    if (filters.sub_category_ids) {
      // Handle array of subcategory IDs
      const subCategoryIds = Array.isArray(filters.sub_category_ids)
        ? filters.sub_category_ids
        : [filters.sub_category_ids];
      query.sub_category_id = { $in: subCategoryIds };
    } else if (filters.sub_category_id) {
      // Support singular form for backward compatibility
      query.sub_category_id = filters.sub_category_id;
    }

    // Filter by colors (check if product colors string contains any of the search colors)
    if (filters.colors) {
      const searchColors = Array.isArray(filters.colors)
        ? filters.colors
        : filters.colors.split(",").map((c) => c.trim());
      // Build regex pattern to match any of the search colors in the colors string
      const colorPattern = searchColors
        .map((color) => color.replace("#", "\\#"))
        .join("|");
      query.colors = { $regex: colorPattern, $options: "i" };
    }

    // Filter by sizes (check if product has the specified size)
    if (filters.sizes) {
      const searchSizes = Array.isArray(filters.sizes)
        ? filters.sizes
        : filters.sizes.split(",").map((s) => s.trim());
      // If $or already exists (from other filters), merge it
      if (query.$or) {
        query.$or = query.$or.concat(
          searchSizes.map((size) => ({
            [`sizes.${size}`]: { $exists: true, $ne: null },
          }))
        );
      } else {
        query.$or = searchSizes.map((size) => ({
          [`sizes.${size}`]: { $exists: true, $ne: null },
        }));
      }
    }

    // Filter by price range
    if (filters.min_price !== undefined || filters.max_price !== undefined) {
      query.price = {};
      if (filters.min_price !== undefined) {
        query.price.$gte = Number(filters.min_price);
      }
      if (filters.max_price !== undefined) {
        query.price.$lte = Number(filters.max_price);
      }
    }

    // Filter by in_stock
    if (filters.in_stock !== undefined) {
      query.in_stock = filters.in_stock === "true" || filters.in_stock === true;
    }

    // Filter by is_support_for_rental
    if (filters.is_support_for_rental !== undefined) {
      query.is_support_for_rental =
        filters.is_support_for_rental === "true" ||
        filters.is_support_for_rental === true;
    }

    // Filter by is_allow_return
    if (filters.is_allow_return !== undefined) {
      query.is_allow_return =
        filters.is_allow_return === "true" || filters.is_allow_return === true;
    }

    logger.info(
      `ProductRepository: searchProducts - Query: ${JSON.stringify(query)}`
    );
    
    // Determine if any filters were provided (excluding default is_active and status)
    const hasFilters = !!(
      filters.name ||
      filters.category_id ||
      filters.category_ids ||
      filters.sub_category_id ||
      filters.sub_category_ids ||
      filters.colors ||
      filters.sizes ||
      filters.min_price !== undefined ||
      filters.max_price !== undefined ||
      filters.in_stock !== undefined ||
      filters.is_support_for_rental !== undefined ||
      filters.is_allow_return !== undefined
    );
    
    // Sort by newest first (created_date descending) - always show latest products
    // If filters are provided, still sort by newest first
    const sortBy = { created_date: -1 };
    
    const products = await Product.find(query)
      .populate("category_id")
      .populate("sub_category_id")
      .populate({
        path: "created_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      })
      .populate({
        path: "updated_by",
        select: "user_id firstname lastname username email role_id",
        populate: {
          path: "role_id",
          select: "role_id role_name role_display_name is_active"
        }
      })
      .sort(sortBy);
    
    logger.info(
      `ProductRepository: searchProducts - Successfully retrieved ${products.length} products (sorted by newest first)`
    );
    return products;
  } catch (error) {
    logger.error(
      `ProductRepository: searchProducts - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Recalculate in_stock for a product based on available quantity
 * @param {String} id - Product ID
 * @returns {Object} - Updated product
 */
async function recalculateInStock(id) {
  logger.info(
    `ProductRepository: recalculateInStock - Recalculating in_stock for product: ${id}`
  );
  try {
    const product = await Product.findById(id);
    if (!product) {
      logger.warn(
        `ProductRepository: recalculateInStock - Product not found: ${id}`
      );
      return null;
    }
    
    const availableQuantity = (product.quantity || 0) - (product.rented_quantity || 0);
    const inStock = availableQuantity > 0;
    
    // Only update if in_stock is incorrect
    if (product.in_stock !== inStock) {
      const updatedProduct = await Product.findByIdAndUpdate(
        id,
        { $set: { in_stock: inStock, updated_date: new Date() } },
        { new: true }
      )
        .populate("category_id")
        .populate("sub_category_id")
        .populate({
          path: "created_by",
          select: "user_id firstname lastname username email role_id",
          populate: {
            path: "role_id",
            select: "role_id role_name role_display_name is_active"
          }
        })
        .populate({
          path: "updated_by",
          select: "user_id firstname lastname username email role_id",
          populate: {
            path: "role_id",
            select: "role_id role_name role_display_name is_active"
          }
        });
      
      logger.info(
        `ProductRepository: recalculateInStock - Updated in_stock from ${product.in_stock} to ${inStock} for product: ${id}`
      );
      return updatedProduct;
    }
    
    return product;
  } catch (error) {
    logger.error(
      `ProductRepository: recalculateInStock - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Recalculate in_stock for all products (useful for fixing existing data)
 * @returns {Object} - Result with count of updated products
 */
async function recalculateAllInStock() {
  logger.info(
    "ProductRepository: recalculateAllInStock - Recalculating in_stock for all products"
  );
  try {
    const products = await Product.find();
    let updatedCount = 0;
    
    for (const product of products) {
      const availableQuantity = (product.quantity || 0) - (product.rented_quantity || 0);
      const inStock = availableQuantity > 0;
      
      if (product.in_stock !== inStock) {
        await Product.findByIdAndUpdate(product._id, {
          $set: { in_stock: inStock, updated_date: new Date() }
        });
        updatedCount++;
      }
    }
    
    logger.info(
      `ProductRepository: recalculateAllInStock - Updated in_stock for ${updatedCount} products`
    );
    
    return {
      total: products.length,
      updated: updatedCount
    };
  } catch (error) {
    logger.error(
      `ProductRepository: recalculateAllInStock - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findAll,
  findById,
  findByCreator,
  create,
  update,
  delete: deleteProduct,
  searchProducts,
  recalculateInStock,
  recalculateAllInStock,
};

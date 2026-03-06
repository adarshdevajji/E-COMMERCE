const CategoryRepository = require("../repository/categoryRepository");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

async function getAllCategories() {
  logger.info(
    "CategoryService: getAllCategories - Starting to fetch all categories"
  );
  try {
    const categories = await CategoryRepository.findAll();
    logger.info(
      `CategoryService: getAllCategories - Successfully fetched ${categories.length} categories`
    );
    return categories;
  } catch (error) {
    logger.error(
      `CategoryService: getAllCategories - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getCategoryById(id) {
  logger.info(
    `CategoryService: getCategoryById - Fetching category with id: ${id}`
  );
  try {
    const category = await CategoryRepository.findById(id);
    if (!category) {
      logger.warn(
        `CategoryService: getCategoryById - Category not found with id: ${id}`
      );
      throw new NotFoundError("Category not found");
    }
    logger.info(
      `CategoryService: getCategoryById - Successfully fetched category: ${id}`
    );
    return category;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `CategoryService: getCategoryById - Error fetching category ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function createCategory(data) {
  logger.info(
    `CategoryService: createCategory - Creating new category: ${
      data.category_name || "unknown"
    }`
  );
  try {
    // Validate required fields
    const { category_id, category_name, category_code } = data;
    const missingFields = [];
    if (!category_id) missingFields.push("category_id");
    if (!category_name) missingFields.push("category_name");
    if (!category_code) missingFields.push("category_code");

    if (missingFields.length > 0) {
      logger.warn(
        `CategoryService: createCategory - Missing required fields: ${missingFields.join(
          ", "
        )}`
      );
      throw new BadRequestError(
        `Missing required fields: ${missingFields.join(", ")}`
      );
    }

    const category = await CategoryRepository.create(data);
    logger.info(
      `CategoryService: createCategory - Successfully created category: ${category._id} - ${category.category_name}`
    );
    return category;
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `CategoryService: createCategory - Validation error: ${messages.join(
          ", "
        )}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `CategoryService: createCategory - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `CategoryService: createCategory - Error creating category: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to create category. Please check your input."
    );
  }
}

async function updateCategory(id, data) {
  logger.info(
    `CategoryService: updateCategory - Starting update for category id: ${id}`
  );
  try {
    const category = await CategoryRepository.update(id, data);
    if (!category) {
      logger.warn(
        `CategoryService: updateCategory - Category not found for update: ${id}`
      );
      throw new NotFoundError("Category not found");
    }
    logger.info(
      `CategoryService: updateCategory - Successfully updated category: ${id}`
    );
    return category;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `CategoryService: updateCategory - Validation error: ${messages.join(
          ", "
        )}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `CategoryService: updateCategory - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `CategoryService: updateCategory - Error updating category ${id}: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to update category. Please check your input."
    );
  }
}

async function deleteCategory(id) {
  logger.info(
    `CategoryService: deleteCategory - Starting deletion for category id: ${id}`
  );
  try {
    const result = await CategoryRepository.delete(id);
    if (!result) {
      logger.warn(
        `CategoryService: deleteCategory - Category not found for deletion: ${id}`
      );
      throw new NotFoundError("Category not found");
    }
    logger.info(
      `CategoryService: deleteCategory - Successfully deleted category: ${id}`
    );
    return result;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `CategoryService: deleteCategory - Error deleting category ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};

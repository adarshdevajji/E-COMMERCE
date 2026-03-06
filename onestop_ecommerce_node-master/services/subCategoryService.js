const SubCategoryRepository = require("../repository/subCategoryRepository");
const CategoryRepository = require("../repository/categoryRepository");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

async function getAllSubCategories() {
  logger.info(
    "SubCategoryService: getAllSubCategories - Starting to fetch all subcategories"
  );
  try {
    const subCategories = await SubCategoryRepository.findAll();
    logger.info(
      `SubCategoryService: getAllSubCategories - Successfully fetched ${subCategories.length} subcategories`
    );
    return subCategories;
  } catch (error) {
    logger.error(
      `SubCategoryService: getAllSubCategories - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getSubCategoryById(id) {
  logger.info(
    `SubCategoryService: getSubCategoryById - Fetching subcategory with id: ${id}`
  );
  try {
    const subCategory = await SubCategoryRepository.findById(id);
    if (!subCategory) {
      logger.warn(
        `SubCategoryService: getSubCategoryById - SubCategory not found with id: ${id}`
      );
      throw new NotFoundError("SubCategory not found");
    }
    logger.info(
      `SubCategoryService: getSubCategoryById - Successfully fetched subcategory: ${id}`
    );
    return subCategory;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `SubCategoryService: getSubCategoryById - Error fetching subcategory ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getSubCategoriesByCategoryId(categoryId) {
  logger.info(
    `SubCategoryService: getSubCategoriesByCategoryId - Fetching subcategories for category: ${categoryId}`
  );
  try {
    // Validate that category exists
    const category = await CategoryRepository.findById(categoryId);
    if (!category) {
      logger.warn(
        `SubCategoryService: getSubCategoriesByCategoryId - Category not found: ${categoryId}`
      );
      throw new NotFoundError("Category not found");
    }

    const subCategories = await SubCategoryRepository.findByCategoryId(
      categoryId
    );
    logger.info(
      `SubCategoryService: getSubCategoriesByCategoryId - Successfully fetched ${subCategories.length} subcategories for category: ${categoryId}`
    );
    return subCategories;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `SubCategoryService: getSubCategoriesByCategoryId - Error fetching subcategories for category ${categoryId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function createSubCategory(data) {
  logger.info(
    `SubCategoryService: createSubCategory - Creating new subcategory: ${
      data.sub_category_name || "unknown"
    }`
  );
  try {
    // Validate required fields
    const {
      sub_category_id,
      sub_category_name,
      sub_category_code,
      category_id,
    } = data;
    const missingFields = [];
    if (!sub_category_id) missingFields.push("sub_category_id");
    if (!sub_category_name) missingFields.push("sub_category_name");
    if (!sub_category_code) missingFields.push("sub_category_code");
    if (!category_id) missingFields.push("category_id");

    if (missingFields.length > 0) {
      logger.warn(
        `SubCategoryService: createSubCategory - Missing required fields: ${missingFields.join(
          ", "
        )}`
      );
      throw new BadRequestError(
        `Missing required fields: ${missingFields.join(", ")}`
      );
    }

    // Validate category exists
    const category = await CategoryRepository.findById(category_id);
    if (!category) {
      logger.warn(
        `SubCategoryService: createSubCategory - Category not found: ${category_id}`
      );
      throw new BadRequestError("Invalid category_id. Category not found.");
    }

    const subCategory = await SubCategoryRepository.create(data);
    logger.info(
      `SubCategoryService: createSubCategory - Successfully created subcategory: ${subCategory._id} - ${subCategory.sub_category_name}`
    );
    return subCategory;
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `SubCategoryService: createSubCategory - Validation error: ${messages.join(
          ", "
        )}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `SubCategoryService: createSubCategory - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `SubCategoryService: createSubCategory - Error creating subcategory: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to create subcategory. Please check your input."
    );
  }
}

async function updateSubCategory(id, data) {
  logger.info(
    `SubCategoryService: updateSubCategory - Starting update for subcategory id: ${id}`
  );
  try {
    // Validate category_id if provided
    if (data.category_id) {
      logger.info(
        `SubCategoryService: updateSubCategory - Validating category_id: ${data.category_id}`
      );
      const category = await CategoryRepository.findById(data.category_id);
      if (!category) {
        logger.warn(
          `SubCategoryService: updateSubCategory - Category not found: ${data.category_id}`
        );
        throw new BadRequestError("Invalid category_id. Category not found.");
      }
      logger.info(
        `SubCategoryService: updateSubCategory - Category validated: ${category.category_name}`
      );
    }

    const subCategory = await SubCategoryRepository.update(id, data);
    if (!subCategory) {
      logger.warn(
        `SubCategoryService: updateSubCategory - SubCategory not found for update: ${id}`
      );
      throw new NotFoundError("SubCategory not found");
    }
    logger.info(
      `SubCategoryService: updateSubCategory - Successfully updated subcategory: ${id}`
    );
    return subCategory;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `SubCategoryService: updateSubCategory - Validation error: ${messages.join(
          ", "
        )}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `SubCategoryService: updateSubCategory - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `SubCategoryService: updateSubCategory - Error updating subcategory ${id}: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to update subcategory. Please check your input."
    );
  }
}

async function deleteSubCategory(id) {
  logger.info(
    `SubCategoryService: deleteSubCategory - Starting deletion for subcategory id: ${id}`
  );
  try {
    const result = await SubCategoryRepository.delete(id);
    if (!result) {
      logger.warn(
        `SubCategoryService: deleteSubCategory - SubCategory not found for deletion: ${id}`
      );
      throw new NotFoundError("SubCategory not found");
    }
    logger.info(
      `SubCategoryService: deleteSubCategory - Successfully deleted subcategory: ${id}`
    );
    return result;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `SubCategoryService: deleteSubCategory - Error deleting subcategory ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getAllSubCategories,
  getSubCategoryById,
  getSubCategoriesByCategoryId,
  createSubCategory,
  updateSubCategory,
  deleteSubCategory,
};

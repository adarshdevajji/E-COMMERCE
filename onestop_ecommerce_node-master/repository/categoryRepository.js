const Category = require("../models/Categories");
const logger = require("../logger");

async function findAll() {
  logger.info(
    "CategoryRepository: findAll - Starting database query to find all categories"
  );
  try {
    const categories = await Category.find();
    // Populate subcategories for each category
    const SubCategory = require("../models/SubCategory");
    const categoriesWithSubCategories = [];
    for (const category of categories) {
      const subCategories = await SubCategory.find({
        category_id: category._id,
        is_active: true,
      });
      const categoryObj = category.toObject();
      categoryObj.sub_categories = subCategories;
      categoriesWithSubCategories.push(categoryObj);
    }
    logger.info(
      `CategoryRepository: findAll - Successfully retrieved ${categoriesWithSubCategories.length} categories with subcategories from database`
    );
    return categoriesWithSubCategories;
  } catch (error) {
    logger.error(
      `CategoryRepository: findAll - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findById(id) {
  logger.info(
    `CategoryRepository: findById - Starting database query for category id: ${id}`
  );
  try {
    const category = await Category.findById(id);
    if (category) {
      // Populate subcategories for this category
      const SubCategory = require("../models/SubCategory");
      const subCategories = await SubCategory.find({
        category_id: category._id,
        is_active: true,
      });
      const categoryObj = category.toObject();
      categoryObj.sub_categories = subCategories;
      logger.info(
        `CategoryRepository: findById - Successfully found category with id: ${id} and ${subCategories.length} subcategories`
      );
      return categoryObj;
    } else {
      logger.info(
        `CategoryRepository: findById - Category not found with id: ${id}`
      );
    }
    return category;
  } catch (error) {
    logger.error(
      `CategoryRepository: findById - Database error for id ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `CategoryRepository: create - Starting database operation to create category: ${
      data.category_name || "unknown"
    }`
  );
  try {
    const category = new Category(data);
    const savedCategory = await category.save();
    logger.info(
      `CategoryRepository: create - Successfully created category in database: ${savedCategory._id} - ${savedCategory.category_name}`
    );
    return savedCategory;
  } catch (error) {
    logger.error(
      `CategoryRepository: create - Database error creating category: ${error.message}`,
      error
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(
    `CategoryRepository: update - Starting database operation to update category id: ${id}`
  );
  try {
    const category = await Category.findByIdAndUpdate(id, data, { new: true });
    if (category) {
      logger.info(
        `CategoryRepository: update - Successfully updated category in database: ${id}`
      );
    } else {
      logger.warn(
        `CategoryRepository: update - Category not found for update: ${id}`
      );
    }
    return category;
  } catch (error) {
    logger.error(
      `CategoryRepository: update - Database error updating category ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteCategory(id) {
  logger.info(
    `CategoryRepository: deleteCategory - Starting database operation to delete category id: ${id}`
  );
  try {
    const result = await Category.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `CategoryRepository: deleteCategory - Successfully deleted category from database: ${id}`
      );
    } else {
      logger.warn(
        `CategoryRepository: deleteCategory - Category not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `CategoryRepository: deleteCategory - Database error deleting category ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  delete: deleteCategory,
};

const SubCategory = require("../models/SubCategory");
const logger = require("../logger");

async function findAll() {
  logger.info(
    "SubCategoryRepository: findAll - Starting database query to find all subcategories"
  );
  try {
    const subCategories = await SubCategory.find().populate("category_id");
    logger.info(
      `SubCategoryRepository: findAll - Successfully retrieved ${subCategories.length} subcategories from database`
    );
    return subCategories;
  } catch (error) {
    logger.error(
      `SubCategoryRepository: findAll - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findById(id) {
  logger.info(
    `SubCategoryRepository: findById - Starting database query for subcategory id: ${id}`
  );
  try {
    const subCategory = await SubCategory.findById(id).populate("category_id");
    if (subCategory) {
      logger.info(
        `SubCategoryRepository: findById - Successfully found subcategory with id: ${id}`
      );
    } else {
      logger.info(
        `SubCategoryRepository: findById - SubCategory not found with id: ${id}`
      );
    }
    return subCategory;
  } catch (error) {
    logger.error(
      `SubCategoryRepository: findById - Database error for id ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByCategoryId(categoryId) {
  logger.info(
    `SubCategoryRepository: findByCategoryId - Starting database query for category id: ${categoryId}`
  );
  try {
    const subCategories = await SubCategory.find({
      category_id: categoryId,
      is_active: true,
    }).populate("category_id");
    logger.info(
      `SubCategoryRepository: findByCategoryId - Successfully retrieved ${subCategories.length} subcategories for category: ${categoryId}`
    );
    return subCategories;
  } catch (error) {
    logger.error(
      `SubCategoryRepository: findByCategoryId - Database error for category id ${categoryId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `SubCategoryRepository: create - Starting database operation to create subcategory: ${
      data.sub_category_name || "unknown"
    }`
  );
  try {
    const subCategory = new SubCategory(data);
    const savedSubCategory = await subCategory.save();
    await savedSubCategory.populate("category_id");
    logger.info(
      `SubCategoryRepository: create - Successfully created subcategory in database: ${savedSubCategory._id} - ${savedSubCategory.sub_category_name}`
    );
    return savedSubCategory;
  } catch (error) {
    logger.error(
      `SubCategoryRepository: create - Database error creating subcategory: ${error.message}`,
      error
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(
    `SubCategoryRepository: update - Starting database operation to update subcategory id: ${id}`
  );
  try {
    const subCategory = await SubCategory.findByIdAndUpdate(id, data, {
      new: true,
    }).populate("category_id");
    if (subCategory) {
      logger.info(
        `SubCategoryRepository: update - Successfully updated subcategory in database: ${id}`
      );
    } else {
      logger.warn(
        `SubCategoryRepository: update - SubCategory not found for update: ${id}`
      );
    }
    return subCategory;
  } catch (error) {
    logger.error(
      `SubCategoryRepository: update - Database error updating subcategory ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteSubCategory(id) {
  logger.info(
    `SubCategoryRepository: deleteSubCategory - Starting database operation to delete subcategory id: ${id}`
  );
  try {
    const result = await SubCategory.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `SubCategoryRepository: deleteSubCategory - Successfully deleted subcategory from database: ${id}`
      );
    } else {
      logger.warn(
        `SubCategoryRepository: deleteSubCategory - SubCategory not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `SubCategoryRepository: deleteSubCategory - Database error deleting subcategory ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findAll,
  findById,
  findByCategoryId,
  create,
  update,
  delete: deleteSubCategory,
};

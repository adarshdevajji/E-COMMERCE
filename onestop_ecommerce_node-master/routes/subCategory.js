const express = require("express");
const router = express.Router();
const subCategoryService = require("../services/subCategoryService");
const auth = require("../middlewares/auth");
const adminAuth = require("../middlewares/adminAuth");
const logger = require("../logger");

// Get all subcategories - public endpoint
router.get("/", async (req, res, next) => {
  logger.info("SubCategoryRoute: GET / - Request received (public endpoint)");
  try {
    const subCategories = await subCategoryService.getAllSubCategories();
    logger.info(
      `SubCategoryRoute: GET / - Successfully returned ${subCategories.length} subcategories`
    );
    res.json(subCategories);
  } catch (err) {
    logger.error(`SubCategoryRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Get subcategories by category_id - public endpoint
router.get("/category/:categoryId", async (req, res, next) => {
  logger.info(
    `SubCategoryRoute: GET /category/:categoryId - Request received for category id: ${req.params.categoryId} (public endpoint)`
  );
  try {
    const subCategories = await subCategoryService.getSubCategoriesByCategoryId(
      req.params.categoryId
    );
    logger.info(
      `SubCategoryRoute: GET /category/:categoryId - Successfully returned ${subCategories.length} subcategories for category: ${req.params.categoryId}`
    );
    res.json(subCategories);
  } catch (err) {
    logger.error(
      `SubCategoryRoute: GET /category/:categoryId - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

// Get single subcategory by ID - public endpoint
router.get("/:id", async (req, res, next) => {
  logger.info(
    `SubCategoryRoute: GET /:id - Request received for subcategory id: ${req.params.id} (public endpoint)`
  );
  try {
    const subCategory = await subCategoryService.getSubCategoryById(
      req.params.id
    );
    logger.info(
      `SubCategoryRoute: GET /:id - Successfully returned subcategory: ${req.params.id}`
    );
    res.json(subCategory);
  } catch (err) {
    logger.error(`SubCategoryRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Create subcategory - requires admin authentication
router.post("/", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `SubCategoryRoute: POST / - Request received to create subcategory by user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const subCategory = await subCategoryService.createSubCategory(req.body);
    logger.info(
      `SubCategoryRoute: POST / - Successfully created subcategory: ${subCategory._id}`
    );
    res.status(201).json({
      message: "Subcategory created successfully",
      success: true,
      subCategory: subCategory
    });
  } catch (err) {
    logger.error(`SubCategoryRoute: POST / - Error: ${err.message}`, err);
    next(err);
  }
});

// Update subcategory - requires admin authentication
router.put("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `SubCategoryRoute: PUT /:id - Request received for subcategory id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const subCategory = await subCategoryService.updateSubCategory(
      req.params.id,
      req.body
    );
    logger.info(
      `SubCategoryRoute: PUT /:id - Successfully updated subcategory: ${req.params.id}`
    );
    res.json({
      message: "Subcategory updated successfully",
      success: true,
      subCategory: subCategory
    });
  } catch (err) {
    logger.error(`SubCategoryRoute: PUT /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Delete subcategory - requires admin authentication
router.delete("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `SubCategoryRoute: DELETE /:id - Request received for subcategory id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    await subCategoryService.deleteSubCategory(req.params.id);
    logger.info(
      `SubCategoryRoute: DELETE /:id - Successfully deleted subcategory: ${req.params.id}`
    );
    res.status(200).json({
      message: "Subcategory deleted successfully",
      success: true
    });
  } catch (err) {
    logger.error(`SubCategoryRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;

const express = require("express");
const router = express.Router();
const categoryService = require("../services/categoryService");
const auth = require("../middlewares/auth");
const adminAuth = require("../middlewares/adminAuth");
const logger = require("../logger");

router.get("/", async (req, res, next) => {
  logger.info("CategoryRoute: GET / - Request received (public endpoint)");
  try {
    const categories = await categoryService.getAllCategories();
    logger.info(
      `CategoryRoute: GET / - Successfully returned ${categories.length} categories`
    );
    res.json(categories);
  } catch (err) {
    logger.error(`CategoryRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  logger.info(
    `CategoryRoute: GET /:id - Request received for category id: ${req.params.id} (public endpoint)`
  );
  try {
    const category = await categoryService.getCategoryById(req.params.id);
    logger.info(
      `CategoryRoute: GET /:id - Successfully returned category: ${req.params.id}`
    );
    res.json(category);
  } catch (err) {
    logger.error(`CategoryRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

router.post("/", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `CategoryRoute: POST / - Request received to create category by user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const category = await categoryService.createCategory(req.body);
    logger.info(
      `CategoryRoute: POST / - Successfully created category: ${category._id}`
    );
    res.status(201).json({
      message: "Category created successfully",
      success: true,
      category: category
    });
  } catch (err) {
    logger.error(`CategoryRoute: POST / - Error: ${err.message}`, err);
    next(err);
  }
});

router.put("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `CategoryRoute: PUT /:id - Request received for category id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const category = await categoryService.updateCategory(
      req.params.id,
      req.body
    );
    logger.info(
      `CategoryRoute: PUT /:id - Successfully updated category: ${req.params.id}`
    );
    res.json({
      message: "Category updated successfully",
      success: true,
      category: category
    });
  } catch (err) {
    logger.error(`CategoryRoute: PUT /:id - Error: ${err.message}`, err);
    next(err);
  }
});

router.delete("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `CategoryRoute: DELETE /:id - Request received for category id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    await categoryService.deleteCategory(req.params.id);
    logger.info(
      `CategoryRoute: DELETE /:id - Successfully deleted category: ${req.params.id}`
    );
    res.status(200).json({
      message: "Category deleted successfully",
      success: true
    });
  } catch (err) {
    logger.error(`CategoryRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;

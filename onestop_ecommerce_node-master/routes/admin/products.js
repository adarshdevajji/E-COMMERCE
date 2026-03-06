const express = require("express");
const router = express.Router();
const productService = require("../../services/productService");
const auth = require("../../middlewares/auth");
const adminAuth = require("../../middlewares/adminAuth");
const logger = require("../../logger");

// Get all products (admin only) - with filters
router.get("/", auth, adminAuth, async (req, res, next) => {
  logger.info("AdminProductRoute: GET / - Request received from admin");
  try {
    // Extract filters from query parameters
    const filters = {
      name: req.query.name,
      created_by: req.query.created_by, // Filter by seller
      category_id: req.query.category_id,
      sub_category_id: req.query.sub_category_id,
      is_active: req.query.is_active,
      status: req.query.status,
      in_stock: req.query.in_stock,
      is_support_for_rental: req.query.is_support_for_rental,
      min_price: req.query.min_price,
      max_price: req.query.max_price,
      sort: req.query.sort,
      sort_by: req.query.sort_by,
    };

    // Remove undefined filters
    Object.keys(filters).forEach(key => filters[key] === undefined && delete filters[key]);

    const products = await productService.getAllProducts(filters);
    logger.info(
      `AdminProductRoute: GET / - Successfully returned ${products.length} products`
    );
    res.json(products);
  } catch (err) {
    logger.error(`AdminProductRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Get product by ID (admin only)
router.get("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `AdminProductRoute: GET /:id - Request received for product id: ${req.params.id}`
  );
  try {
    const product = await productService.getProductById(req.params.id);
    logger.info(
      `AdminProductRoute: GET /:id - Successfully returned product: ${req.params.id}`
    );
    res.json(product);
  } catch (err) {
    logger.error(`AdminProductRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Update any product (admin only)
router.put("/:id", auth, adminAuth, async (req, res, next) => {
  const adminId = req.user._id || req.user.id;
  logger.info(
    `AdminProductRoute: PUT /:id - Request received for product id: ${req.params.id} by admin: ${adminId}`
  );
  try {
    // Admin can update any product, so pass null as userId to bypass creator check
    const product = await productService.updateProduct(req.params.id, req.body, null);
    logger.info(
      `AdminProductRoute: PUT /:id - Successfully updated product: ${req.params.id}`
    );
    res.json({
      message: "Product updated successfully",
      success: true,
      product: product
    });
  } catch (err) {
    logger.error(`AdminProductRoute: PUT /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Delete any product (admin only)
router.delete("/:id", auth, adminAuth, async (req, res, next) => {
  const adminId = req.user._id || req.user.id;
  logger.info(
    `AdminProductRoute: DELETE /:id - Request received for product id: ${req.params.id} by admin: ${adminId}`
  );
  try {
    // Admin can delete any product, so pass null as userId to bypass creator check
    await productService.deleteProduct(req.params.id, null);
    logger.info(
      `AdminProductRoute: DELETE /:id - Successfully deleted product: ${req.params.id}`
    );
    res.status(200).json({
      message: "Product deleted successfully",
      success: true
    });
  } catch (err) {
    logger.error(`AdminProductRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;


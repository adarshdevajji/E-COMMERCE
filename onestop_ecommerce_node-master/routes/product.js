const express = require("express");
const router = express.Router();
const productService = require("../services/productService");
const auth = require("../middlewares/auth");
const logger = require("../logger");

router.get("/", async (req, res, next) => {
  logger.info("ProductRoute: GET / - Request received");
  try {
    // Extract filters from query parameters
    const filters = {
      name: req.query.name,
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

    // If user is authenticated, show only their products
    // If not authenticated, show all public products
    let products;
    if (req.user && req.user._id) {
      // Seller: show only their products
      filters.created_by = req.user._id;
      products = await productService.getProductsBySeller(req.user._id, filters);
    } else {
      // Public: show all active and approved products
      filters.is_active = filters.is_active !== undefined ? filters.is_active : true;
      filters.status = filters.status || "APPROVED";
      products = await productService.getAllProducts(filters);
    }

    logger.info(
      `ProductRoute: GET / - Successfully returned ${products.length} products`
    );
    res.json(products);
  } catch (err) {
    logger.error(`ProductRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  logger.info(
    `ProductRoute: GET /:id - Request received for product id: ${req.params.id} (public endpoint)`
  );
  try {
    const product = await productService.getProductById(req.params.id);
    logger.info(
      `ProductRoute: GET /:id - Successfully returned product: ${req.params.id}`
    );
    res.json(product);
  } catch (err) {
    logger.error(`ProductRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

router.post("/", auth, async (req, res, next) => {
  logger.info(
    `ProductRoute: POST / - Request received to create product by user: ${req.user.id}`
  );
  try {
    const product = await productService.createProduct(req.body);
    logger.info(
      `ProductRoute: POST / - Successfully created product: ${product._id}`
    );
    res.status(201).json({
      message: "Product created successfully",
      success: true,
      product: product
    });
  } catch (err) {
    logger.error(`ProductRoute: POST / - Error: ${err.message}`, err);
    next(err);
  }
});

router.put("/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `ProductRoute: PUT /:id - Request received for product id: ${req.params.id} by user: ${userId}`
  );
  try {
    const product = await productService.updateProduct(req.params.id, req.body, userId);
    logger.info(
      `ProductRoute: PUT /:id - Successfully updated product: ${req.params.id}`
    );
    res.json({
      message: "Product updated successfully",
      success: true,
      product: product
    });
  } catch (err) {
    logger.error(`ProductRoute: PUT /:id - Error: ${err.message}`, err);
    next(err);
  }
});

router.delete("/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `ProductRoute: DELETE /:id - Request received for product id: ${req.params.id} by user: ${userId}`
  );
  try {
    await productService.deleteProduct(req.params.id, userId);
    logger.info(
      `ProductRoute: DELETE /:id - Successfully deleted product: ${req.params.id}`
    );
    res.status(200).json({
      message: "Product deleted successfully",
      success: true
    });
  } catch (err) {
    logger.error(`ProductRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;

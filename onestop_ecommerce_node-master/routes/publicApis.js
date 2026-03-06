const express = require("express");
const router = express.Router();
const publicApiService = require("../services/publicApiService");
const logger = require("../logger");

// Search Products - Public endpoint (no authentication required)
router.get("/search-products", async (req, res, next) => {
  logger.info(
    `PublicApiRoute: GET /search-products - Request received (public endpoint) with query: ${JSON.stringify(
      req.query
    )}`
  );
  try {
    const products = await publicApiService.searchProducts(req.query);
    logger.info(
      `PublicApiRoute: GET /search-products - Successfully returned ${products.length} products`
    );
    res.json(products);
  } catch (err) {
    logger.error(
      `PublicApiRoute: GET /search-products - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

module.exports = router;

const express = require("express");
const router = express.Router();
const voteService = require("../services/voteService");
const auth = require("../middlewares/auth");
const logger = require("../logger");

/**
 * GET /api/seller/rental-requests
 * Get products with rental requests (seller only)
 * Query params: filters, sortBy, limit, skip
 */
router.get("/rental-requests", auth, async (req, res, next) => {
  const sellerId = req.user._id || req.user.id;

  logger.info(
    `SellerRoute: GET /rental-requests - Getting rental requests for seller: ${sellerId}`
  );

  try {
    // Parse query parameters
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.is_active !== undefined) {
      filters.is_active = req.query.is_active === "true" || req.query.is_active === true;
    }

    const sortBy = {};
    if (req.query.sortBy) {
      // sortBy can be: voteCount, created_date
      // sortOrder can be: asc, desc (default: desc)
      const sortField = req.query.sortBy;
      const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;
      
      if (sortField === "voteCount") {
        sortBy.voteCount = sortOrder;
      } else if (sortField === "created_date") {
        sortBy.created_date = sortOrder;
      } else {
        sortBy.voteCount = -1; // Default: sort by vote count descending
      }
    } else {
      sortBy.voteCount = -1; // Default: sort by vote count descending
    }

    const limit = parseInt(req.query.limit) || 100;
    const skip = parseInt(req.query.skip) || 0;

    const result = await voteService.getProductsWithRentalRequests(
      sellerId,
      filters,
      sortBy,
      limit,
      skip
    );

    logger.info(
      `SellerRoute: GET /rental-requests - Successfully returned ${result.products.length} products with rental requests`
    );

    res.json({
      products: result.products,
      total: result.total,
      limit: result.limit,
      skip: result.skip,
    });
  } catch (err) {
    logger.error(
      `SellerRoute: GET /rental-requests - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

module.exports = router;


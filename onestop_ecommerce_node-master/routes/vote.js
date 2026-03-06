const express = require("express");
const router = express.Router();
const voteService = require("../services/voteService");
const auth = require("../middlewares/auth");
const logger = require("../logger");

/**
 * POST /api/votes/products/:id
 * Vote for rental on a product
 */
router.post("/products/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const productId = req.params.id;

  logger.info(
    `VoteRoute: POST /products/:id - User ${userId} voting for product ${productId}`
  );

  try {
    const result = await voteService.voteForRental(userId, productId);
    logger.info(
      `VoteRoute: POST /products/:id - Successfully voted. Vote count: ${result.voteCount}`
    );
    res.json({
      message: result.message,
      success: true,
      voteCount: result.voteCount,
      isMilestone: result.isMilestone,
    });
  } catch (err) {
    logger.error(`VoteRoute: POST /products/:id - Error: ${err.message}`, err);
    next(err);
  }
});

/**
 * DELETE /api/votes/products/:id
 * Remove vote for rental on a product
 */
router.delete("/products/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const productId = req.params.id;

  logger.info(
    `VoteRoute: DELETE /products/:id - User ${userId} removing vote for product ${productId}`
  );

  try {
    const result = await voteService.removeVote(userId, productId);
    logger.info(
      `VoteRoute: DELETE /products/:id - Successfully removed vote. Vote count: ${result.voteCount}`
    );
    res.json({
      message: result.message,
      success: true,
      voteCount: result.voteCount,
    });
  } catch (err) {
    logger.error(`VoteRoute: DELETE /products/:id - Error: ${err.message}`, err);
    next(err);
  }
});

/**
 * GET /api/votes/products/:id
 * Get vote count for a product and check if user has voted
 */
router.get("/products/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const productId = req.params.id;

  logger.info(
    `VoteRoute: GET /products/:id - Getting vote info for product ${productId}`
  );

  try {
    const voteCount = await voteService.getVoteCount(productId);
    const hasVoted = await voteService.hasUserVoted(userId, productId);

    res.json({
      ...voteCount,
      hasVoted,
    });
  } catch (err) {
    logger.error(`VoteRoute: GET /products/:id - Error: ${err.message}`, err);
    next(err);
  }
});

/**
 * GET /api/votes/products/:id/count
 * Get vote count for a product (public endpoint)
 */
router.get("/products/:id/count", async (req, res, next) => {
  const productId = req.params.id;

  logger.info(
    `VoteRoute: GET /products/:id/count - Getting vote count for product ${productId}`
  );

  try {
    const voteCount = await voteService.getVoteCount(productId);
    res.json(voteCount);
  } catch (err) {
    logger.error(
      `VoteRoute: GET /products/:id/count - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

module.exports = router;


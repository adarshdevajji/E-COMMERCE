const VoteRepository = require("../repository/voteRepository");
const ProductRepository = require("../repository/productRepository");
const UserRepository = require("../repository/userRepository");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

/**
 * Vote for rental on a product
 */
async function voteForRental(userId, productId) {
  logger.info(
    `VoteService: voteForRental - User ${userId} voting for rental on product ${productId}`
  );
  try {
    // Check if product exists
    const product = await ProductRepository.findById(productId);
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    // Check if product already supports rental
    if (product.is_support_for_rental) {
      throw new BadRequestError("This product already supports rental");
    }

    // Check if user already voted
    const existingVote = await VoteRepository.findByUserAndProduct(
      userId,
      productId
    );
    if (existingVote) {
      throw new BadRequestError("You have already voted for this product");
    }

    // Create vote
    const vote = await VoteRepository.create({
      user_id: userId,
      product_id: productId,
    });

    // Get new vote count
    const voteCount = await VoteRepository.getVoteCountByProduct(productId);

    // Check if this is a milestone (multiple of 100)
    if (VoteRepository.isMilestone(voteCount)) {
      // Send notification to seller asynchronously
      const EmailService = require("./emailService");
      const sellerId = product.created_by?._id || product.created_by;
      if (sellerId) {
        const seller = await UserRepository.findById(sellerId);
        if (seller && seller.email) {
          EmailService.sendRentalVoteMilestone(product, seller, voteCount).catch(
            (emailError) => {
              logger.error(
                `VoteService: voteForRental - Error sending milestone notification: ${emailError.message}`,
                emailError
              );
            }
          );
        }
      }
    }

    logger.info(
      `VoteService: voteForRental - Successfully created vote. Total votes: ${voteCount}`
    );

    return {
      success: true,
      message: "Vote recorded successfully",
      voteCount,
      isMilestone: VoteRepository.isMilestone(voteCount),
    };
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      error instanceof BadRequestError
    ) {
      throw error;
    }
    logger.error(
      `VoteService: voteForRental - Error: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to vote for rental");
  }
}

/**
 * Remove vote for rental on a product
 */
async function removeVote(userId, productId) {
  logger.info(
    `VoteService: removeVote - User ${userId} removing vote for product ${productId}`
  );
  try {
    // Check if product exists
    const product = await ProductRepository.findById(productId);
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    // Check if user has voted
    const existingVote = await VoteRepository.findByUserAndProduct(
      userId,
      productId
    );
    if (!existingVote) {
      throw new BadRequestError("You have not voted for this product");
    }

    // Delete vote
    await VoteRepository.deleteVote(userId, productId);

    // Get new vote count
    const voteCount = await VoteRepository.getVoteCountByProduct(productId);

    logger.info(
      `VoteService: removeVote - Successfully removed vote. Remaining votes: ${voteCount}`
    );

    return {
      success: true,
      message: "Vote removed successfully",
      voteCount,
    };
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      error instanceof BadRequestError
    ) {
      throw error;
    }
    logger.error(`VoteService: removeVote - Error: ${error.message}`, error);
    throw new BadRequestError("Failed to remove vote");
  }
}

/**
 * Get vote count for a product
 */
async function getVoteCount(productId) {
  logger.info(
    `VoteService: getVoteCount - Getting vote count for product ${productId}`
  );
  try {
    // Check if product exists
    const product = await ProductRepository.findById(productId);
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    const voteCount = await VoteRepository.getVoteCountByProduct(productId);

    return {
      product_id: productId,
      voteCount,
    };
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(`VoteService: getVoteCount - Error: ${error.message}`, error);
    throw new BadRequestError("Failed to get vote count");
  }
}

/**
 * Check if user has voted for a product
 */
async function hasUserVoted(userId, productId) {
  logger.info(
    `VoteService: hasUserVoted - Checking if user ${userId} voted for product ${productId}`
  );
  try {
    const vote = await VoteRepository.findByUserAndProduct(userId, productId);
    return !!vote;
  } catch (error) {
    logger.error(`VoteService: hasUserVoted - Error: ${error.message}`, error);
    return false;
  }
}

/**
 * Get products with rental requests (for seller)
 */
async function getProductsWithRentalRequests(
  sellerId,
  filters = {},
  sortBy = { voteCount: -1 },
  limit = 100,
  skip = 0
) {
  logger.info(
    `VoteService: getProductsWithRentalRequests - Getting products with rental requests for seller: ${sellerId}`
  );
  try {
    // Only show products created by this seller
    const sellerFilters = {
      ...filters,
      created_by: sellerId,
    };

    const result = await VoteRepository.getProductsWithVotes(
      sellerFilters,
      sortBy,
      limit,
      skip
    );

    // Populate product details
    const Product = require("../models/Product");
    const populatedProducts = await Promise.all(
      result.products.map(async (item) => {
        const product = await Product.findById(item.product_id)
          .populate("category_id")
          .populate("sub_category_id")
          .populate("created_by", "firstname lastname email")
          .populate("updated_by", "firstname lastname email");

        return {
          ...product.toObject(),
          rental_vote_count: item.voteCount,
        };
      })
    );

    return {
      products: populatedProducts,
      total: result.total,
      limit: result.limit,
      skip: result.skip,
    };
  } catch (error) {
    logger.error(
      `VoteService: getProductsWithRentalRequests - Error: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to get products with rental requests");
  }
}

module.exports = {
  voteForRental,
  removeVote,
  getVoteCount,
  hasUserVoted,
  getProductsWithRentalRequests,
};


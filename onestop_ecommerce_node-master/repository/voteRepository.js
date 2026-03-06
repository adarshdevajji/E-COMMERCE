const ProductRentalVote = require("../models/ProductRentalVote");
const mongoose = require("mongoose");
const logger = require("../logger");

/**
 * Find vote by user and product
 */
async function findByUserAndProduct(userId, productId) {
  logger.info(
    `VoteRepository: findByUserAndProduct - Finding vote for user: ${userId}, product: ${productId}`
  );
  try {
    const vote = await ProductRentalVote.findOne({
      user_id: userId,
      product_id: productId,
    });
    return vote;
  } catch (error) {
    logger.error(
      `VoteRepository: findByUserAndProduct - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Create a new vote
 */
async function create(data) {
  logger.info(
    `VoteRepository: create - Creating vote for user: ${data.user_id}, product: ${data.product_id}`
  );
  try {
    const vote = new ProductRentalVote(data);
    await vote.save();
    logger.info(
      `VoteRepository: create - Successfully created vote: ${vote._id}`
    );
    return vote;
  } catch (error) {
    if (error.code === 11000) {
      logger.warn(
        `VoteRepository: create - Duplicate vote: user ${data.user_id} already voted for product ${data.product_id}`
      );
      throw new Error("User has already voted for this product");
    }
    logger.error(`VoteRepository: create - Error: ${error.message}`, error);
    throw error;
  }
}

/**
 * Delete a vote
 */
async function deleteVote(userId, productId) {
  logger.info(
    `VoteRepository: deleteVote - Deleting vote for user: ${userId}, product: ${productId}`
  );
  try {
    const result = await ProductRentalVote.deleteOne({
      user_id: userId,
      product_id: productId,
    });
    if (result.deletedCount === 0) {
      logger.warn(
        `VoteRepository: deleteVote - Vote not found for user: ${userId}, product: ${productId}`
      );
      return null;
    }
    logger.info(
      `VoteRepository: deleteVote - Successfully deleted vote for user: ${userId}, product: ${productId}`
    );
    return result;
  } catch (error) {
    logger.error(`VoteRepository: deleteVote - Error: ${error.message}`, error);
    throw error;
  }
}

/**
 * Get vote count for a product
 */
async function getVoteCountByProduct(productId) {
  logger.info(
    `VoteRepository: getVoteCountByProduct - Getting vote count for product: ${productId}`
  );
  try {
    const count = await ProductRentalVote.countDocuments({
      product_id: productId,
    });
    logger.info(
      `VoteRepository: getVoteCountByProduct - Vote count for product ${productId}: ${count}`
    );
    return count;
  } catch (error) {
    logger.error(
      `VoteRepository: getVoteCountByProduct - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Get vote counts for multiple products
 */
async function getVoteCountsByProducts(productIds) {
  logger.info(
    `VoteRepository: getVoteCountsByProducts - Getting vote counts for ${productIds.length} products`
  );
  try {
    if (!productIds || productIds.length === 0) {
      return {};
    }
    
    // Convert product IDs to ObjectId if needed
    const objectIds = productIds.map(id => {
      if (typeof id === 'string') {
        return new mongoose.Types.ObjectId(id);
      }
      return id;
    });
    
    const counts = await ProductRentalVote.aggregate([
      {
        $match: {
          product_id: { $in: objectIds },
        },
      },
      {
        $group: {
          _id: "$product_id",
          count: { $sum: 1 },
        },
      },
    ]);
    
    // Convert to map for easy lookup
    const countMap = {};
    counts.forEach((item) => {
      countMap[item._id.toString()] = item.count;
    });
    
    logger.info(
      `VoteRepository: getVoteCountsByProducts - Retrieved vote counts for ${counts.length} products`
    );
    return countMap;
  } catch (error) {
    logger.error(
      `VoteRepository: getVoteCountsByProducts - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Get products with votes (for seller dashboard)
 * Returns products sorted by vote count
 */
async function getProductsWithVotes(filters = {}, sortBy = { voteCount: -1 }, limit = 100, skip = 0) {
  logger.info(
    `VoteRepository: getProductsWithVotes - Getting products with votes, filters: ${JSON.stringify(filters)}`
  );
  try {
    const Product = require("../models/Product");
    
    // Aggregate to get products with vote counts
    const pipeline = [
      {
        $group: {
          _id: "$product_id",
          voteCount: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      {
        $unwind: "$product",
      },
      {
        $match: {
          // Only show products that don't support rental yet
          "product.is_support_for_rental": { $ne: true },
          // Apply additional filters if provided
          ...(filters.created_by && {
            "product.created_by": typeof filters.created_by === 'string' 
              ? new mongoose.Types.ObjectId(filters.created_by)
              : filters.created_by
          }),
          ...(filters.status && { "product.status": filters.status }),
          ...(filters.is_active !== undefined && { "product.is_active": filters.is_active }),
        },
      },
      {
        $project: {
          product_id: "$_id",
          voteCount: 1,
          product: 1,
        },
      },
    ];
    
    // Add sorting
    if (sortBy.voteCount) {
      pipeline.push({ $sort: { voteCount: sortBy.voteCount } });
    } else if (sortBy.created_date) {
      pipeline.push({ $sort: { "product.created_date": sortBy.created_date } });
    }
    
    // Add pagination
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: limit });
    
    const results = await ProductRentalVote.aggregate(pipeline);
    
    // Get total count for pagination
    const countPipeline = [
      {
        $group: {
          _id: "$product_id",
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      {
        $unwind: "$product",
      },
      {
        $match: {
          "product.is_support_for_rental": { $ne: true },
          ...(filters.created_by && {
            "product.created_by": typeof filters.created_by === 'string' 
              ? new mongoose.Types.ObjectId(filters.created_by)
              : filters.created_by
          }),
          ...(filters.status && { "product.status": filters.status }),
          ...(filters.is_active !== undefined && { "product.is_active": filters.is_active }),
        },
      },
      {
        $count: "total",
      },
    ];
    
    const countResult = await ProductRentalVote.aggregate(countPipeline);
    const total = countResult.length > 0 ? countResult[0].total : 0;
    
    logger.info(
      `VoteRepository: getProductsWithVotes - Found ${results.length} products with votes (total: ${total})`
    );
    
    return {
      products: results,
      total,
      limit,
      skip,
    };
  } catch (error) {
    logger.error(
      `VoteRepository: getProductsWithVotes - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Check if vote count is a milestone (multiple of 100)
 */
function isMilestone(voteCount) {
  return voteCount > 0 && voteCount % 100 === 0;
}

module.exports = {
  findByUserAndProduct,
  create,
  deleteVote,
  getVoteCountByProduct,
  getVoteCountsByProducts,
  getProductsWithVotes,
  isMilestone,
};


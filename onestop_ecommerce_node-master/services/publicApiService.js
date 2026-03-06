const ProductRepository = require("../repository/productRepository");
const VoteRepository = require("../repository/voteRepository");
const logger = require("../logger");

async function searchProducts(filters) {
  logger.info(
    `PublicApiService: searchProducts - Starting search with filters: ${JSON.stringify(
      filters
    )}`
  );
  try {
    const products = await ProductRepository.searchProducts(filters);
    
    // Add vote counts to products
    if (products && products.length > 0) {
      const productIds = products.map(p => p._id || p.id);
      const voteCounts = await VoteRepository.getVoteCountsByProducts(productIds);
      
      const productsWithVotes = products.map(product => {
        const productId = (product._id || product.id).toString();
        const voteCount = voteCounts[productId] || 0;
        return {
          ...product.toObject ? product.toObject() : product,
          rental_vote_count: voteCount,
        };
      });
      
      logger.info(
        `PublicApiService: searchProducts - Successfully found ${productsWithVotes.length} products with vote counts`
      );
      return productsWithVotes;
    }
    
    logger.info(
      `PublicApiService: searchProducts - Successfully found ${products.length} products`
    );
    return products;
  } catch (error) {
    logger.error(
      `PublicApiService: searchProducts - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  searchProducts,
};

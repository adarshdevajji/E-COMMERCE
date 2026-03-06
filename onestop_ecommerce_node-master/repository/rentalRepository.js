const Rental = require("../models/Rental");
const logger = require("../logger");

async function findByUserId(userId, status = null) {
  logger.info(
    `RentalRepository: findByUserId - Starting database query for user id: ${userId}, status: ${
      status || "all"
    }`
  );
  try {
    const query = { created_by: userId };
    if (status) {
      query.rental_status = status;
    }
    const rentals = await Rental.find(query)
      .populate("rental_items.product_id")
      .populate("created_by", "user_id firstname lastname email username")
      .populate("shipping_address_id")
      .sort({ created_date: -1 });
    logger.info(
      `RentalRepository: findByUserId - Successfully retrieved ${rentals.length} rentals for user: ${userId}`
    );
    return rentals;
  } catch (error) {
    logger.error(
      `RentalRepository: findByUserId - Database error for user ${userId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findById(id) {
  logger.info(
    `RentalRepository: findById - Starting database query for rental id: ${id}`
  );
  try {
    const rental = await Rental.findById(id)
      .populate("rental_items.product_id")
      .populate("created_by", "user_id firstname lastname email username")
      .populate("shipping_address_id")
      .populate("rental_items.damage_assessment.assessed_by", "user_id firstname lastname email username");
    if (rental) {
      logger.info(
        `RentalRepository: findById - Successfully found rental with id: ${id}`
      );
    } else {
      logger.info(
        `RentalRepository: findById - Rental not found with id: ${id}`
      );
    }
    return rental;
  } catch (error) {
    logger.error(
      `RentalRepository: findById - Database error for id ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByUserAndProduct(userId, productId, size = "", color = "") {
  logger.info(
    `RentalRepository: findByUserAndProduct - Starting database query for user: ${userId}, product: ${productId}, size: ${size}, color: ${color}`
  );
  try {
    // Find rentals with matching product in rental_items
    const query = {
      created_by: userId,
      "rental_items.product_id": productId,
      rental_status: { $in: ["PENDING_PAYMENT", "ACTIVE"] },
    };

    // Handle size: if provided (non-empty), match exactly; if empty, match null/undefined/empty string
    if (size && size !== "") {
      query["rental_items.size"] = size;
    } else {
      query.$or = [
        { "rental_items.size": null },
        { "rental_items.size": "" },
        { "rental_items.size": { $exists: false } },
      ];
    }

    // Handle color: if provided (non-empty), match exactly; if empty, match null/undefined/empty string
    const colorCondition = {};
    if (color && color !== "") {
      colorCondition["rental_items.color"] = color;
    } else {
      colorCondition.$or = [
        { "rental_items.color": null },
        { "rental_items.color": "" },
        { "rental_items.color": { $exists: false } },
      ];
    }

    // Combine size and color conditions
    if (query.$or) {
      query.$and = [{ $or: query.$or }, colorCondition];
      delete query.$or;
    } else {
      Object.assign(query, colorCondition);
    }

    const rental = await Rental.findOne(query)
      .populate("rental_items.product_id")
      .populate("created_by", "user_id firstname lastname email username");
    
    if (rental) {
      logger.info(
        `RentalRepository: findByUserAndProduct - Found existing rental: ${rental._id}`
      );
    } else {
      logger.info(
        `RentalRepository: findByUserAndProduct - No existing rental found`
      );
    }
    return rental;
  } catch (error) {
    logger.error(
      `RentalRepository: findByUserAndProduct - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findActiveRentalsByProduct(productId) {
  logger.info(
    `RentalRepository: findActiveRentalsByProduct - Starting database query for product: ${productId}`
  );
  try {
    const rentals = await Rental.find({
      "rental_items.product_id": productId,
      rental_status: { $in: ["PENDING_PAYMENT", "ACTIVE", "PARTIALLY_RETURNED"] },
    })
      .populate("rental_items.product_id");
    logger.info(
      `RentalRepository: findActiveRentalsByProduct - Found ${rentals.length} active rentals for product: ${productId}`
    );
    return rentals;
  } catch (error) {
    logger.error(
      `RentalRepository: findActiveRentalsByProduct - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `RentalRepository: create - Starting database operation to create rental for user: ${data.created_by}`
  );
  try {
    const rental = new Rental(data);
    const savedRental = await rental.save();
    await savedRental.populate("rental_items.product_id");
    await savedRental.populate(
      "created_by",
      "user_id firstname lastname email username"
    );
    await savedRental.populate("shipping_address_id");
    logger.info(
      `RentalRepository: create - Successfully created rental in database: ${savedRental._id}`
    );
    return savedRental;
  } catch (error) {
    logger.error(
      `RentalRepository: create - Database error creating rental: ${error.message}`,
      error
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(
    `RentalRepository: update - Starting database operation to update rental id: ${id}`
  );
  try {
    data.updated_date = new Date();
    const rental = await Rental.findByIdAndUpdate(id, data, { new: true })
      .populate("rental_items.product_id")
      .populate("created_by", "user_id firstname lastname email username")
      .populate("shipping_address_id")
      .populate("rental_items.damage_assessment.assessed_by", "user_id firstname lastname email username");
    if (rental) {
      logger.info(
        `RentalRepository: update - Successfully updated rental in database: ${id}`
      );
    } else {
      logger.warn(
        `RentalRepository: update - Rental not found for update: ${id}`
      );
    }
    return rental;
  } catch (error) {
    logger.error(
      `RentalRepository: update - Database error updating rental ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteRental(id) {
  logger.info(
    `RentalRepository: deleteRental - Starting database operation to delete rental id: ${id}`
  );
  try {
    const result = await Rental.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `RentalRepository: deleteRental - Successfully deleted rental from database: ${id}`
      );
    } else {
      logger.warn(
        `RentalRepository: deleteRental - Rental not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `RentalRepository: deleteRental - Database error deleting rental ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Find all rentals with filters (admin only)
 * @param {Object} filters - Filter options
 * @returns {Array} Array of rentals
 */
async function findAll(filters = {}) {
  logger.info(
    `RentalRepository: findAll - Starting database query with filters: ${JSON.stringify(filters)}`
  );
  try {
    const query = {};

    // Filter by created_by (user)
    if (filters.created_by) {
      query.created_by = filters.created_by;
    }

    // Filter by rental_status
    if (filters.rental_status) {
      query.rental_status = filters.rental_status;
    }

    // Filter by payment_status
    if (filters.payment_status) {
      query.payment_status = filters.payment_status;
    }

    // Filter by security_deposit_refund_status
    if (filters.security_deposit_refund_status) {
      query.security_deposit_refund_status = filters.security_deposit_refund_status;
    }

    // Filter by product_id (in rental_items)
    if (filters.product_id) {
      query["rental_items.product_id"] = filters.product_id;
    }

    // Filter by date range
    if (filters.rental_start_date_from || filters.rental_start_date_to) {
      query.rental_start_date = {};
      if (filters.rental_start_date_from) {
        query.rental_start_date.$gte = new Date(filters.rental_start_date_from);
      }
      if (filters.rental_start_date_to) {
        query.rental_start_date.$lte = new Date(filters.rental_start_date_to);
      }
    }

    if (filters.rental_end_date_from || filters.rental_end_date_to) {
      query.rental_end_date = {};
      if (filters.rental_end_date_from) {
        query.rental_end_date.$gte = new Date(filters.rental_end_date_from);
      }
      if (filters.rental_end_date_to) {
        query.rental_end_date.$lte = new Date(filters.rental_end_date_to);
      }
    }

    // Filter by created_date range
    if (filters.created_date_from || filters.created_date_to) {
      query.created_date = {};
      if (filters.created_date_from) {
        query.created_date.$gte = new Date(filters.created_date_from);
      }
      if (filters.created_date_to) {
        query.created_date.$lte = new Date(filters.created_date_to);
      }
    }

    // Build query with sorting (newest first by default)
    const sortOrder = filters.sort === "oldest" ? 1 : -1;
    const sortField = filters.sort_by || "created_date";

    const rentals = await Rental.find(query)
      .populate("rental_items.product_id")
      .populate("created_by", "user_id firstname lastname email username")
      .populate("shipping_address_id")
      .populate("rental_items.damage_assessment.assessed_by", "user_id firstname lastname email username")
      .sort({ [sortField]: sortOrder });

    logger.info(
      `RentalRepository: findAll - Successfully retrieved ${rentals.length} rentals from database`
    );
    return rentals;
  } catch (error) {
    logger.error(
      `RentalRepository: findAll - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findByUserId,
  findById,
  findAll,
  findByUserAndProduct,
  findActiveRentalsByProduct,
  create,
  update,
  delete: deleteRental,
};

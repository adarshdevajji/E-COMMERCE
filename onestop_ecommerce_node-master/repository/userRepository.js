const User = require("../models/User");
const logger = require("../logger");

async function findAll(limit = 100, skip = 0) {
  logger.info(
    `UserRepository: findAll - Starting database query to find all users (limit: ${limit}, skip: ${skip})`
  );
  try {
    const maxLimit = Math.min(limit, 100); // Max 100 users
    const totalCount = await User.countDocuments();
    
    const users = await User.find()
      .populate("role_id")
      .sort({ created_date: -1 })
      .limit(maxLimit)
      .skip(skip);
    
    logger.info(
      `UserRepository: findAll - Successfully retrieved ${users.length} users from database (total: ${totalCount}, limit: ${maxLimit}, skip: ${skip})`
    );
    
    return {
      users,
      total: totalCount,
      limit: maxLimit,
      skip,
      hasMore: skip + users.length < totalCount,
    };
  } catch (error) {
    logger.error(
      `UserRepository: findAll - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByUsername(username) {
  logger.info(
    `UserRepository: findByUsername - Starting database query for username: ${username}`
  );
  try {
    const user = await User.findOne({ username }).populate("role_id");
    if (user) {
      logger.info(
        `UserRepository: findByUsername - Successfully found user: ${username}`
      );
    } else {
      logger.info(
        `UserRepository: findByUsername - User not found: ${username}`
      );
    }
    return user;
  } catch (error) {
    logger.error(
      `UserRepository: findByUsername - Database error for username ${username}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByEmail(email) {
  logger.info(
    `UserRepository: findByEmail - Starting database query for email: ${email}`
  );
  try {
    const user = await User.findOne({ email });
    if (user) {
      logger.info(
        `UserRepository: findByEmail - Successfully found user with email: ${email}`
      );
    } else {
      logger.info(
        `UserRepository: findByEmail - User not found with email: ${email}`
      );
    }
    return user;
  } catch (error) {
    logger.error(
      `UserRepository: findByEmail - Database error for email ${email}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByUserId(user_id) {
  logger.info(
    `UserRepository: findByUserId - Starting database query for user_id: ${user_id}`
  );
  try {
    const user = await User.findOne({ user_id });
    if (user) {
      logger.info(
        `UserRepository: findByUserId - Successfully found user with user_id: ${user_id}`
      );
    } else {
      logger.info(
        `UserRepository: findByUserId - User not found with user_id: ${user_id}`
      );
    }
    return user;
  } catch (error) {
    logger.error(
      `UserRepository: findByUserId - Database error for user_id ${user_id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findById(id) {
  logger.info(
    `UserRepository: findById - Starting database query for user id: ${id}`
  );
  try {
    const user = await User.findById(id).populate("role_id");
    if (user) {
      logger.info(
        `UserRepository: findById - Successfully found user with id: ${id}`
      );
    } else {
      logger.info(`UserRepository: findById - User not found with id: ${id}`);
    }
    return user;
  } catch (error) {
    logger.error(
      `UserRepository: findById - Database error for id ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `UserRepository: create - Starting database operation to create user: ${
      data.username || "unknown"
    }`
  );
  try {
    const user = new User(data);
    const savedUser = await user.save();
    logger.info(
      `UserRepository: create - Successfully created user in database: ${savedUser._id} - ${savedUser.username}`
    );
    return savedUser;
  } catch (error) {
    logger.error(
      `UserRepository: create - Database error creating user: ${error.message}`,
      error
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(
    `UserRepository: update - Starting database operation to update user id: ${id}`
  );
  try {
    const user = await User.findByIdAndUpdate(id, data, { new: true });
    if (user) {
      logger.info(
        `UserRepository: update - Successfully updated user in database: ${id}`
      );
    } else {
      logger.warn(`UserRepository: update - User not found for update: ${id}`);
    }
    return user;
  } catch (error) {
    logger.error(
      `UserRepository: update - Database error updating user ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteUser(id) {
  logger.info(
    `UserRepository: deleteUser - Starting database operation to delete user id: ${id}`
  );
  try {
    const result = await User.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `UserRepository: deleteUser - Successfully deleted user from database: ${id}`
      );
    } else {
      logger.warn(
        `UserRepository: deleteUser - User not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `UserRepository: deleteUser - Database error deleting user ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Search users with filters and pagination
 * @param {Object} filters - Search filters
 * @param {String} filters.name - Search in firstname and lastname (combined)
 * @param {String} filters.email - Search in email (partial or full)
 * @param {String} filters.role_id - Filter by role ID
 * @param {Number} filters.limit - Maximum number of users to return (default: 100, max: 100)
 * @param {Number} filters.skip - Number of users to skip for pagination (default: 0)
 * @returns {Object} - Object with users array, total count, limit, and skip
 */
async function searchUsers(filters = {}) {
  logger.info(
    `UserRepository: searchUsers - Starting search with filters: ${JSON.stringify(
      filters
    )}`
  );
  try {
    const query = {};

    // Search by name (combined firstname and lastname)
    if (filters.name) {
      const nameRegex = { $regex: filters.name, $options: "i" };
      query.$or = [
        { firstname: nameRegex },
        { lastname: nameRegex },
        {
          $expr: {
            $regexMatch: {
              input: { $concat: ["$firstname", " ", "$lastname"] },
              regex: filters.name,
              options: "i",
            },
          },
        },
      ];
    }

    // Search by email (partial or full)
    if (filters.email) {
      query.email = { $regex: filters.email, $options: "i" };
    }

    // Filter by role_id
    if (filters.role_id) {
      query.role_id = filters.role_id;
    }

    // Additional filters
    if (filters.gender) {
      query.gender = filters.gender.toLowerCase();
    }

    if (filters.email_verified !== undefined) {
      query.email_verified =
        filters.email_verified === "true" ||
        filters.email_verified === true;
    }

    if (filters.is_active !== undefined) {
      query.is_active =
        filters.is_active === "true" || filters.is_active === true;
    }

    // Pagination parameters
    const limit = Math.min(parseInt(filters.limit) || 100, 100); // Max 100, default 100
    const skip = parseInt(filters.skip) || 0;

    logger.info(
      `UserRepository: searchUsers - Query: ${JSON.stringify(query)}, limit: ${limit}, skip: ${skip}`
    );

    // Get total count for pagination info
    const totalCount = await User.countDocuments(query);

    // Get users with pagination
    const users = await User.find(query)
      .populate("role_id")
      .sort({ created_date: -1 })
      .limit(limit)
      .skip(skip);

    logger.info(
      `UserRepository: searchUsers - Successfully retrieved ${users.length} users (total: ${totalCount}, limit: ${limit}, skip: ${skip})`
    );

    return {
      users,
      total: totalCount,
      limit,
      skip,
      hasMore: skip + users.length < totalCount,
    };
  } catch (error) {
    logger.error(
      `UserRepository: searchUsers - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Get user statistics/counts
 * @returns {Object} - User statistics
 */
async function getUserStats() {
  logger.info("UserRepository: getUserStats - Starting to calculate user statistics");
  try {
    const [
      totalUsers,
      femaleUsers,
      maleUsers,
      otherUsers,
      verifiedUsers,
      nonVerifiedUsers,
      activeUsers,
      inactiveUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ gender: "female" }),
      User.countDocuments({ gender: "male" }),
      User.countDocuments({ gender: "others" }),
      User.countDocuments({ email_verified: true }),
      User.countDocuments({ email_verified: false }),
      User.countDocuments({ is_active: true }),
      User.countDocuments({ is_active: false }),
    ]);

    // Get role-wise counts
    const roleCounts = await User.aggregate([
      {
        $match: { role_id: { $exists: true, $ne: null } },
      },
      {
        $group: {
          _id: "$role_id",
          count: { $sum: 1 },
        },
      },
    ]);

    // Populate role names
    const Role = require("../models/Roles");
    const roleCountsWithNames = await Promise.all(
      roleCounts.map(async (item) => {
        const role = await Role.findById(item._id);
        return {
          role_id: item._id,
          role_name: role ? role.role_name : "Unknown",
          role_display_name: role ? role.role_display_name : "Unknown",
          count: item.count,
        };
      })
    );

    const stats = {
      total_users: totalUsers,
      by_gender: {
        female: femaleUsers,
        male: maleUsers,
        others: otherUsers,
      },
      by_verification: {
        verified: verifiedUsers,
        non_verified: nonVerifiedUsers,
      },
      by_status: {
        active: activeUsers,
        inactive: inactiveUsers,
      },
      by_role: roleCountsWithNames,
    };

    logger.info(
      `UserRepository: getUserStats - Successfully calculated user statistics`
    );
    return stats;
  } catch (error) {
    logger.error(
      `UserRepository: getUserStats - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findAll,
  findByUsername,
  findByEmail,
  findByUserId,
  findById,
  create,
  update,
  delete: deleteUser,
  searchUsers,
  getUserStats,
};

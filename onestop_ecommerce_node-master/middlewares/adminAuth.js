const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

/**
 * Middleware to check if user has admin role
 * Must be used after auth middleware
 */
module.exports = async (req, res, next) => {
  try {
    // Check if user is authenticated (auth middleware should have set req.user)
    if (!req.user) {
      logger.warn("AdminAuthMiddleware: No user found in request");
      return next(new BadRequestError("Authentication required"));
    }

    // Check if user has a role
    if (!req.user.role_id) {
      logger.warn(
        `AdminAuthMiddleware: User ${req.user._id} does not have a role assigned`
      );
      return next(
        new BadRequestError("Access denied. Admin role required.")
      );
    }

    // Check if role is populated (should be populated by auth middleware)
    let role = req.user.role_id;
    if (typeof role === "string" || role.toString().length === 24) {
      // Role is not populated, need to populate it
      const UserRepository = require("../repository/userRepository");
      const user = await UserRepository.findById(req.user._id);
      if (user && user.role_id) {
        await user.populate("role_id");
        role = user.role_id;
        req.user.role_id = role;
      }
    }

    // Check if role_name is "admin" (case-insensitive)
    const roleName = role.role_name ? role.role_name.toLowerCase() : "";
    if (roleName !== "admin") {
      logger.warn(
        `AdminAuthMiddleware: User ${req.user._id} does not have admin role. Current role: ${roleName}`
      );
      return next(
        new BadRequestError("Access denied. Admin role required.")
      );
    }

    logger.info(
      `AdminAuthMiddleware: Admin access granted for user: ${req.user._id}`
    );
    next();
  } catch (error) {
    logger.error(
      `AdminAuthMiddleware: Error during admin authorization: ${error.message}`,
      error
    );
    next(new BadRequestError("Admin authorization failed"));
  }
};


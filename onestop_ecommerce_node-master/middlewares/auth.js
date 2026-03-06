const { BadRequestError } = require("../errors/BadRequestError");
const { verifyAccessToken } = require("../utils/tokenUtils");
const UserRepository = require("../repository/userRepository");
const logger = require("../logger");

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader) {
      logger.warn("AuthMiddleware: No authorization header provided");
      return next(new BadRequestError("No token provided"));
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      logger.warn("AuthMiddleware: Malformed authorization header");
      return next(new BadRequestError("Malformed token"));
    }

    // Verify access token
    let decoded;
    try {
      decoded = verifyAccessToken(token);
      logger.info(
        `AuthMiddleware: Token verified for user: ${decoded.id || decoded._id}`
      );
    } catch (error) {
      logger.warn(
        `AuthMiddleware: Token verification failed: ${error.message}`
      );
      return next(new BadRequestError("Invalid or expired token"));
    }

    // Fetch full user details from database (with role populated)
    const userId = decoded.id || decoded._id;
    const user = await UserRepository.findById(userId);
    if (!user) {
      logger.warn(`AuthMiddleware: User not found for id: ${userId}`);
      return next(new BadRequestError("User not found"));
    }

    // Check if user is active
    if (!user.is_active) {
      logger.warn(`AuthMiddleware: User is inactive: ${decoded.id}`);
      return next(new BadRequestError("User account is inactive"));
    }

    // Ensure role is populated if user has a role
    // Check if role_id is an ObjectId (not populated) or an object (populated)
    if (user.role_id) {
      // Check if it's already populated (has role_name property) or just an ObjectId
      if (typeof user.role_id === "object" && user.role_id.role_name) {
        // Role is already populated
        logger.info(
          `AuthMiddleware: Role already populated for user: ${userId}`
        );
      } else {
        // Role needs to be populated (it's just an ObjectId)
        await user.populate("role_id");
        logger.info(`AuthMiddleware: Populated role for user: ${userId}`);
      }
    }

    // Attach full user object to request (exclude password)
    const userObject = user.toObject();
    delete userObject.password;
    req.user = userObject;

    logger.info(
      `AuthMiddleware: User authenticated successfully: ${user.username}`
    );
    next();
  } catch (error) {
    logger.error(
      `AuthMiddleware: Error during authentication: ${error.message}`,
      error
    );
    next(new BadRequestError("Authentication failed"));
  }
};

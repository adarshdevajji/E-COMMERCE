const express = require("express");
const router = express.Router();
const userService = require("../services/userService");
const auth = require("../middlewares/auth");
const adminAuth = require("../middlewares/adminAuth");
const logger = require("../logger");

// Public routes
router.post("/register", async (req, res, next) => {
  logger.info(`UserRoute: POST /register - Request received`);
  try {
    const result = await userService.register(req.body);
    logger.info(
      `UserRoute: POST /register - Successfully registered user: ${result.user._id}`
    );
    res.status(201).json(result);
  } catch (err) {
    logger.error(`UserRoute: POST /register - Error: ${err.message}`, err);
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  logger.info(
    `UserRoute: POST /login - Login request for email: ${
      req.body.email || "unknown"
    }`
  );
  try {
    const result = await userService.login(req.body);
    logger.info(
      `UserRoute: POST /login - Successfully generated tokens for user: ${req.body.email}`
    );
    res.json(result);
  } catch (err) {
    logger.error(`UserRoute: POST /login - Error: ${err.message}`, err);
    next(err);
  }
});

// OTP Verification endpoint
router.post("/verify-otp", async (req, res, next) => {
  logger.info(
    `UserRoute: POST /verify-otp - OTP verification request for user: ${
      req.body.user_id || "unknown"
    }`
  );
  try {
    const result = await userService.verifyOTPAndActivate(req.body);
    logger.info(
      `UserRoute: POST /verify-otp - Successfully verified OTP for user: ${req.body.user_id}`
    );
    res.json(result);
  } catch (err) {
    logger.error(`UserRoute: POST /verify-otp - Error: ${err.message}`, err);
    next(err);
  }
});

// Resend OTP endpoint
router.post("/resend-otp", async (req, res, next) => {
  logger.info(
    `UserRoute: POST /resend-otp - Resend OTP request for email: ${
      req.body.email || "unknown"
    }`
  );
  try {
    const result = await userService.resendOTP(req.body);
    logger.info(
      `UserRoute: POST /resend-otp - Successfully resent OTP to: ${req.body.email}`
    );
    res.json(result);
  } catch (err) {
    logger.error(`UserRoute: POST /resend-otp - Error: ${err.message}`, err);
    next(err);
  }
});

// Development endpoint: Get OTP for testing (only in development mode)
router.get("/dev/otp/:userId", async (req, res, next) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(403).json({ error: "This endpoint is only available in development mode" });
  }
  
  logger.info(
    `UserRoute: GET /dev/otp/:userId - Development OTP request for user: ${req.params.userId}`
  );
  try {
    const OTPRepository = require("../repository/otpRepository");
    const otp = await OTPRepository.findActiveOTPByUserId(
      req.params.userId,
      "EMAIL_VERIFICATION"
    );
    
    if (!otp) {
      return res.status(404).json({ error: "No active OTP found for this user" });
    }
    
    res.json({
      otp: otp.otp,
      expires_at: otp.expires_at,
      attempts: otp.attempts,
      max_attempts: otp.max_attempts,
      verified: otp.verified,
      email: otp.email,
      warning: "This endpoint is for development only. Do not use in production."
    });
  } catch (err) {
    logger.error(`UserRoute: GET /dev/otp/:userId - Error: ${err.message}`, err);
    next(err);
  }
});

// Protected routes - Admin only
router.get("/", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `UserRoute: GET / - Request received from admin user: ${
      req.user._id || req.user.id
    } with filters: ${JSON.stringify(req.query)}`
  );
  try {
    // Extract search filters and pagination from query parameters
    const filters = {
      name: req.query.name,
      email: req.query.email,
      role_id: req.query.role_id,
      gender: req.query.gender,
      email_verified: req.query.email_verified,
      is_active: req.query.is_active,
      limit: req.query.limit, // Pagination: max 100
      skip: req.query.skip,    // Pagination: offset
    };

    // Remove undefined filters
    Object.keys(filters).forEach(
      (key) => filters[key] === undefined && delete filters[key]
    );

    const result = await userService.getAllUsers(filters);
    logger.info(
      `UserRoute: GET / - Successfully returned ${result.users.length} users (total: ${result.total}, limit: ${result.limit}, skip: ${result.skip})`
    );
    res.json(result);
  } catch (err) {
    logger.error(`UserRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Get user statistics (Admin only)
router.get("/stats", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `UserRoute: GET /stats - Request received from admin user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const stats = await userService.getUserStatistics();
    logger.info("UserRoute: GET /stats - Successfully returned user statistics");
    res.json(stats);
  } catch (err) {
    logger.error(`UserRoute: GET /stats - Error: ${err.message}`, err);
    next(err);
  }
});

router.get("/me", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(`UserRoute: GET /me - Request received from user: ${userId}`);
  try {
    // Fetch user with role populated (in case role wasn't populated in auth middleware)
    const user = await userService.getMe(userId);
    logger.info(
      `UserRoute: GET /me - Successfully returned profile for user: ${userId}`
    );
    res.json(user);
  } catch (err) {
    logger.error(`UserRoute: GET /me - Error: ${err.message}`, err);
    next(err);
  }
});

router.get("/:id", auth, async (req, res, next) => {
  logger.info(
    `UserRoute: GET /:id - Request received for user id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const user = await userService.getUserById(req.params.id);
    logger.info(
      `UserRoute: GET /:id - Successfully returned user: ${req.params.id}`
    );
    res.json(user);
  } catch (err) {
    logger.error(`UserRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Update user (admin can update any user, regular users can only update themselves)
router.put("/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const targetUserId = req.params.id;
  
  logger.info(
    `UserRoute: PUT /:id - Request received for user id: ${targetUserId} by user: ${userId}`
  );
  
  try {
    // Check if user is updating themselves or is admin
    const isAdmin = req.user.role_id && 
                    typeof req.user.role_id === "object" && 
                    req.user.role_id.role_name && 
                    req.user.role_id.role_name.toLowerCase() === "admin";
    
    if (userId.toString() !== targetUserId && !isAdmin) {
      logger.warn(
        `UserRoute: PUT /:id - User ${userId} attempted to update another user ${targetUserId} without admin privileges`
      );
      return res.status(403).json({ 
        error: "Access denied. You can only update your own profile, or you need admin privileges." 
      });
    }
    
    // If updating role_id, require admin
    if (req.body.role_id && !isAdmin) {
      logger.warn(
        `UserRoute: PUT /:id - User ${userId} attempted to update role without admin privileges`
      );
      return res.status(403).json({ 
        error: "Access denied. Only admins can assign roles." 
      });
    }
    
    const user = await userService.updateUser(req.params.id, req.body);
    logger.info(
      `UserRoute: PUT /:id - Successfully updated user: ${req.params.id}`
    );
    res.json({
      message: "User updated successfully",
      success: true,
      user: user
    });
  } catch (err) {
    logger.error(`UserRoute: PUT /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Admin-only: Assign role to user
router.put("/:id/role", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `UserRoute: PUT /:id/role - Admin ${req.user._id || req.user.id} assigning role to user: ${req.params.id}`
  );
  try {
    const { role_id } = req.body;
    
    if (!role_id) {
      return res.status(400).json({ error: "Missing required field: role_id" });
    }
    
    const user = await userService.updateUser(req.params.id, { role_id });
    logger.info(
      `UserRoute: PUT /:id/role - Successfully assigned role to user: ${req.params.id}`
    );
    res.json({
      message: "Role assigned successfully",
      user: user
    });
  } catch (err) {
    logger.error(`UserRoute: PUT /:id/role - Error: ${err.message}`, err);
    next(err);
  }
});

// Delete user (admin only)
router.delete("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `UserRoute: DELETE /:id - Admin ${req.user._id || req.user.id} deleting user: ${req.params.id}`
  );
  try {
    await userService.deleteUser(req.params.id);
    logger.info(
      `UserRoute: DELETE /:id - Successfully deleted user: ${req.params.id}`
    );
    res.status(200).json({
      message: "User deleted successfully",
      success: true
    });
  } catch (err) {
    logger.error(`UserRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;

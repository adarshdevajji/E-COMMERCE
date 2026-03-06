const UserRepository = require("../repository/userRepository");
const RoleRepository = require("../repository/roleRepository");
const OTPService = require("./otpService");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { BadRequestError } = require("../errors/BadRequestError");
const { NotFoundError } = require("../errors/NotFoundError");
const logger = require("../logger");
const { generateTokens } = require("../utils/tokenUtils");

async function getAllUsers(filters = {}) {
  logger.info(
    `UserService: getAllUsers - Starting to fetch users with filters: ${JSON.stringify(
      filters
    )}`
  );
  try {
    // Extract pagination parameters
    const limit = filters.limit ? parseInt(filters.limit) : 100;
    const skip = filters.skip ? parseInt(filters.skip) : 0;
    
    // Remove pagination from filters before passing to search
    const searchFilters = { ...filters };
    delete searchFilters.limit;
    delete searchFilters.skip;
    
    // Check if any search filters are provided
    const hasSearchFilters = 
      searchFilters.name || 
      searchFilters.email || 
      searchFilters.role_id || 
      searchFilters.gender || 
      searchFilters.email_verified !== undefined || 
      searchFilters.is_active !== undefined;
    
    if (hasSearchFilters) {
      // Use searchUsers with pagination
      const result = await UserRepository.searchUsers({
        ...searchFilters,
        limit,
        skip,
      });
      logger.info(
        `UserService: getAllUsers - Successfully fetched ${result.users.length} users with search filters (total: ${result.total})`
      );
      return result;
    }
    
    // Otherwise, get all users with pagination
    const result = await UserRepository.findAll(limit, skip);
    logger.info(
      `UserService: getAllUsers - Successfully fetched ${result.users.length} users (total: ${result.total})`
    );
    return result;
  } catch (error) {
    logger.error(`UserService: getAllUsers - Error: ${error.message}`, error);
    throw error;
  }
}

/**
 * Get user statistics for admin dashboard
 * @returns {Object} - User statistics
 */
async function getUserStatistics() {
  logger.info("UserService: getUserStatistics - Starting to fetch user statistics");
  try {
    const stats = await UserRepository.getUserStats();
    logger.info("UserService: getUserStatistics - Successfully fetched user statistics");
    return stats;
  } catch (error) {
    logger.error(
      `UserService: getUserStatistics - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getUserById(id) {
  logger.info(`UserService: getUserById - Fetching user with id: ${id}`);
  try {
    const user = await UserRepository.findById(id);
    if (!user) {
      logger.warn(`UserService: getUserById - User not found with id: ${id}`);
      throw new NotFoundError("User not found");
    }
    logger.info(`UserService: getUserById - Successfully fetched user: ${id}`);
    return user;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `UserService: getUserById - Error fetching user ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Generate unique username from email
 * @param {String} email - User email
 * @returns {String} - Unique username
 */
async function generateUniqueUsername(email) {
  logger.info(
    `UserService: generateUniqueUsername - Generating username from email: ${email}`
  );

  // Extract username part from email (before @)
  let baseUsername = email.split("@")[0];
  
  // Clean username: remove special characters, keep only alphanumeric and dots/underscores
  baseUsername = baseUsername.replace(/[^a-zA-Z0-9._-]/g, "");
  
  // Ensure minimum length
  if (baseUsername.length < 3) {
    baseUsername = baseUsername + "user";
  }
  
  // Ensure maximum length (MongoDB username field limit)
  if (baseUsername.length > 30) {
    baseUsername = baseUsername.substring(0, 30);
  }

  let username = baseUsername;
  let isUnique = false;
  let attempts = 0;
  const maxAttempts = 100;

  while (!isUnique && attempts < maxAttempts) {
    // Check if username exists
    const existingUser = await UserRepository.findByUsername(username);
    if (!existingUser) {
      isUnique = true;
    } else {
      attempts++;
      // Append number to make it unique
      username = `${baseUsername}${attempts}`;
      // Ensure it doesn't exceed max length
      if (username.length > 30) {
        const numLength = attempts.toString().length;
        username = baseUsername.substring(0, 30 - numLength) + attempts;
      }
      logger.info(
        `UserService: generateUniqueUsername - Username ${baseUsername} exists, trying: ${username}`
      );
    }
  }

  if (!isUnique) {
    logger.error(
      `UserService: generateUniqueUsername - Failed to generate unique username after ${maxAttempts} attempts`
    );
    // Fallback: use timestamp
    const timestamp = Date.now().toString(36);
    username = baseUsername.substring(0, 20) + timestamp;
  }

  logger.info(
    `UserService: generateUniqueUsername - Generated unique username: ${username}`
  );
  return username;
}

async function register(data) {
  logger.info(
    `UserService: register - Starting registration for email: ${
      data.email || "unknown"
    }`
  );
  try {
    // Validate all required fields (user_id and username will be auto-generated)
    const { firstname, lastname, password, email, gender } = data;
    // Username is optional - will be auto-generated from email
    const username = data.username;

    const missingFields = [];
    if (!firstname) missingFields.push("firstname");
    if (!lastname) missingFields.push("lastname");
    if (!password) missingFields.push("password");
    if (!email) missingFields.push("email");
    if (!gender) missingFields.push("gender");

    if (missingFields.length > 0) {
      logger.warn(
        `UserService: register - Missing required fields: ${missingFields.join(
          ", "
        )}`
      );
      throw new BadRequestError(
        `Missing required fields: ${missingFields.join(", ")}`
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      logger.warn(`UserService: register - Invalid email format: ${email}`);
      throw new BadRequestError("Invalid email format");
    }

    // Validate gender enum
    const validGenders = ["male", "female", "others"];
    if (!validGenders.includes(gender.toLowerCase())) {
      logger.warn(`UserService: register - Invalid gender value: ${gender}`);
      throw new BadRequestError(
        `Invalid gender. Must be one of: ${validGenders.join(", ")}`
      );
    }

    // Generate username from email if not provided
    let finalUsername = username;
    if (!finalUsername || finalUsername.trim() === "") {
      finalUsername = await generateUniqueUsername(email);
      logger.info(
        `UserService: register - Auto-generated username: ${finalUsername} from email: ${email}`
      );
    } else {
      // If username is provided, check for duplicates
      const existingUsername = await UserRepository.findByUsername(finalUsername);
      if (existingUsername) {
        logger.warn(
          `UserService: register - Username already exists: ${finalUsername}`
        );
        throw new BadRequestError("Username already exists");
      }
    }

    // Check for duplicate email
    const existingEmail = await UserRepository.findByEmail(email);
    if (existingEmail) {
      // If email exists but not verified, allow resending OTP
      if (!existingEmail.email_verified) {
        logger.info(
          `UserService: register - Email exists but not verified, resending OTP: ${email}`
        );
        // Resend OTP for existing unverified user
        await OTPService.resendOTP(existingEmail, "EMAIL_VERIFICATION");
        return {
          message: "Email already registered but not verified. OTP sent to your email.",
          user_id: existingEmail._id,
          email_verified: false,
          requires_otp_verification: true,
        };
      } else {
        logger.warn(`UserService: register - Email already exists and verified: ${email}`);
        throw new BadRequestError("Email already exists");
      }
    }

    // Generate unique user_id
    let user_id;
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!isUnique && attempts < maxAttempts) {
      // Generate user_id: USR + timestamp + random string
      const timestamp = Date.now().toString(36).toUpperCase();
      const randomStr = crypto.randomBytes(4).toString("hex").toUpperCase();
      user_id = `USR${timestamp}${randomStr}`;

      // Check if user_id already exists
      const existingUser = await UserRepository.findByUserId(user_id);
      if (!existingUser) {
        isUnique = true;
      } else {
        attempts++;
        logger.warn(
          `UserService: register - Generated user_id already exists, retrying: ${user_id}`
        );
      }
    }

    if (!isUnique) {
      logger.error(
        "UserService: register - Failed to generate unique user_id after multiple attempts"
      );
      throw new BadRequestError(
        "Failed to generate unique user ID. Please try again."
      );
    }

    logger.info(
      `UserService: register - Generated user_id: ${user_id} for user: ${finalUsername}`
    );

    // Find and assign default "user" role
    let defaultRoleId = null;
    if (!data.role_id) {
      logger.info(
        `UserService: register - Looking for default "user" role for user: ${finalUsername}`
      );
      const defaultRole = await RoleRepository.findByRoleName("user");
      if (defaultRole) {
        defaultRoleId = defaultRole._id;
        logger.info(
          `UserService: register - Found default "user" role: ${defaultRole._id} for user: ${finalUsername}`
        );
      } else {
        logger.warn(
          `UserService: register - Default "user" role not found. User will be created without role.`
        );
      }
    }

    logger.info(
      `UserService: register - Hashing password for user: ${finalUsername}`
    );
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await UserRepository.create({
      user_id,
      firstname,
      lastname,
      username: finalUsername,
      password: hashedPassword,
      email,
      gender: gender.toLowerCase(),
      email_verified: false, // Changed to false - requires OTP verification
      role_id: data.role_id || defaultRoleId, // Use provided role_id or default "user" role
      ...(data.created_by && { created_by: data.created_by }),
    });
    logger.info(
      `UserService: register - Successfully registered user: ${finalUsername} with id: ${user._id}`
    );

    // Populate role if user has one
    if (user.role_id) {
      await user.populate("role_id");
      logger.info(
        `UserService: register - Populated role for user: ${username}`
      );
    }

    // Create and send OTP
    logger.info(
      `UserService: register - Creating and sending OTP to: ${user.email}`
    );
    const otpResult = await OTPService.createAndSendOTP(user, "EMAIL_VERIFICATION");

    // Send welcome email asynchronously
    const EmailService = require("./emailService");
    EmailService.sendWelcomeEmail(user).catch(emailError => {
      logger.error(`UserService: register - Error sending welcome email: ${emailError.message}`, emailError);
    });

    // Return user data WITHOUT tokens (user needs to verify OTP first)
    const userResponse = user.toObject();
    delete userResponse.password;

    // Build response message based on email status
    let message = "Registration successful. ";
    if (otpResult.email_sent) {
      message += "Please check your email for OTP verification code.";
    } else {
      message += "OTP has been generated but email could not be sent. ";
      if (process.env.NODE_ENV === "development") {
        message += `For development: OTP is ${otpResult.otp} (expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes). Please configure SMTP for production.`;
      } else {
        message += "Please contact support or use resend OTP feature.";
      }
    }

    const response = {
      message,
      user: userResponse,
      email_verified: false,
      requires_otp_verification: true,
    };

    // Include OTP in development mode if email failed
    if (!otpResult.email_sent && process.env.NODE_ENV === "development") {
      response.otp = otpResult.otp; // Include OTP for development/testing
      response.otp_expires_at = otpResult.expires_at;
      response.email_sent = false;
      response.email_error = otpResult.email_error;
    } else {
      response.email_sent = otpResult.email_sent || false;
    }

    return response;
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `UserService: register - Validation error: ${messages.join(", ")}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `UserService: register - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `UserService: register - Error registering user: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to register user. Please check your input."
    );
  }
}

async function login(data) {
  logger.info(
    `UserService: login - Login attempt for email: ${
      data.email || "unknown"
    }`
  );
  try {
    const { email, password } = data;
    if (!email || !password) {
      logger.warn(
        "UserService: login - Missing required fields (email, password)"
      );
      throw new BadRequestError("Missing fields: email and password are required");
    }
    
    // Find user by email instead of username
    const user = await UserRepository.findByEmail(email);
  if (!user) {
      logger.warn(`UserService: login - User not found: ${email}`);
      throw new NotFoundError("User not found");
  }
    
    logger.info(
      `UserService: login - Validating password for user: ${email}`
    );
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
      logger.warn(
        `UserService: login - Invalid password for user: ${email}`
      );
      throw new BadRequestError("Invalid password");
    }

    // Check if email is verified
    if (!user.email_verified) {
      logger.warn(
        `UserService: login - Email not verified for user: ${email}`
      );
      throw new BadRequestError(
        "Email not verified. Please verify your email first. You can request a new OTP if needed."
      );
    }

    // Populate role if user has one
    if (user.role_id) {
      await user.populate("role_id");
    }

    // Generate tokens
    const tokens = generateTokens(user);
    logger.info(
      `UserService: login - Successfully logged in user: ${email}`
    );

    // Return user data with tokens (exclude password)
    const userResponse = user.toObject();
    delete userResponse.password;

    return {
      user: userResponse,
      ...tokens,
    };
  } catch (error) {
    if (error instanceof BadRequestError || error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `UserService: login - Error during login: ${error.message}`,
      error
    );
    throw error;
  }
}

async function updateUser(id, data) {
  logger.info(`UserService: updateUser - Starting update for user id: ${id}`);
  try {
    // Don't allow password updates through this endpoint
    const { password, ...updateData } = data;
    if (password) {
      logger.warn(
        `UserService: updateUser - Password update attempted for user: ${id} (ignored)`
      );
    }

    // Validate gender if provided
    if (updateData.gender) {
      const validGenders = ["male", "female", "others"];
      if (!validGenders.includes(updateData.gender.toLowerCase())) {
        logger.warn(
          `UserService: updateUser - Invalid gender value: ${updateData.gender}`
        );
        throw new BadRequestError(
          `Invalid gender. Must be one of: ${validGenders.join(", ")}`
        );
      }
      updateData.gender = updateData.gender.toLowerCase();
    }

    // Check for duplicate email if email is being updated
    if (updateData.email) {
      const existingEmail = await UserRepository.findByEmail(updateData.email);
      if (existingEmail && existingEmail._id.toString() !== id) {
        logger.warn(
          `UserService: updateUser - Email already exists: ${updateData.email}`
        );
        throw new BadRequestError("Email already exists");
      }
    }

    // Check for duplicate username if username is being updated
    if (updateData.username) {
      const existingUsername = await UserRepository.findByUsername(
        updateData.username
      );
      if (existingUsername && existingUsername._id.toString() !== id) {
        logger.warn(
          `UserService: updateUser - Username already exists: ${updateData.username}`
        );
        throw new BadRequestError("Username already exists");
      }
    }

    // Validate role_id if being updated
    if (updateData.role_id) {
      logger.info(
        `UserService: updateUser - Validating role_id: ${updateData.role_id}`
      );
      const role = await RoleRepository.findById(updateData.role_id);
      if (!role) {
        logger.warn(
          `UserService: updateUser - Role not found: ${updateData.role_id}`
        );
        throw new BadRequestError("Invalid role_id. Role not found.");
      }
      if (!role.is_active) {
        logger.warn(
          `UserService: updateUser - Role is inactive: ${updateData.role_id}`
        );
        throw new BadRequestError("Cannot assign inactive role.");
      }
      logger.info(
        `UserService: updateUser - Role validated: ${role.role_name}`
      );
    }

    // Get old user data to check for status changes
    const oldUser = await UserRepository.findById(id);
    const oldIsActive = oldUser?.is_active;
    
    const user = await UserRepository.update(id, updateData);
    if (!user) {
      logger.warn(`UserService: updateUser - User not found for update: ${id}`);
      throw new NotFoundError("User not found");
    }
    
    // Send account status change email if is_active changed
    if (updateData.is_active !== undefined && oldIsActive !== undefined && oldIsActive !== updateData.is_active) {
      const EmailService = require("./emailService");
      EmailService.sendAccountStatusChange(user, updateData.is_active).catch(emailError => {
        logger.error(`UserService: updateUser - Error sending account status change email: ${emailError.message}`, emailError);
      });
    }
    
    logger.info(`UserService: updateUser - Successfully updated user: ${id}`);
    return user;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `UserService: updateUser - Validation error: ${messages.join(", ")}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `UserService: updateUser - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `UserService: updateUser - Error updating user ${id}: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to update user. Please check your input."
    );
  }
}

async function deleteUser(id) {
  logger.info(`UserService: deleteUser - Starting deletion for user id: ${id}`);
  try {
    const result = await UserRepository.delete(id);
    if (!result) {
      logger.warn(
        `UserService: deleteUser - User not found for deletion: ${id}`
      );
      throw new NotFoundError("User not found");
    }
    logger.info(`UserService: deleteUser - Successfully deleted user: ${id}`);
    return result;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `UserService: deleteUser - Error deleting user ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getMe(id) {
  logger.info(`UserService: getMe - Fetching profile for user id: ${id}`);
  try {
  const user = await UserRepository.findById(id);
  if (!user) {
      logger.warn(`UserService: getMe - User not found for profile: ${id}`);
      throw new NotFoundError("User not found");
    }

    // Ensure role is populated if user has a role
    if (user.role_id) {
      // Check if it's already populated (has role_name property) or just an ObjectId
      if (typeof user.role_id === "object" && user.role_id.role_name) {
        // Role is already populated
        logger.info(
          `UserService: getMe - Role already populated for user: ${id}`
        );
      } else {
        // Role needs to be populated (it's just an ObjectId)
        await user.populate("role_id");
        logger.info(`UserService: getMe - Populated role for user: ${id}`);
      }
    }

    logger.info(
      `UserService: getMe - Successfully fetched profile for user: ${id}`
    );

    // Return full user details (exclude password)
    const userResponse = user.toObject();
    delete userResponse.password;

    return userResponse;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `UserService: getMe - Error fetching profile for user ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Verify OTP and activate user account
 * @param {Object} data - { user_id, otp }
 * @returns {Object} - User data with tokens
 */
async function verifyOTPAndActivate(data) {
  logger.info(
    `UserService: verifyOTPAndActivate - Verifying OTP for user: ${data.user_id}`
  );
  try {
    const { user_id, otp } = data;

    if (!user_id || !otp) {
      throw new BadRequestError("Missing required fields: user_id and otp");
    }

    // Verify OTP
    const verifiedOTP = await OTPService.verifyOTP(
      user_id,
      otp,
      "EMAIL_VERIFICATION"
    );

    // Get user
    const user = await UserRepository.findById(user_id);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    // Update user email_verified status
    const updatedUser = await UserRepository.update(user_id, {
      email_verified: true,
    });

    // Populate role if user has one
    if (updatedUser.role_id) {
      await updatedUser.populate("role_id");
    }

    // Generate tokens
    const tokens = generateTokens(updatedUser);
    logger.info(
      `UserService: verifyOTPAndActivate - Successfully verified and activated user: ${user_id}`
    );

    // Return user data with tokens (exclude password)
    const userResponse = updatedUser.toObject();
    delete userResponse.password;

    return {
      message: "Email verified successfully. Account activated.",
      user: userResponse,
      ...tokens,
    };
  } catch (error) {
    if (
      error instanceof BadRequestError ||
      error instanceof NotFoundError
    ) {
      throw error;
    }
    logger.error(
      `UserService: verifyOTPAndActivate - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Resend OTP to user
 * @param {Object} data - { email }
 * @returns {Object} - Success message
 */
async function resendOTP(data) {
  logger.info(
    `UserService: resendOTP - Resending OTP for email: ${data.email}`
  );
  try {
    const { email } = data;

    if (!email) {
      throw new BadRequestError("Missing required field: email");
    }

    // Find user by email
    const user = await UserRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    // Check if already verified
    if (user.email_verified) {
      throw new BadRequestError("Email is already verified");
    }

    // Resend OTP
    const otpResult = await OTPService.resendOTP(user, "EMAIL_VERIFICATION");

    logger.info(
      `UserService: resendOTP - OTP resend processed for: ${email}`
    );

    // Build response message based on email status
    let message = "OTP has been generated. ";
    if (otpResult.email_sent) {
      message += "Please check your email inbox.";
    } else {
      message += "Email could not be sent. ";
      if (process.env.NODE_ENV === "development") {
        message += `For development: OTP is ${otpResult.otp} (expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes).`;
      } else {
        message += "Please contact support.";
      }
    }

    const response = {
      message,
      user_id: user._id,
      email_sent: otpResult.email_sent || false,
    };

    // Include OTP in development mode if email failed
    if (!otpResult.email_sent && process.env.NODE_ENV === "development") {
      response.otp = otpResult.otp;
      response.otp_expires_at = otpResult.expires_at;
      response.email_error = otpResult.email_error;
    }

    return response;
  } catch (error) {
    if (
      error instanceof BadRequestError ||
      error instanceof NotFoundError
    ) {
      throw error;
    }
    logger.error(
      `UserService: resendOTP - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  register,
  login,
  updateUser,
  deleteUser,
  getMe,
  verifyOTPAndActivate,
  resendOTP,
  getUserStatistics,
};

const jwt = require("jsonwebtoken");
const logger = require("../logger");

/**
 * Generate access token with user information
 * @param {Object} user - User object containing user details
 * @returns {String} Access token
 */
function generateAccessToken(user) {
  logger.info(
    `TokenUtils: generateAccessToken - Generating access token for user: ${
      user._id || user.id
    }`
  );

  const payload = {
    id: user._id || user.id,
    user_id: user.user_id,
    username: user.username,
    email: user.email,
    firstname: user.firstname,
    lastname: user.lastname,
    gender: user.gender,
    email_verified: user.email_verified,
    is_active: user.is_active,
    role_id: user.role_id,
  };

  const accessTokenExpiry = process.env.ACCESS_TOKEN_EXPIRY || "15m";

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: accessTokenExpiry,
  });

  logger.info(
    `TokenUtils: generateAccessToken - Successfully generated access token for user: ${
      user._id || user.id
    }`
  );
  return token;
}

/**
 * Generate refresh token
 * @param {Object} user - User object containing user id
 * @returns {String} Refresh token
 */
function generateRefreshToken(user) {
  logger.info(
    `TokenUtils: generateRefreshToken - Generating refresh token for user: ${
      user._id || user.id
    }`
  );

  const payload = {
    id: user._id || user.id,
    user_id: user.user_id,
    type: "refresh",
  };

  const refreshTokenExpiry = process.env.REFRESH_TOKEN_EXPIRY || "7d";

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: refreshTokenExpiry,
  });

  logger.info(
    `TokenUtils: generateRefreshToken - Successfully generated refresh token for user: ${
      user._id || user.id
    }`
  );
  return token;
}

/**
 * Generate both access and refresh tokens
 * @param {Object} user - User object containing user details
 * @returns {Object} Object containing accessToken and refreshToken
 */
function generateTokens(user) {
  logger.info(
    `TokenUtils: generateTokens - Generating tokens for user: ${
      user._id || user.id
    }`
  );

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  logger.info(
    `TokenUtils: generateTokens - Successfully generated both tokens for user: ${
      user._id || user.id
    }`
  );

  return {
    accessToken,
    refreshToken,
  };
}

/**
 * Verify and decode access token
 * @param {String} token - Access token to verify
 * @returns {Object} Decoded token payload
 */
function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Ensure it's not a refresh token
    if (decoded.type === "refresh") {
      throw new Error("Invalid token type");
    }

    return decoded;
  } catch (error) {
    logger.error(
      `TokenUtils: verifyAccessToken - Token verification failed: ${error.message}`
    );
    throw error;
  }
}

/**
 * Verify and decode refresh token
 * @param {String} token - Refresh token to verify
 * @returns {Object} Decoded token payload
 */
function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Ensure it's a refresh token
    if (decoded.type !== "refresh") {
      throw new Error("Invalid token type");
    }

    return decoded;
  } catch (error) {
    logger.error(
      `TokenUtils: verifyRefreshToken - Token verification failed: ${error.message}`
    );
    throw error;
  }
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateTokens,
  verifyAccessToken,
  verifyRefreshToken,
};

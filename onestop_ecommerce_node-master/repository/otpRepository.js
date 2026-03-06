const OTP = require("../models/OTP");
const logger = require("../logger");

/**
 * Find active OTP for a user
 * @param {String} userId - User ID
 * @param {String} purpose - OTP purpose (default: EMAIL_VERIFICATION)
 * @returns {Object|null} - OTP document or null
 */
async function findActiveOTPByUserId(userId, purpose = "EMAIL_VERIFICATION") {
  logger.info(
    `OTPRepository: findActiveOTPByUserId - Finding active OTP for user: ${userId}, purpose: ${purpose}`
  );
  try {
    const otp = await OTP.findOne({
      user_id: userId,
      purpose,
      verified: false,
      expires_at: { $gt: new Date() }, // Not expired
    }).sort({ created_date: -1 }); // Get most recent

    if (otp) {
      logger.info(
        `OTPRepository: findActiveOTPByUserId - Found active OTP for user: ${userId}`
      );
    } else {
      logger.info(
        `OTPRepository: findActiveOTPByUserId - No active OTP found for user: ${userId}`
      );
    }
    return otp;
  } catch (error) {
    logger.error(
      `OTPRepository: findActiveOTPByUserId - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Find active OTP by email
 * @param {String} email - User email
 * @param {String} purpose - OTP purpose (default: EMAIL_VERIFICATION)
 * @returns {Object|null} - OTP document or null
 */
async function findActiveOTPByEmail(email, purpose = "EMAIL_VERIFICATION") {
  logger.info(
    `OTPRepository: findActiveOTPByEmail - Finding active OTP for email: ${email}, purpose: ${purpose}`
  );
  try {
    const otp = await OTP.findOne({
      email,
      purpose,
      verified: false,
      expires_at: { $gt: new Date() }, // Not expired
    }).sort({ created_date: -1 }); // Get most recent

    if (otp) {
      logger.info(
        `OTPRepository: findActiveOTPByEmail - Found active OTP for email: ${email}`
      );
    } else {
      logger.info(
        `OTPRepository: findActiveOTPByEmail - No active OTP found for email: ${email}`
      );
    }
    return otp;
  } catch (error) {
    logger.error(
      `OTPRepository: findActiveOTPByEmail - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Find OTP by ID
 * @param {String} otpId - OTP document ID
 * @returns {Object|null} - OTP document or null
 */
async function findById(otpId) {
  logger.info(
    `OTPRepository: findById - Finding OTP with id: ${otpId}`
  );
  try {
    const otp = await OTP.findById(otpId).populate("user_id");
    if (otp) {
      logger.info(
        `OTPRepository: findById - Found OTP with id: ${otpId}`
      );
    } else {
      logger.info(
        `OTPRepository: findById - OTP not found with id: ${otpId}`
      );
    }
    return otp;
  } catch (error) {
    logger.error(
      `OTPRepository: findById - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Create new OTP
 * @param {Object} data - OTP data
 * @returns {Object} - Created OTP document
 */
async function create(data) {
  logger.info(
    `OTPRepository: create - Creating OTP for user: ${data.user_id}, email: ${data.email}`
  );
  try {
    // Invalidate all previous unverified OTPs for this user and purpose
    await OTP.updateMany(
      {
        user_id: data.user_id,
        purpose: data.purpose,
        verified: false,
      },
      {
        $set: { verified: true }, // Mark as "used" (even though not verified, prevents reuse)
      }
    );

    const otp = new OTP(data);
    const savedOTP = await otp.save();
    await savedOTP.populate("user_id");
    logger.info(
      `OTPRepository: create - Successfully created OTP: ${savedOTP._id}`
    );
    return savedOTP;
  } catch (error) {
    logger.error(
      `OTPRepository: create - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Verify OTP
 * @param {String} otpId - OTP document ID
 * @returns {Object|null} - Updated OTP document or null
 */
async function verifyOTP(otpId) {
  logger.info(
    `OTPRepository: verifyOTP - Verifying OTP with id: ${otpId}`
  );
  try {
    const otp = await OTP.findByIdAndUpdate(
      otpId,
      {
        verified: true,
        verified_at: new Date(),
      },
      { new: true }
    ).populate("user_id");

    if (otp) {
      logger.info(
        `OTPRepository: verifyOTP - Successfully verified OTP: ${otpId}`
      );
    } else {
      logger.warn(
        `OTPRepository: verifyOTP - OTP not found for verification: ${otpId}`
      );
    }
    return otp;
  } catch (error) {
    logger.error(
      `OTPRepository: verifyOTP - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Increment OTP attempt count
 * @param {String} otpId - OTP document ID
 * @returns {Object|null} - Updated OTP document or null
 */
async function incrementAttempts(otpId) {
  logger.info(
    `OTPRepository: incrementAttempts - Incrementing attempts for OTP: ${otpId}`
  );
  try {
    const otp = await OTP.findByIdAndUpdate(
      otpId,
      {
        $inc: { attempts: 1 },
      },
      { new: true }
    );

    if (otp) {
      logger.info(
        `OTPRepository: incrementAttempts - Updated attempts to ${otp.attempts} for OTP: ${otpId}`
      );
    }
    return otp;
  } catch (error) {
    logger.error(
      `OTPRepository: incrementAttempts - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Delete expired OTPs (cleanup)
 * @returns {Number} - Number of deleted OTPs
 */
async function deleteExpiredOTPs() {
  logger.info("OTPRepository: deleteExpiredOTPs - Deleting expired OTPs");
  try {
    const result = await OTP.deleteMany({
      expires_at: { $lt: new Date() },
      verified: false,
    });
    logger.info(
      `OTPRepository: deleteExpiredOTPs - Deleted ${result.deletedCount} expired OTPs`
    );
    return result.deletedCount;
  } catch (error) {
    logger.error(
      `OTPRepository: deleteExpiredOTPs - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findActiveOTPByUserId,
  findActiveOTPByEmail,
  findById,
  create,
  verifyOTP,
  incrementAttempts,
  deleteExpiredOTPs,
};


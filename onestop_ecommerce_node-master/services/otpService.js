const crypto = require("crypto");
const OTPRepository = require("../repository/otpRepository");
const EmailService = require("./emailService");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || "10");
const OTP_LENGTH = 6;

/**
 * Generate a random 6-digit OTP
 * @returns {String} - 6-digit OTP code
 */
function generateOTP() {
  // Generate random number between 100000 and 999999
  const otp = crypto.randomInt(100000, 999999).toString();
  logger.info(`OTPService: generateOTP - Generated OTP: ${otp}`);
  return otp;
}

/**
 * Create and send OTP to user
 * @param {Object} user - User object
 * @param {String} purpose - OTP purpose (default: EMAIL_VERIFICATION)
 * @returns {Object} - Created OTP document
 */
async function createAndSendOTP(user, purpose = "EMAIL_VERIFICATION") {
  logger.info(
    `OTPService: createAndSendOTP - Creating OTP for user: ${user._id}, email: ${user.email}`
  );

  try {
    // Generate OTP
    const otp = generateOTP();

    // Calculate expiry time
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + OTP_EXPIRY_MINUTES);

    // Create OTP record
    const otpRecord = await OTPRepository.create({
      user_id: user._id,
      email: user.email,
      otp,
      purpose,
      expires_at: expiresAt,
      attempts: 0,
      max_attempts: 3,
      verified: false,
    });

    logger.info(
      `OTPService: createAndSendOTP - Created OTP record: ${otpRecord._id}`
    );

    // Send OTP email
    let emailResult = null;
    try {
      if (purpose === "EMAIL_VERIFICATION") {
        emailResult = await EmailService.sendOTPEmail(user, otp, OTP_EXPIRY_MINUTES);
      } else {
        // For other purposes, use generic email sending
        emailResult = await EmailService.sendEmail({
          to: user.email,
          subject: "Your Verification Code",
          html: `<p>Your verification code is: <strong>${otp}</strong></p><p>This code will expire in ${OTP_EXPIRY_MINUTES} minutes.</p>`,
          template_name: "generic",
          purpose,
          user_id: user._id,
          metadata: { otp, expiry_minutes: OTP_EXPIRY_MINUTES },
        });
      }
      
      if (emailResult && emailResult.success) {
        logger.info(
          `OTPService: createAndSendOTP - OTP email sent successfully to: ${user.email}`
        );
      } else {
        logger.warn(
          `OTPService: createAndSendOTP - OTP email failed to send to: ${user.email}. OTP is still created and can be verified. Error: ${emailResult?.error || emailResult?.message || "Unknown error"}`
        );
      }
    } catch (emailError) {
      logger.error(
        `OTPService: createAndSendOTP - Failed to send OTP email: ${emailError.message}`,
        emailError
      );
      // Don't throw error - OTP is created, email failure is logged
    }

    // Return OTP record with email status
    const result = otpRecord.toObject();
    result.email_sent = emailResult?.success || false;
    if (!result.email_sent && emailResult) {
      result.email_error = emailResult.error || emailResult.message;
    }
    
    return result;
  } catch (error) {
    logger.error(
      `OTPService: createAndSendOTP - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Verify OTP code
 * @param {String} userId - User ID
 * @param {String} otpCode - OTP code to verify
 * @param {String} purpose - OTP purpose (default: EMAIL_VERIFICATION)
 * @returns {Object} - Verified OTP document
 */
async function verifyOTP(userId, otpCode, purpose = "EMAIL_VERIFICATION") {
  logger.info(
    `OTPService: verifyOTP - Verifying OTP for user: ${userId}, purpose: ${purpose}`
  );

  try {
    // Find active OTP for user
    const otpRecord = await OTPRepository.findActiveOTPByUserId(
      userId,
      purpose
    );

    if (!otpRecord) {
      logger.warn(
        `OTPService: verifyOTP - No active OTP found for user: ${userId}`
      );
      throw new BadRequestError(
        "No active OTP found. Please request a new OTP."
      );
    }

    // Check if OTP is expired
    if (new Date() > otpRecord.expires_at) {
      logger.warn(`OTPService: verifyOTP - OTP expired for user: ${userId}`);
      throw new BadRequestError("OTP has expired. Please request a new OTP.");
    }

    // Check if max attempts exceeded
    if (otpRecord.attempts >= otpRecord.max_attempts) {
      logger.warn(
        `OTPService: verifyOTP - Max attempts exceeded for user: ${userId}`
      );
      throw new BadRequestError(
        "Maximum verification attempts exceeded. Please request a new OTP."
      );
    }

    // Check if already verified
    if (otpRecord.verified) {
      logger.warn(
        `OTPService: verifyOTP - OTP already verified for user: ${userId}`
      );
      throw new BadRequestError("This OTP has already been used.");
    }

    // Verify OTP code
    if (otpRecord.otp !== otpCode) {
      // Increment attempt count
      await OTPRepository.incrementAttempts(otpRecord._id);
      logger.warn(
        `OTPService: verifyOTP - Invalid OTP code for user: ${userId}`
      );
      throw new BadRequestError("Invalid OTP code. Please try again.");
    }

    // Mark OTP as verified
    const verifiedOTP = await OTPRepository.verifyOTP(otpRecord._id);
    logger.info(
      `OTPService: verifyOTP - Successfully verified OTP for user: ${userId}`
    );

    return verifiedOTP;
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw error;
    }
    logger.error(`OTPService: verifyOTP - Error: ${error.message}`, error);
    throw error;
  }
}

/**
 * Resend OTP to user
 * @param {Object} user - User object
 * @param {String} purpose - OTP purpose (default: EMAIL_VERIFICATION)
 * @returns {Object} - New OTP document
 */
async function resendOTP(user, purpose = "EMAIL_VERIFICATION") {
  logger.info(
    `OTPService: resendOTP - Resending OTP for user: ${user._id}, email: ${user.email}`
  );

  try {
    // Create and send new OTP
    const otpRecord = await createAndSendOTP(user, purpose);

    // If it's a resend for email verification, use resend template
    let emailResult = null;
    if (purpose === "EMAIL_VERIFICATION") {
      emailResult = await EmailService.sendResendOTPEmail(
        user,
        otpRecord.otp,
        OTP_EXPIRY_MINUTES
      );
      
      if (emailResult && emailResult.success) {
        logger.info(
          `OTPService: resendOTP - Resend OTP email sent successfully to: ${user.email}`
        );
      } else {
        logger.warn(
          `OTPService: resendOTP - Resend OTP email failed to send to: ${user.email}. OTP is still created. Error: ${emailResult?.error || emailResult?.message || "Unknown error"}`
        );
      }
    }

    // Return OTP record with email status
    const result = otpRecord.toObject ? otpRecord.toObject() : otpRecord;
    result.email_sent = emailResult?.success || false;
    if (!result.email_sent && emailResult) {
      result.email_error = emailResult.error || emailResult.message;
    }

    return result;
  } catch (error) {
    logger.error(`OTPService: resendOTP - Error: ${error.message}`, error);
    throw error;
  }
}

module.exports = {
  generateOTP,
  createAndSendOTP,
  verifyOTP,
  resendOTP,
};


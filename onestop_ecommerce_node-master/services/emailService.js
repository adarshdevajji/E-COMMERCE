const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");
const EmailLog = require("../models/EmailLog");
const logger = require("../logger");

// Email transporter configuration
let transporter = null;

/**
 * Initialize email transporter
 * Reads SMTP configuration from environment variables
 */
function initializeTransporter() {
  if (transporter) {
    return transporter;
  }

  const smtpConfig = {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_SECURE === "true", // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  };

  // If no SMTP credentials, use a test account (for development)
  if (!smtpConfig.auth.user || !smtpConfig.auth.pass) {
    logger.warn(
      "EmailService: SMTP credentials not configured. Email sending will be disabled."
    );
    return null;
  }

  transporter = nodemailer.createTransport(smtpConfig);

  // Verify connection
  transporter.verify((error, success) => {
    if (error) {
      logger.error(`EmailService: SMTP connection failed: ${error.message}`);
    } else {
      logger.info("EmailService: SMTP connection verified successfully");
    }
  });

  return transporter;
}

/**
 * Load email template from file
 * @param {String} templateName - Name of the template file (without .html)
 * @param {Object} variables - Variables to replace in template
 * @returns {String} - HTML content
 */
function loadTemplate(templateName, variables = {}) {
  try {
    const templatePath = path.join(
      __dirname,
      "..",
      "emailTemplates",
      `${templateName}.html`
    );
    let html = fs.readFileSync(templatePath, "utf8");

    // Replace variables in template
    Object.keys(variables).forEach((key) => {
      const regex = new RegExp(`{{${key}}}`, "g");
      html = html.replace(regex, variables[key]);
    });

    // Replace current year
    html = html.replace(/{{current_year}}/g, new Date().getFullYear());

    return html;
  } catch (error) {
    logger.error(
      `EmailService: Error loading template ${templateName}: ${error.message}`
    );
    throw new Error(`Failed to load email template: ${templateName}`);
  }
}

/**
 * Send email and log it
 * @param {Object} options - Email options
 * @param {String} options.to - Recipient email
 * @param {String} options.subject - Email subject
 * @param {String} options.html - HTML content
 * @param {String} options.template_name - Template name (for logging)
 * @param {String} options.purpose - Purpose of email
 * @param {Object} options.user_id - User ID (optional)
 * @param {Object} options.metadata - Additional metadata (optional)
 * @returns {Promise<Object>} - Email send result
 */
async function sendEmail(options) {
  const {
    to,
    subject,
    html,
    template_name,
    purpose = "OTHER",
    user_id = null,
    metadata = {},
  } = options;

  logger.info(`EmailService: sendEmail - Preparing to send email to: ${to}`);

  // Create email log entry
  const emailLog = new EmailLog({
    user_id,
    email: to,
    subject,
    template_name,
    purpose,
    status: "PENDING",
    email_body: html,
    metadata,
  });

  try {
    await emailLog.save();
    logger.info(
      `EmailService: sendEmail - Created email log entry: ${emailLog._id}`
    );
  } catch (error) {
    logger.error(
      `EmailService: sendEmail - Failed to create email log: ${error.message}`
    );
  }

  const mailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@onestop.com",
    to,
    subject,
    html,
  };

  try {
    const emailTransporter = initializeTransporter();

    if (!emailTransporter) {
      logger.warn(
        "EmailService: sendEmail - Email transporter not configured. Skipping email send."
      );
      // Update log as failed
      if (emailLog._id) {
        await EmailLog.findByIdAndUpdate(emailLog._id, {
          status: "FAILED",
          error_message: "SMTP not configured",
        });
      }
      return {
        success: false,
        message: "Email service not configured",
        emailLogId: emailLog._id,
      };
    }

    const info = await emailTransporter.sendMail(mailOptions);

    // Update log as sent
    if (emailLog._id) {
      await EmailLog.findByIdAndUpdate(emailLog._id, {
        status: "SENT",
        sent_at: new Date(),
      });
    }

    logger.info(
      `EmailService: sendEmail - Email sent successfully to: ${to}, messageId: ${info.messageId}`
    );

    return {
      success: true,
      messageId: info.messageId,
      emailLogId: emailLog._id,
    };
  } catch (error) {
    logger.error(
      `EmailService: sendEmail - Failed to send email to ${to}: ${error.message}`,
      error
    );

    // Update log as failed
    if (emailLog._id) {
      let errorMessage = error.message;
      
      // Provide user-friendly error messages
      if (errorMessage.includes("BadCredentials") || errorMessage.includes("Username and Password not accepted")) {
        errorMessage = "SMTP authentication failed. Please check SMTP_USER and SMTP_PASSWORD in .env file. For Gmail, use App Password, not regular password.";
      } else if (errorMessage.includes("ECONNREFUSED") || errorMessage.includes("ETIMEDOUT")) {
        errorMessage = "SMTP connection failed. Please check SMTP_HOST and SMTP_PORT settings.";
      }
      
      await EmailLog.findByIdAndUpdate(emailLog._id, {
        status: "FAILED",
        error_message: errorMessage,
      });
    }

    // Return error result instead of throwing (for graceful handling)
    return {
      success: false,
      message: "Failed to send email",
      error: error.message,
      emailLogId: emailLog._id,
    };
  }
}

/**
 * Send OTP email for email verification
 * @param {Object} user - User object
 * @param {String} otp - OTP code
 * @param {Number} expiryMinutes - OTP expiry in minutes
 * @returns {Promise<Object>} - Email send result
 */
async function sendOTPEmail(user, otp, expiryMinutes = 10) {
  logger.info(
    `EmailService: sendOTPEmail - Sending OTP email to: ${user.email}`
  );

  try {
    const html = loadTemplate("emailVerification", {
      firstname: user.firstname,
      otp: otp,
      expiry_minutes: expiryMinutes,
    });

    const result = await sendEmail({
      to: user.email,
      subject: "Verify Your Email Address - OneStop Ecommerce",
      html,
      template_name: "emailVerification",
      purpose: "EMAIL_VERIFICATION",
      user_id: user._id,
      metadata: {
        otp: otp,
        expiry_minutes: expiryMinutes,
      },
    });

    return result;
  } catch (error) {
    logger.error(
      `EmailService: sendOTPEmail - Error: ${error.message}`,
      error
    );
    // Return error result instead of throwing
    return {
      success: false,
      message: "Failed to send OTP email",
      error: error.message,
    };
  }
}

/**
 * Send resend OTP email
 * @param {Object} user - User object
 * @param {String} otp - New OTP code
 * @param {Number} expiryMinutes - OTP expiry in minutes
 * @returns {Promise<Object>} - Email send result
 */
async function sendResendOTPEmail(user, otp, expiryMinutes = 10) {
  logger.info(
    `EmailService: sendResendOTPEmail - Sending resend OTP email to: ${user.email}`
  );

  try {
    const html = loadTemplate("otpResend", {
      firstname: user.firstname,
      otp: otp,
      expiry_minutes: expiryMinutes,
    });

    const result = await sendEmail({
      to: user.email,
      subject: "New Verification Code - OneStop Ecommerce",
      html,
      template_name: "otpResend",
      purpose: "EMAIL_VERIFICATION",
      user_id: user._id,
      metadata: {
        otp: otp,
        expiry_minutes: expiryMinutes,
        is_resend: true,
      },
    });

    return result;
  } catch (error) {
    logger.error(
      `EmailService: sendResendOTPEmail - Error: ${error.message}`,
      error
    );
    // Return error result instead of throwing
    return {
      success: false,
      message: "Failed to send resend OTP email",
      error: error.message,
    };
  }
}

/**
 * Send price change notification email to multiple users (BCC)
 * @param {Array} users - Array of user objects with email addresses
 * @param {Object} product - Product object
 * @param {Number} oldPrice - Old price
 * @param {Number} newPrice - New price
 * @returns {Promise<Object>} - Email send result
 */
async function sendPriceChangeNotification(users, product, oldPrice, newPrice) {
  logger.info(
    `EmailService: sendPriceChangeNotification - Sending price change notification for product ${product._id} to ${users.length} users`
  );

  if (!users || users.length === 0) {
    logger.info(
      "EmailService: sendPriceChangeNotification - No users to notify"
    );
    return {
      success: true,
      message: "No users to notify",
      usersNotified: 0,
    };
  }

  try {
    // Calculate savings
    const savings = oldPrice - newPrice;
    const savingsText = savings > 0 ? savings.toFixed(2) : "0";

    // Get base URL from environment variable
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const productUrl = `${baseUrl}/product/${product._id}`;
    const cartUrl = `${baseUrl}/cart`;

    // Prepare savings badge HTML
    const savingsBadge = savings > 0 
      ? `<div class="savings-badge">💰 You Save ₹${savingsText}!</div>`
      : "";

    // Prepare category info HTML
    const categoryInfo = product.category_id?.category_name
      ? `<div class="detail-row">
          <span class="detail-label">Category:</span>
          <span class="detail-value">${product.category_id.category_name}</span>
        </div>`
      : "";

    // Prepare template variables
    const templateVariables = {
      old_price: oldPrice.toFixed(2),
      new_price: newPrice.toFixed(2),
      savings: savingsText,
      savings_badge: savingsBadge,
      product_name: product.name || "Product",
      product_id: product.product_id || product._id.toString(),
      category_name: product.category_id?.category_name || "",
      category_info: categoryInfo,
      product_url: productUrl,
      cart_url: cartUrl,
    };

    // Load email template
    const html = loadTemplate("priceChangeNotification", templateVariables);

    // Filter valid users with email addresses
    const validUsers = users.filter((user) => user.email && user.email.trim() !== "" && user._id);

    if (validUsers.length === 0) {
      logger.warn(
        "EmailService: sendPriceChangeNotification - No valid email addresses found"
      );
      return {
        success: false,
        message: "No valid email addresses found",
        usersNotified: 0,
      };
    }

    const emailTransporter = initializeTransporter();

    if (!emailTransporter) {
      logger.warn(
        "EmailService: sendPriceChangeNotification - Email transporter not configured. Skipping email send."
      );
      return {
        success: false,
        message: "Email service not configured",
        usersNotified: 0,
      };
    }

    // Send individual emails to each user (privacy protection)
    // This ensures each user only sees their own email address
    let successCount = 0;
    let failureCount = 0;
    const subject = `Price Reduced! ${product.name} - Save ₹${savingsText}`;

    for (const user of validUsers) {
      try {
        const mailOptions = {
          from: process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@onestop.com",
          to: user.email, // Individual email - no BCC
          subject: subject,
          html,
        };

        const info = await emailTransporter.sendMail(mailOptions);

        // Log email for this user
        try {
          const emailLog = new EmailLog({
            user_id: user._id,
            email: user.email,
            subject: subject,
            template_name: "priceChangeNotification",
            purpose: "PRICE_CHANGE_NOTIFICATION",
            status: "SENT",
            email_body: html,
            sent_at: new Date(),
            metadata: {
              product_id: product._id.toString(),
              old_price: oldPrice,
              new_price: newPrice,
              savings: savings,
              messageId: info.messageId,
            },
          });
          await emailLog.save();
        } catch (logError) {
          logger.error(
            `EmailService: sendPriceChangeNotification - Failed to log email for user ${user._id}: ${logError.message}`
          );
        }

        successCount++;
      } catch (error) {
        logger.error(
          `EmailService: sendPriceChangeNotification - Failed to send email to ${user.email}: ${error.message}`
        );
        failureCount++;

        // Log failed email
        try {
          const emailLog = new EmailLog({
            user_id: user._id,
            email: user.email,
            subject: subject,
            template_name: "priceChangeNotification",
            purpose: "PRICE_CHANGE_NOTIFICATION",
            status: "FAILED",
            error_message: error.message,
            email_body: html,
            metadata: {
              product_id: product._id.toString(),
              old_price: oldPrice,
              new_price: newPrice,
              savings: savings,
            },
          });
          await emailLog.save();
        } catch (logError) {
          logger.error(
            `EmailService: sendPriceChangeNotification - Failed to log failed email for user ${user._id}: ${logError.message}`
          );
        }
      }
    }

    logger.info(
      `EmailService: sendPriceChangeNotification - Price change notification sent to ${successCount} users (${failureCount} failed)`
    );

    return {
      success: successCount > 0,
      message: `Sent to ${successCount} users, ${failureCount} failed`,
      usersNotified: successCount,
      usersFailed: failureCount,
    };
  } catch (error) {
    logger.error(
      `EmailService: sendPriceChangeNotification - Error: ${error.message}`,
      error
    );
    return {
      success: false,
      message: "Failed to send price change notification",
      error: error.message,
      usersNotified: 0,
    };
  }
}

/**
 * Format order items for email template
 */
function formatOrderItems(orderItems) {
  if (!orderItems || orderItems.length === 0) return "";
  
  let itemsHtml = "";
  orderItems.forEach((item) => {
    const productName = item.product_name || item.product_id?.name || "Product";
    const quantity = item.quantity || 1;
    const price = item.price || 0;
    const size = item.size ? `Size: ${item.size}` : "";
    const color = item.color ? `Color: ${item.color}` : "";
    const details = [size, color].filter(Boolean).join(", ");
    
    itemsHtml += `
      <div class="item-row">
        <div class="item-info">
          <div class="item-name">${productName}</div>
          ${details ? `<div class="item-details">${details} • Qty: ${quantity}</div>` : `<div class="item-details">Qty: ${quantity}</div>`}
        </div>
        <div class="item-price">₹${(price * quantity).toFixed(2)}</div>
      </div>
    `;
  });
  return itemsHtml;
}

/**
 * Format rental items for email template
 */
function formatRentalItems(rentalItems) {
  if (!rentalItems || rentalItems.length === 0) return "";
  
  let itemsHtml = "";
  rentalItems.forEach((item) => {
    const productName = item.product_id?.name || "Product";
    const quantity = item.quantity || 1;
    const rentalPrice = item.rental_price || 0;
    const securityDeposit = item.security_deposit || 0;
    const size = item.size ? `Size: ${item.size}` : "";
    const color = item.color ? `Color: ${item.color}` : "";
    const details = [size, color].filter(Boolean).join(", ");
    
    itemsHtml += `
      <div class="item-row">
        <div class="item-name">${productName}</div>
        ${details ? `<div class="item-details">${details} • Qty: ${quantity}</div>` : `<div class="item-details">Qty: ${quantity}</div>`}
        <div class="item-details" style="margin-top: 5px;">Rental: ₹${rentalPrice.toFixed(2)} • Deposit: ₹${securityDeposit.toFixed(2)}</div>
      </div>
    `;
  });
  return itemsHtml;
}

/**
 * Format returned items for email template
 */
function formatReturnedItems(rentalItems) {
  if (!rentalItems || rentalItems.length === 0) return "";
  
  let itemsHtml = "";
  rentalItems.forEach((item) => {
    if (item.return_status === "RETURNED") {
      const productName = item.product_id?.name || "Product";
      const returnQuantity = item.return_quantity || item.quantity || 0;
      const status = item.return_status || "RETURNED";
      
      itemsHtml += `
        <div class="item-row">
          <div class="item-name">${productName}</div>
          <div class="item-details">Returned: ${returnQuantity} unit(s)</div>
          <span class="item-status status-returned">${status}</span>
        </div>
      `;
    }
  });
  return itemsHtml || "<div class='item-row'><div class='item-name'>No items returned</div></div>";
}

/**
 * Format shipping address for email template
 */
function formatShippingAddress(address) {
  if (!address) return "Not provided";
  
  if (typeof address === "string") return address;
  
  const parts = [];
  if (address.address_line1) parts.push(address.address_line1);
  if (address.address_line2) parts.push(address.address_line2);
  if (address.city) parts.push(address.city);
  if (address.state) parts.push(address.state);
  if (address.postal_code) parts.push(address.postal_code);
  if (address.country) parts.push(address.country);
  
  return parts.join(", ") || "Not provided";
}

/**
 * Send order confirmation email
 */
async function sendOrderConfirmation(order, user) {
  logger.info(`EmailService: sendOrderConfirmation - Sending order confirmation for order: ${order._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const orderDate = new Date(order.created_date || order.createdDate).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    
    const orderItemsHtml = formatOrderItems(order.order_items || []);
    const shippingAddress = formatShippingAddress(order.shipping_address_id);
    
    const discountRow = order.discount > 0 
      ? `<div class="total-row"><span>Discount:</span><span>- ₹${order.discount.toFixed(2)}</span></div>`
      : "";
    
    const html = loadTemplate("orderConfirmation", {
      user_name: user.firstname || user.username || "Customer",
      order_id: order._id.toString(),
      order_date: orderDate,
      order_items: orderItemsHtml,
      shipping_address: shippingAddress,
      payment_method: order.payment_method || "Online Payment",
      transaction_id: order.payment_transaction_id || "N/A",
      subtotal: (order.subtotal || 0).toFixed(2),
      tax: (order.tax || 0).toFixed(2),
      shipping_charges: (order.shipping_charges || 0).toFixed(2),
      discount_row: discountRow,
      total_amount: (order.total_amount || 0).toFixed(2),
      order_tracking_url: `${baseUrl}/orders/${order._id}`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Order Confirmed - Order #${order._id.toString().slice(-8)}`,
      html,
      template_name: "orderConfirmation",
      purpose: "ORDER_CONFIRMATION",
      user_id: user._id,
      metadata: { order_id: order._id.toString() },
    });
  } catch (error) {
    logger.error(`EmailService: sendOrderConfirmation - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send order confirmation", error: error.message };
  }
}

/**
 * Send order shipped notification
 */
async function sendOrderShipped(order, user, trackingInfo = {}) {
  logger.info(`EmailService: sendOrderShipped - Sending order shipped notification for order: ${order._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const shippedDate = order.shipped_date 
      ? new Date(order.shipped_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
      : new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
    
    const shippingAddress = formatShippingAddress(order.shipping_address_id);
    
    const trackingInfoHtml = trackingInfo.tracking_number
      ? `<div class="detail-row">
          <span class="detail-label">Tracking Number:</span>
          <span class="detail-value">${trackingInfo.tracking_number}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Shipping Carrier:</span>
          <span class="detail-value">${trackingInfo.carrier || order.shipping_provider || "Standard Shipping"}</span>
        </div>`
      : "";
    
    const expectedDelivery = trackingInfo.expected_delivery_date
      ? new Date(trackingInfo.expected_delivery_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
      : "3-5 business days";
    
    const html = loadTemplate("orderShipped", {
      user_name: user.firstname || user.username || "Customer",
      order_id: order._id.toString(),
      shipped_date: shippedDate,
      tracking_info: trackingInfoHtml,
      expected_delivery_date: expectedDelivery,
      shipping_address: shippingAddress,
      tracking_url: trackingInfo.tracking_url || `${baseUrl}/orders/${order._id}`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Your Order Has Shipped - Order #${order._id.toString().slice(-8)}`,
      html,
      template_name: "orderShipped",
      purpose: "ORDER_SHIPPED",
      user_id: user._id,
      metadata: { order_id: order._id.toString(), tracking_number: trackingInfo.tracking_number },
    });
  } catch (error) {
    logger.error(`EmailService: sendOrderShipped - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send order shipped notification", error: error.message };
  }
}

/**
 * Send order delivered notification
 */
async function sendOrderDelivered(order, user) {
  logger.info(`EmailService: sendOrderDelivered - Sending order delivered notification for order: ${order._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const deliveredDate = order.delivered_date 
      ? new Date(order.delivered_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
      : new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
    
    const shippingAddress = formatShippingAddress(order.shipping_address_id);
    
    const html = loadTemplate("orderDelivered", {
      user_name: user.firstname || user.username || "Customer",
      order_id: order._id.toString(),
      delivered_date: deliveredDate,
      shipping_address: shippingAddress,
      review_url: `${baseUrl}/orders/${order._id}/review`,
      order_url: `${baseUrl}/orders/${order._id}`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Order Delivered - Order #${order._id.toString().slice(-8)}`,
      html,
      template_name: "orderDelivered",
      purpose: "ORDER_DELIVERED",
      user_id: user._id,
      metadata: { order_id: order._id.toString() },
    });
  } catch (error) {
    logger.error(`EmailService: sendOrderDelivered - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send order delivered notification", error: error.message };
  }
}

/**
 * Send order cancellation notification
 */
async function sendOrderCancelled(order, user, reason = null) {
  logger.info(`EmailService: sendOrderCancelled - Sending order cancellation notification for order: ${order._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const cancelledDate = order.cancelled_date 
      ? new Date(order.cancelled_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
      : new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
    
    const cancellationReason = reason || order.cancellation_reason || "Not specified";
    const reasonHtml = `<div class="reason-box">
      <div class="reason-text"><strong>Reason:</strong> ${cancellationReason}</div>
    </div>`;
    
    const refundInfo = order.payment_status === "PAID" 
      ? "Your refund will be processed within 3-5 business days."
      : "";
    
    const refundDetails = order.payment_status === "PAID"
      ? `<div class="info-section">
          <div class="section-title">💰 Refund Information</div>
          <div class="detail-row">
            <span class="detail-label">Refund Amount:</span>
            <span class="detail-value" style="color: #4caf50;">₹${(order.total_amount || 0).toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Processing Time:</span>
            <span class="detail-value">3-5 business days</span>
          </div>
        </div>`
      : "";
    
    const html = loadTemplate("orderCancelled", {
      user_name: user.firstname || user.username || "Customer",
      order_id: order._id.toString(),
      cancelled_date: cancelledDate,
      order_amount: (order.total_amount || 0).toFixed(2),
      cancellation_reason: reasonHtml,
      refund_info: refundInfo,
      refund_details: refundDetails,
      shop_url: `${baseUrl}/products`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Order Cancelled - Order #${order._id.toString().slice(-8)}`,
      html,
      template_name: "orderCancelled",
      purpose: "ORDER_CANCELLED",
      user_id: user._id,
      metadata: { order_id: order._id.toString(), reason: cancellationReason },
    });
  } catch (error) {
    logger.error(`EmailService: sendOrderCancelled - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send order cancellation notification", error: error.message };
  }
}

/**
 * Send order refund notification
 */
async function sendOrderRefunded(order, user, refundDetails = {}) {
  logger.info(`EmailService: sendOrderRefunded - Sending order refund notification for order: ${order._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const refundAmount = refundDetails.amount || order.total_amount || 0;
    const refundMethod = refundDetails.method || order.payment_method || "Original Payment Method";
    const transactionId = refundDetails.transaction_id || refundDetails.refund_transaction_id || "";
    const processingTime = refundDetails.processing_time || "3-5 business days";
    
    const transactionIdRow = transactionId
      ? `<div class="detail-row">
          <span class="detail-label">Refund Transaction ID:</span>
          <span class="detail-value">${transactionId}</span>
        </div>`
      : "";
    
    const html = loadTemplate("orderRefunded", {
      user_name: user.firstname || user.username || "Customer",
      order_id: order._id.toString(),
      refund_amount: refundAmount.toFixed(2),
      refund_method: refundMethod,
      transaction_id_row: transactionIdRow,
      processing_time: processingTime,
      order_url: `${baseUrl}/orders/${order._id}`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Refund Processed - Order #${order._id.toString().slice(-8)}`,
      html,
      template_name: "orderRefunded",
      purpose: "ORDER_REFUNDED",
      user_id: user._id,
      metadata: { order_id: order._id.toString(), refund_amount: refundAmount },
    });
  } catch (error) {
    logger.error(`EmailService: sendOrderRefunded - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send order refund notification", error: error.message };
  }
}

/**
 * Send payment failed notification
 */
async function sendPaymentFailed(orderOrRental, user, errorMessage = "Payment verification failed") {
  logger.info(`EmailService: sendPaymentFailed - Sending payment failed notification`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const isRental = orderOrRental.rental_items !== undefined;
    const orderType = isRental ? "Rental" : "Order";
    const orderId = orderOrRental._id.toString();
    const amount = orderOrRental.total_amount || 0;
    const paymentMethod = orderOrRental.payment_method || "Online Payment";
    
    const failureReasonHtml = `<div class="error-box">
      <div class="error-text"><strong>Error:</strong> ${errorMessage}</div>
    </div>`;
    
    const paymentUrl = isRental 
      ? `${baseUrl}/rentals/${orderId}/payment`
      : `${baseUrl}/orders/${orderId}/payment`;
    
    const html = loadTemplate("paymentFailed", {
      user_name: user.firstname || user.username || "Customer",
      order_type: orderType,
      order_id: orderId,
      amount: amount.toFixed(2),
      payment_method: paymentMethod,
      failure_reason: failureReasonHtml,
      payment_url: paymentUrl,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Payment Failed - ${orderType} #${orderId.slice(-8)}`,
      html,
      template_name: "paymentFailed",
      purpose: "PAYMENT_FAILED",
      user_id: user._id,
      metadata: { 
        order_id: orderId, 
        order_type: orderType.toLowerCase(),
        error: errorMessage 
      },
    });
  } catch (error) {
    logger.error(`EmailService: sendPaymentFailed - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send payment failed notification", error: error.message };
  }
}

/**
 * Send rental confirmation email
 */
async function sendRentalConfirmation(rental, user) {
  logger.info(`EmailService: sendRentalConfirmation - Sending rental confirmation for rental: ${rental._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const rentalItemsHtml = formatRentalItems(rental.rental_items || []);
    const shippingAddress = formatShippingAddress(rental.shipping_address_id);
    
    const startDate = rental.rental_start_date 
      ? new Date(rental.rental_start_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
      : "";
    const endDate = rental.rental_end_date 
      ? new Date(rental.rental_end_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
      : "";
    
    const html = loadTemplate("rentalConfirmation", {
      user_name: user.firstname || user.username || "Customer",
      rental_id: rental._id.toString(),
      rental_start_date: startDate,
      rental_end_date: endDate,
      rental_days: rental.rental_days || 0,
      rental_items: rentalItemsHtml,
      shipping_address: shippingAddress,
      rental_amount: (rental.total_rental_amount || 0).toFixed(2),
      security_deposit: (rental.total_security_deposit || 0).toFixed(2),
      total_amount: (rental.total_amount || 0).toFixed(2),
      rental_tracking_url: `${baseUrl}/rentals/${rental._id}`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Rental Confirmed - Rental #${rental._id.toString().slice(-8)}`,
      html,
      template_name: "rentalConfirmation",
      purpose: "RENTAL_CONFIRMATION",
      user_id: user._id,
      metadata: { rental_id: rental._id.toString() },
    });
  } catch (error) {
    logger.error(`EmailService: sendRentalConfirmation - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send rental confirmation", error: error.message };
  }
}

/**
 * Send rental return confirmation email
 */
async function sendRentalReturnConfirmation(rental, user, returnedItems = []) {
  logger.info(`EmailService: sendRentalReturnConfirmation - Sending rental return confirmation for rental: ${rental._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const returnedItemsHtml = formatReturnedItems(returnedItems.length > 0 ? returnedItems : rental.rental_items || []);
    
    const returnDate = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
    const refundStatus = rental.security_deposit_refund_status || "PENDING";
    const refundAmount = rental.security_deposit_refund_amount || rental.total_security_deposit || 0;
    
    const damageNote = rental.security_deposit_deduction_amount > 0
      ? ` Note: ₹${rental.security_deposit_deduction_amount.toFixed(2)} has been deducted for damages.`
      : "";
    
    const html = loadTemplate("rentalReturnConfirmation", {
      user_name: user.firstname || user.username || "Customer",
      rental_id: rental._id.toString(),
      returned_items: returnedItemsHtml,
      return_date: returnDate,
      rental_status: rental.rental_status || "COMPLETED",
      refund_status: refundStatus === "PROCESSED" ? "Refund processed" : "Refund pending",
      refund_amount: refundAmount.toFixed(2),
      damage_note: damageNote,
      rental_url: `${baseUrl}/rentals/${rental._id}`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Rental Return Confirmed - Rental #${rental._id.toString().slice(-8)}`,
      html,
      template_name: "rentalReturnConfirmation",
      purpose: "RENTAL_RETURN_CONFIRMATION",
      user_id: user._id,
      metadata: { rental_id: rental._id.toString() },
    });
  } catch (error) {
    logger.error(`EmailService: sendRentalReturnConfirmation - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send rental return confirmation", error: error.message };
  }
}

/**
 * Send rental cancellation notification
 */
async function sendRentalCancelled(rental, user, reason = null) {
  logger.info(`EmailService: sendRentalCancelled - Sending rental cancellation notification for rental: ${rental._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const cancelledDate = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
    
    const refundInfo = rental.payment_status === "PAID" 
      ? "Your refund will be processed within 3-5 business days."
      : "";
    
    const refundDetails = rental.payment_status === "PAID"
      ? `<div class="info-section">
          <div class="section-title">💰 Refund Information</div>
          <div class="detail-row">
            <span class="detail-label">Refund Amount:</span>
            <span class="detail-value" style="color: #4caf50;">₹${(rental.total_amount || 0).toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Processing Time:</span>
            <span class="detail-value">3-5 business days</span>
          </div>
        </div>`
      : "";
    
    const html = loadTemplate("rentalCancelled", {
      user_name: user.firstname || user.username || "Customer",
      rental_id: rental._id.toString(),
      cancelled_date: cancelledDate,
      rental_amount: (rental.total_rental_amount || 0).toFixed(2),
      refund_info: refundInfo,
      refund_details: refundDetails,
      shop_url: `${baseUrl}/products`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Rental Cancelled - Rental #${rental._id.toString().slice(-8)}`,
      html,
      template_name: "rentalCancelled",
      purpose: "RENTAL_CANCELLED",
      user_id: user._id,
      metadata: { rental_id: rental._id.toString(), reason: reason || "Not specified" },
    });
  } catch (error) {
    logger.error(`EmailService: sendRentalCancelled - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send rental cancellation notification", error: error.message };
  }
}

/**
 * Send security deposit refund notification
 */
async function sendSecurityDepositRefund(rental, user, refundDetails = {}) {
  logger.info(`EmailService: sendSecurityDepositRefund - Sending security deposit refund notification for rental: ${rental._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const originalDeposit = rental.total_security_deposit || 0;
    const deductionAmount = rental.security_deposit_deduction_amount || 0;
    const refundAmount = rental.security_deposit_refund_amount || (originalDeposit - deductionAmount);
    const transactionId = rental.security_deposit_refund_transaction_id || "";
    
    const deductionRow = deductionAmount > 0
      ? `<div class="detail-row">
          <span class="detail-label">Damage Deduction:</span>
          <span class="detail-value" style="color: #f44336;">- ₹${deductionAmount.toFixed(2)}</span>
        </div>`
      : "";
    
    const transactionIdRow = transactionId
      ? `<div class="detail-row">
          <span class="detail-label">Refund Transaction ID:</span>
          <span class="detail-value">${transactionId}</span>
        </div>`
      : "";
    
    const damageDetails = deductionAmount > 0
      ? `<div class="damage-box">
          <div class="damage-title">📝 Damage Assessment</div>
          <div class="damage-text">₹${deductionAmount.toFixed(2)} has been deducted from your security deposit due to damages found during inspection.</div>
        </div>`
      : "";
    
    const html = loadTemplate("securityDepositRefund", {
      user_name: user.firstname || user.username || "Customer",
      rental_id: rental._id.toString(),
      original_deposit: originalDeposit.toFixed(2),
      deduction_row: deductionRow,
      refund_amount: refundAmount.toFixed(2),
      transaction_id_row: transactionIdRow,
      damage_details: damageDetails,
      rental_url: `${baseUrl}/rentals/${rental._id}`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Security Deposit Refunded - Rental #${rental._id.toString().slice(-8)}`,
      html,
      template_name: "securityDepositRefund",
      purpose: "SECURITY_DEPOSIT_REFUND",
      user_id: user._id,
      metadata: { 
        rental_id: rental._id.toString(),
        refund_amount: refundAmount,
        deduction_amount: deductionAmount,
      },
    });
  } catch (error) {
    logger.error(`EmailService: sendSecurityDepositRefund - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send security deposit refund notification", error: error.message };
  }
}

/**
 * Send rental damage assessment notification
 */
async function sendRentalDamageAssessment(rental, user, damageDetails = {}) {
  logger.info(`EmailService: sendRentalDamageAssessment - Sending rental damage assessment notification for rental: ${rental._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    
    // Find damaged items
    let damagedItemsHtml = "";
    const damagedItems = (rental.rental_items || []).filter(item => 
      item.damage_assessment && item.damage_assessment.assessed && item.damage_assessment.damage_amount > 0
    );
    
    if (damagedItems.length > 0) {
      damagedItems.forEach((item) => {
        const productName = item.product_id?.name || "Product";
        const damageAmount = item.damage_assessment.damage_amount || 0;
        const notes = item.damage_assessment.notes || "No additional notes";
        
        damagedItemsHtml += `
          <div class="item-row">
            <div class="item-name">${productName}</div>
            <div class="item-damage">Damage Amount: ₹${damageAmount.toFixed(2)}<br>Notes: ${notes}</div>
          </div>
        `;
      });
    } else {
      damagedItemsHtml = "<div class='item-row'><div class='item-name'>No damages assessed</div></div>";
    }
    
    const totalDeduction = damagedItems.reduce((sum, item) => 
      sum + (item.damage_assessment?.damage_amount || 0), 0
    );
    const originalDeposit = rental.total_security_deposit || 0;
    const refundAmount = rental.security_deposit_refund_amount || (originalDeposit - totalDeduction);
    
    const assessmentNotes = damageDetails.notes || 
      (damagedItems.length > 0 
        ? damagedItems.map(item => item.damage_assessment?.notes).filter(Boolean).join("; ")
        : "Items inspected. No damages found.");
    
    const html = loadTemplate("rentalDamageAssessment", {
      user_name: user.firstname || user.username || "Customer",
      rental_id: rental._id.toString(),
      damaged_items: damagedItemsHtml,
      assessment_notes: assessmentNotes,
      original_deposit: originalDeposit.toFixed(2),
      deduction_amount: totalDeduction.toFixed(2),
      refund_amount: refundAmount.toFixed(2),
      rental_url: `${baseUrl}/rentals/${rental._id}`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Rental Damage Assessment - Rental #${rental._id.toString().slice(-8)}`,
      html,
      template_name: "rentalDamageAssessment",
      purpose: "RENTAL_DAMAGE_ASSESSMENT",
      user_id: user._id,
      metadata: { 
        rental_id: rental._id.toString(),
        total_deduction: totalDeduction,
        refund_amount: refundAmount,
      },
    });
  } catch (error) {
    logger.error(`EmailService: sendRentalDamageAssessment - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send rental damage assessment notification", error: error.message };
  }
}

/**
 * Send welcome email
 */
async function sendWelcomeEmail(user) {
  logger.info(`EmailService: sendWelcomeEmail - Sending welcome email to: ${user.email}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    
    const html = loadTemplate("welcomeEmail", {
      user_name: user.firstname || user.username || "Customer",
      verify_email_url: `${baseUrl}/verify-email`,
      shop_url: `${baseUrl}/products`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: "Welcome to OneStop Ecommerce! 🎉",
      html,
      template_name: "welcomeEmail",
      purpose: "WELCOME_EMAIL",
      user_id: user._id,
      metadata: {},
    });
  } catch (error) {
    logger.error(`EmailService: sendWelcomeEmail - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send welcome email", error: error.message };
  }
}

/**
 * Send account status change notification
 */
async function sendAccountStatusChange(user, isActive, reason = null) {
  logger.info(`EmailService: sendAccountStatusChange - Sending account status change notification to: ${user.email}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const statusTitle = isActive ? "Account Activated" : "Account Deactivated";
    const statusIcon = isActive ? "✅" : "⚠️";
    const headerGradient = isActive ? "#4caf50 0%, #45a049 100%" : "#ff9800 0%, #f57c00 100%";
    const statusGradient = isActive ? "#4caf50 0%, #45a049 100%" : "#ff9800 0%, #f57c00 100%";
    const statusMessage = isActive 
      ? "Your account has been activated. You can now access all features and start shopping!"
      : "Your account has been deactivated. Please contact support if you believe this is an error.";
    const accountStatus = isActive ? "Active" : "Inactive";
    
    const reasonSection = reason
      ? `<div class="reason-box">
          <div class="reason-text"><strong>Reason:</strong> ${reason}</div>
        </div>`
      : "";
    
    const actionRequired = !isActive
      ? `<div class="info-section">
          <div class="section-title">⚠️ Action Required</div>
          <div style="color: #333333; line-height: 1.8; margin-top: 10px">
            Your account access has been restricted. Please contact our support team to resolve this issue.
          </div>
        </div>`
      : "";
    
    const html = loadTemplate("accountStatusChange", {
      user_name: user.firstname || user.username || "Customer",
      status_title: statusTitle,
      status_icon: statusIcon,
      header_gradient: headerGradient,
      status_gradient: statusGradient,
      status_message: statusMessage,
      account_status: accountStatus,
      updated_date: new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" }),
      reason_section: reasonSection,
      action_required: actionRequired,
      support_url: `${baseUrl}/support`,
    });
    
    return await sendEmail({
      to: user.email,
      subject: `Account Status Update - ${statusTitle}`,
      html,
      template_name: "accountStatusChange",
      purpose: "ACCOUNT_STATUS_CHANGE",
      user_id: user._id,
      metadata: { is_active: isActive, reason: reason || "Not specified" },
    });
  } catch (error) {
    logger.error(`EmailService: sendAccountStatusChange - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send account status change notification", error: error.message };
  }
}

/**
 * Send product approval notification
 */
async function sendProductApproved(product, seller) {
  logger.info(`EmailService: sendProductApproved - Sending product approval notification for product: ${product._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    
    const html = loadTemplate("productApproved", {
      seller_name: seller.firstname || seller.username || "Seller",
      product_name: product.name || "Product",
      product_id: product.product_id || product._id.toString(),
      product_price: (product.price || 0).toFixed(2),
      product_url: `${baseUrl}/product/${product._id}`,
    });
    
    return await sendEmail({
      to: seller.email,
      subject: `Product Approved: ${product.name}`,
      html,
      template_name: "productApproved",
      purpose: "PRODUCT_APPROVED",
      user_id: seller._id,
      metadata: { product_id: product._id.toString() },
    });
  } catch (error) {
    logger.error(`EmailService: sendProductApproved - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send product approval notification", error: error.message };
  }
}

/**
 * Send product rejection/hold notification
 */
async function sendProductRejected(product, seller, reason = null) {
  logger.info(`EmailService: sendProductRejected - Sending product rejection notification for product: ${product._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const productStatus = product.status || "HOLD";
    const statusMessage = productStatus === "HOLD" 
      ? "Your product has been put on hold and is not visible to customers. Please review the reason below and make necessary changes."
      : "Your product has been rejected and is not visible to customers. Please review the reason below and resubmit after making necessary changes.";
    
    const reasonSection = reason
      ? `<div class="reason-box">
          <div class="reason-title">📝 Reason</div>
          <div class="reason-text">${reason}</div>
        </div>`
      : "";
    
    const nextSteps = productStatus === "HOLD"
      ? "Please review the reason provided and update your product accordingly. Once updated, it will be reviewed again."
      : "Please review the reason provided, make necessary changes, and resubmit your product for approval.";
    
    const html = loadTemplate("productRejected", {
      seller_name: seller.firstname || seller.username || "Seller",
      product_name: product.name || "Product",
      product_id: product.product_id || product._id.toString(),
      product_status: productStatus,
      status_message: statusMessage,
      reason_section: reasonSection,
      next_steps: nextSteps,
      product_url: `${baseUrl}/product/${product._id}`,
      edit_product_url: `${baseUrl}/seller/products/${product._id}/edit`,
    });
    
    return await sendEmail({
      to: seller.email,
      subject: `Product Status Update: ${product.name} - ${productStatus}`,
      html,
      template_name: "productRejected",
      purpose: "PRODUCT_REJECTED",
      user_id: seller._id,
      metadata: { product_id: product._id.toString(), status: productStatus, reason: reason || "Not specified" },
    });
  } catch (error) {
    logger.error(`EmailService: sendProductRejected - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send product rejection notification", error: error.message };
  }
}

/**
 * Send product out of stock notification
 */
async function sendProductOutOfStock(product, seller) {
  logger.info(`EmailService: sendProductOutOfStock - Sending product out of stock notification for product: ${product._id}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    const currentQuantity = product.quantity || 0;
    
    const html = loadTemplate("productOutOfStock", {
      seller_name: seller.firstname || seller.username || "Seller",
      product_name: product.name || "Product",
      product_id: product.product_id || product._id.toString(),
      current_quantity: currentQuantity,
      edit_product_url: `${baseUrl}/seller/products/${product._id}/edit`,
    });
    
    return await sendEmail({
      to: seller.email,
      subject: `Product Out of Stock: ${product.name}`,
      html,
      template_name: "productOutOfStock",
      purpose: "PRODUCT_OUT_OF_STOCK",
      user_id: seller._id,
      metadata: { product_id: product._id.toString(), quantity: currentQuantity },
    });
  } catch (error) {
    logger.error(`EmailService: sendProductOutOfStock - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send product out of stock notification", error: error.message };
  }
}

/**
 * Send rental vote milestone notification to seller
 */
async function sendRentalVoteMilestone(product, seller, voteCount) {
  logger.info(`EmailService: sendRentalVoteMilestone - Sending vote milestone notification for product: ${product._id}, vote count: ${voteCount}`);
  
  try {
    const baseUrl = process.env.UI_BASE_URL || "https://onestopo.netlify.app";
    
    const html = loadTemplate("rentalVoteMilestone", {
      seller_name: seller.firstname || seller.username || "Seller",
      product_name: product.name || "Product",
      product_id: product.product_id || product._id.toString(),
      product_price: (product.price || 0).toFixed(2),
      vote_count: voteCount,
      edit_product_url: `${baseUrl}/seller/products/${product._id}/edit`,
      product_url: `${baseUrl}/product/${product._id}`,
    });
    
    return await sendEmail({
      to: seller.email,
      subject: `🎉 Milestone Reached! ${voteCount} Rental Requests for ${product.name}`,
      html,
      template_name: "rentalVoteMilestone",
      purpose: "RENTAL_VOTE_MILESTONE",
      user_id: seller._id,
      metadata: { product_id: product._id.toString(), vote_count: voteCount },
    });
  } catch (error) {
    logger.error(`EmailService: sendRentalVoteMilestone - Error: ${error.message}`, error);
    return { success: false, message: "Failed to send rental vote milestone notification", error: error.message };
  }
}

module.exports = {
  sendEmail,
  sendOTPEmail,
  sendResendOTPEmail,
  sendPriceChangeNotification,
  sendOrderConfirmation,
  sendOrderShipped,
  sendOrderDelivered,
  sendOrderCancelled,
  sendOrderRefunded,
  sendPaymentFailed,
  sendRentalConfirmation,
  sendRentalReturnConfirmation,
  sendRentalCancelled,
  sendSecurityDepositRefund,
  sendRentalDamageAssessment,
  sendWelcomeEmail,
  sendAccountStatusChange,
  sendProductApproved,
  sendProductRejected,
  sendProductOutOfStock,
  sendRentalVoteMilestone,
  loadTemplate,
  initializeTransporter,
};


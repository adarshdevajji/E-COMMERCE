const ShippingConfig = require("../models/ShippingConfig");
const logger = require("../logger");

const DEFAULT_SHIPPING_CHARGES = 0; // Default shipping charges

async function getShippingCharges() {
  logger.info(
    "ShippingService: getShippingCharges - Fetching shipping charges"
  );
  try {
    const config = await ShippingConfig.findOne({
      config_key: "default_shipping_charges",
      is_active: true,
    });

    if (config) {
      logger.info(
        `ShippingService: getShippingCharges - Found shipping charges: ${config.config_value}`
      );
      return config.config_value;
    }

    logger.info(
      `ShippingService: getShippingCharges - Using default shipping charges: ${DEFAULT_SHIPPING_CHARGES}`
    );
    return DEFAULT_SHIPPING_CHARGES;
  } catch (error) {
    logger.error(
      `ShippingService: getShippingCharges - Error: ${error.message}`,
      error
    );
    // Return default on error
    return DEFAULT_SHIPPING_CHARGES;
  }
}

async function setShippingCharges(amount) {
  logger.info(
    `ShippingService: setShippingCharges - Setting shipping charges to: ${amount}`
  );
  try {
    if (typeof amount !== "number" || amount < 0) {
      throw new Error("Shipping charges must be a positive number");
    }

    const config = await ShippingConfig.findOneAndUpdate(
      { config_key: "default_shipping_charges" },
      {
        config_key: "default_shipping_charges",
        config_value: amount,
        is_active: true,
        description: "Default shipping charges for all orders",
        updated_date: new Date(),
      },
      { upsert: true, new: true }
    );

    logger.info(
      `ShippingService: setShippingCharges - Successfully set shipping charges: ${amount}`
    );
    return config;
  } catch (error) {
    logger.error(
      `ShippingService: setShippingCharges - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getShippingCharges,
  setShippingCharges,
};

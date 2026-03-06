const AddressRepository = require("../repository/addressRepository");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

async function getUserAddresses(userId) {
  logger.info(
    `AddressService: getUserAddresses - Fetching addresses for user: ${userId}`
  );
  try {
    const addresses = await AddressRepository.findByUserId(userId);
    logger.info(
      `AddressService: getUserAddresses - Successfully fetched ${addresses.length} addresses for user: ${userId}`
    );
    return addresses;
  } catch (error) {
    logger.error(
      `AddressService: getUserAddresses - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function getAddressById(userId, addressId) {
  logger.info(
    `AddressService: getAddressById - Fetching address ${addressId} for user: ${userId}`
  );
  try {
    const address = await AddressRepository.findByIdAndUserId(
      addressId,
      userId
    );
    if (!address) {
      logger.warn(
        `AddressService: getAddressById - Address not found: ${addressId}`
      );
      throw new NotFoundError("Address not found");
    }
    logger.info(
      `AddressService: getAddressById - Successfully fetched address: ${addressId}`
    );
    return address;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `AddressService: getAddressById - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function createAddress(userId, data) {
  logger.info(
    `AddressService: createAddress - Creating address for user: ${userId}`
  );
  try {
    // Validate required fields
    const {
      full_name,
      phone,
      address_line1,
      city,
      state,
      postal_code,
      country,
    } = data;
    const missingFields = [];
    if (!full_name) missingFields.push("full_name");
    if (!phone) missingFields.push("phone");
    if (!address_line1) missingFields.push("address_line1");
    if (!city) missingFields.push("city");
    if (!state) missingFields.push("state");
    if (!postal_code) missingFields.push("postal_code");
    if (!country) missingFields.push("country");

    if (missingFields.length > 0) {
      logger.warn(
        `AddressService: createAddress - Missing required fields: ${missingFields.join(
          ", "
        )}`
      );
      throw new BadRequestError(
        `Missing required fields: ${missingFields.join(", ")}`
      );
    }

    // Validate address_type if provided
    if (data.address_type) {
      const validTypes = ["HOME", "WORK", "OTHER"];
      if (!validTypes.includes(data.address_type)) {
        logger.warn(
          `AddressService: createAddress - Invalid address_type: ${data.address_type}`
        );
        throw new BadRequestError(
          `Invalid address_type. Must be one of: ${validTypes.join(", ")}`
        );
      }
    }

    const address = await AddressRepository.create({
      ...data,
      user_id: userId,
    });

    logger.info(
      `AddressService: createAddress - Successfully created address: ${address._id}`
    );
    return address;
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `AddressService: createAddress - Error: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to create address");
  }
}

async function updateAddress(userId, addressId, data) {
  logger.info(
    `AddressService: updateAddress - Updating address ${addressId} for user: ${userId}`
  );
  try {
    // Verify address belongs to user
    const existingAddress = await AddressRepository.findByIdAndUserId(
      addressId,
      userId
    );
    if (!existingAddress) {
      logger.warn(
        `AddressService: updateAddress - Address not found: ${addressId}`
      );
      throw new NotFoundError("Address not found");
    }

    // Validate address_type if provided
    if (data.address_type) {
      const validTypes = ["HOME", "WORK", "OTHER"];
      if (!validTypes.includes(data.address_type)) {
        logger.warn(
          `AddressService: updateAddress - Invalid address_type: ${data.address_type}`
        );
        throw new BadRequestError(
          `Invalid address_type. Must be one of: ${validTypes.join(", ")}`
        );
      }
    }

    const address = await AddressRepository.update(addressId, data);
    logger.info(
      `AddressService: updateAddress - Successfully updated address: ${addressId}`
    );
    return address;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    logger.error(
      `AddressService: updateAddress - Error: ${error.message}`,
      error
    );
    throw new BadRequestError("Failed to update address");
  }
}

async function deleteAddress(userId, addressId) {
  logger.info(
    `AddressService: deleteAddress - Deleting address ${addressId} for user: ${userId}`
  );
  try {
    // Verify address belongs to user
    const existingAddress = await AddressRepository.findByIdAndUserId(
      addressId,
      userId
    );
    if (!existingAddress) {
      logger.warn(
        `AddressService: deleteAddress - Address not found: ${addressId}`
      );
      throw new NotFoundError("Address not found");
    }

    await AddressRepository.delete(addressId);
    logger.info(
      `AddressService: deleteAddress - Successfully deleted address: ${addressId}`
    );
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `AddressService: deleteAddress - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function setDefaultAddress(userId, addressId) {
  logger.info(
    `AddressService: setDefaultAddress - Setting address ${addressId} as default for user: ${userId}`
  );
  try {
    // Verify address belongs to user
    const existingAddress = await AddressRepository.findByIdAndUserId(
      addressId,
      userId
    );
    if (!existingAddress) {
      logger.warn(
        `AddressService: setDefaultAddress - Address not found: ${addressId}`
      );
      throw new NotFoundError("Address not found");
    }

    const address = await AddressRepository.setDefaultAddress(
      addressId,
      userId
    );
    logger.info(
      `AddressService: setDefaultAddress - Successfully set address ${addressId} as default`
    );
    return address;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `AddressService: setDefaultAddress - Error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getUserAddresses,
  getAddressById,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};

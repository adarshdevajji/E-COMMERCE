const UserAddress = require("../models/UserAddress");
const logger = require("../logger");

async function findByUserId(userId) {
  logger.info(
    `AddressRepository: findByUserId - Fetching addresses for user: ${userId}`
  );
  try {
    const addresses = await UserAddress.find({
      user_id: userId,
      is_active: true,
    }).sort({ is_default: -1, created_date: -1 });
    logger.info(
      `AddressRepository: findByUserId - Successfully retrieved ${addresses.length} addresses for user: ${userId}`
    );
    return addresses;
  } catch (error) {
    logger.error(
      `AddressRepository: findByUserId - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findById(id) {
  logger.info(`AddressRepository: findById - Fetching address with id: ${id}`);
  try {
    const address = await UserAddress.findById(id);
    if (address) {
      logger.info(
        `AddressRepository: findById - Successfully found address with id: ${id}`
      );
    } else {
      logger.info(
        `AddressRepository: findById - Address not found with id: ${id}`
      );
    }
    return address;
  } catch (error) {
    logger.error(
      `AddressRepository: findById - Database error for id ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByIdAndUserId(id, userId) {
  logger.info(
    `AddressRepository: findByIdAndUserId - Fetching address id: ${id} for user: ${userId}`
  );
  try {
    const address = await UserAddress.findOne({
      _id: id,
      user_id: userId,
      is_active: true,
    });
    if (address) {
      logger.info(
        `AddressRepository: findByIdAndUserId - Successfully found address: ${id}`
      );
    } else {
      logger.info(
        `AddressRepository: findByIdAndUserId - Address not found: ${id}`
      );
    }
    return address;
  } catch (error) {
    logger.error(
      `AddressRepository: findByIdAndUserId - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `AddressRepository: create - Creating address for user: ${data.user_id}`
  );
  try {
    // If this is set as default, unset other defaults for this user
    if (data.is_default) {
      await UserAddress.updateMany(
        { user_id: data.user_id, is_default: true },
        { is_default: false }
      );
    }

    const address = new UserAddress(data);
    const savedAddress = await address.save();
    logger.info(
      `AddressRepository: create - Successfully created address: ${savedAddress._id}`
    );
    return savedAddress;
  } catch (error) {
    logger.error(
      `AddressRepository: create - Database error creating address: ${error.message}`,
      error
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(`AddressRepository: update - Updating address id: ${id}`);
  try {
    // If setting as default, unset other defaults
    if (data.is_default) {
      const address = await UserAddress.findById(id);
      if (address) {
        await UserAddress.updateMany(
          { user_id: address.user_id, is_default: true, _id: { $ne: id } },
          { is_default: false }
        );
      }
    }

    const updatedAddress = await UserAddress.findByIdAndUpdate(
      id,
      { ...data, updated_date: new Date() },
      { new: true }
    );
    if (updatedAddress) {
      logger.info(
        `AddressRepository: update - Successfully updated address: ${id}`
      );
    } else {
      logger.warn(
        `AddressRepository: update - Address not found for update: ${id}`
      );
    }
    return updatedAddress;
  } catch (error) {
    logger.error(
      `AddressRepository: update - Database error updating address ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteAddress(id) {
  logger.info(`AddressRepository: deleteAddress - Deleting address id: ${id}`);
  try {
    // Soft delete - set is_active to false
    const result = await UserAddress.findByIdAndUpdate(
      id,
      { is_active: false, updated_date: new Date() },
      { new: true }
    );
    if (result) {
      logger.info(
        `AddressRepository: deleteAddress - Successfully deleted address: ${id}`
      );
    } else {
      logger.warn(
        `AddressRepository: deleteAddress - Address not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `AddressRepository: deleteAddress - Database error deleting address ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function setDefaultAddress(id, userId) {
  logger.info(
    `AddressRepository: setDefaultAddress - Setting address ${id} as default for user: ${userId}`
  );
  try {
    // Unset all other defaults for this user
    await UserAddress.updateMany(
      { user_id: userId, is_default: true, _id: { $ne: id } },
      { is_default: false }
    );

    // Set this address as default
    const address = await UserAddress.findByIdAndUpdate(
      id,
      { is_default: true, updated_date: new Date() },
      { new: true }
    );
    if (address) {
      logger.info(
        `AddressRepository: setDefaultAddress - Successfully set address ${id} as default`
      );
    } else {
      logger.warn(
        `AddressRepository: setDefaultAddress - Address not found: ${id}`
      );
    }
    return address;
  } catch (error) {
    logger.error(
      `AddressRepository: setDefaultAddress - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findByUserId,
  findById,
  findByIdAndUserId,
  create,
  update,
  delete: deleteAddress,
  setDefaultAddress,
};

const express = require("express");
const router = express.Router();
const addressService = require("../services/addressService");
const auth = require("../middlewares/auth");
const logger = require("../logger");

// Get all user addresses - requires authentication
router.get("/", auth, async (req, res, next) => {
  logger.info(
    `AddressRoute: GET / - Request received to get addresses for user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const addresses = await addressService.getUserAddresses(
      req.user._id || req.user.id
    );
    logger.info(
      `AddressRoute: GET / - Successfully returned ${addresses.length} addresses`
    );
    res.json(addresses);
  } catch (err) {
    logger.error(`AddressRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Get single address by ID - requires authentication
router.get("/:id", auth, async (req, res, next) => {
  logger.info(
    `AddressRoute: GET /:id - Request received for address id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const address = await addressService.getAddressById(
      req.user._id || req.user.id,
      req.params.id
    );
    logger.info(
      `AddressRoute: GET /:id - Successfully returned address: ${req.params.id}`
    );
    res.json(address);
  } catch (err) {
    logger.error(`AddressRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Create new address - requires authentication
router.post("/", auth, async (req, res, next) => {
  logger.info(
    `AddressRoute: POST / - Request received to create address by user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const address = await addressService.createAddress(
      req.user._id || req.user.id,
      req.body
    );
    logger.info(
      `AddressRoute: POST / - Successfully created address: ${address._id}`
    );
    res.status(201).json({
      message: "Address created successfully",
      success: true,
      address: address
    });
  } catch (err) {
    logger.error(`AddressRoute: POST / - Error: ${err.message}`, err);
    next(err);
  }
});

// Update address - requires authentication
router.put("/:id", auth, async (req, res, next) => {
  logger.info(
    `AddressRoute: PUT /:id - Request received to update address: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const address = await addressService.updateAddress(
      req.user._id || req.user.id,
      req.params.id,
      req.body
    );
    logger.info(
      `AddressRoute: PUT /:id - Successfully updated address: ${req.params.id}`
    );
    res.json({
      message: "Address updated successfully",
      success: true,
      address: address
    });
  } catch (err) {
    logger.error(`AddressRoute: PUT /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Delete address - requires authentication
router.delete("/:id", auth, async (req, res, next) => {
  logger.info(
    `AddressRoute: DELETE /:id - Request received to delete address: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    await addressService.deleteAddress(
      req.user._id || req.user.id,
      req.params.id
    );
    logger.info(
      `AddressRoute: DELETE /:id - Successfully deleted address: ${req.params.id}`
    );
    res.status(200).json({
      message: "Address deleted successfully",
      success: true
    });
  } catch (err) {
    logger.error(`AddressRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Set default address - requires authentication
router.put("/:id/set-default", auth, async (req, res, next) => {
  logger.info(
    `AddressRoute: PUT /:id/set-default - Request received to set default address: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const address = await addressService.setDefaultAddress(
      req.user._id || req.user.id,
      req.params.id
    );
    logger.info(
      `AddressRoute: PUT /:id/set-default - Successfully set default address: ${req.params.id}`
    );
    res.json({
      message: "Default address set successfully",
      success: true,
      address: address
    });
  } catch (err) {
    logger.error(
      `AddressRoute: PUT /:id/set-default - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

module.exports = router;

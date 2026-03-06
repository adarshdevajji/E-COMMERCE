const express = require("express");
const router = express.Router();
const rentalService = require("../services/rentalService");
const auth = require("../middlewares/auth");
const adminAuth = require("../middlewares/adminAuth");
const logger = require("../logger");

// Get user's rentals - requires authentication
router.get("/", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const status = req.query.status || null; // Optional status filter
  logger.info(
    `RentalRoute: GET / - Request received to get rentals for user: ${userId}, status: ${
      status || "all"
    }`
  );
  try {
    const rentals = await rentalService.getRentals(userId, status);
    logger.info(
      `RentalRoute: GET / - Successfully returned ${rentals.length} rentals`
    );
    res.json(rentals);
  } catch (err) {
    logger.error(`RentalRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Create rental from cart - requires authentication (multiple products)
// IMPORTANT: This route must be defined BEFORE /:id route to avoid route conflicts
router.post("/from-cart", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `RentalRoute: POST /from-cart - Request received to create rental from cart by user: ${userId}`
  );
  try {
    const rental = await rentalService.addRentalFromCart(userId, req.body);
    logger.info(
      `RentalRoute: POST /from-cart - Successfully created rental: ${rental._id}`
    );
    res.status(201).json({
      message: "Rental created successfully from cart",
      success: true,
      rental: rental
    });
  } catch (err) {
    logger.error(`RentalRoute: POST /from-cart - Error: ${err.message}`, err);
    next(err);
  }
});

// Get rental by ID - requires authentication
router.get("/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `RentalRoute: GET /:id - Request received to get rental: ${req.params.id} for user: ${userId}`
  );
  try {
    const rental = await rentalService.getRentalById(userId, req.params.id);
    logger.info(
      `RentalRoute: GET /:id - Successfully returned rental: ${req.params.id}`
    );
    res.json(rental);
  } catch (err) {
    logger.error(`RentalRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Create new rental - requires authentication (single product, backward compatibility)
router.post("/", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `RentalRoute: POST / - Request received to create rental by user: ${userId}`
  );
  try {
    const rental = await rentalService.addRental(userId, req.body);
    logger.info(
      `RentalRoute: POST / - Successfully created rental: ${rental._id}`
    );
    res.status(201).json({
      message: "Rental created successfully",
      success: true,
      rental: rental
    });
  } catch (err) {
    logger.error(`RentalRoute: POST / - Error: ${err.message}`, err);
    next(err);
  }
});

// Return rental (all items or specific items) - requires authentication
router.put("/:id/return", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `RentalRoute: PUT /:id/return - Request received to return rental: ${req.params.id} by user: ${userId}`
  );
  try {
    const rental = await rentalService.returnRental(userId, req.params.id, req.body);
    logger.info(
      `RentalRoute: PUT /:id/return - Successfully returned rental: ${req.params.id}`
    );
    res.json({
      message: "Rental returned successfully",
      success: true,
      rental: rental
    });
  } catch (err) {
    logger.error(`RentalRoute: PUT /:id/return - Error: ${err.message}`, err);
    next(err);
  }
});

// Admin: Assess damage and adjust security deposit refund - requires admin authentication
router.put("/:id/assess-damage", auth, adminAuth, async (req, res, next) => {
  const adminId = req.user._id || req.user.id;
  logger.info(
    `RentalRoute: PUT /:id/assess-damage - Request received to assess damage for rental: ${req.params.id} by admin: ${adminId}`
  );
  try {
    const rental = await rentalService.assessDamage(req.params.id, adminId, req.body);
    logger.info(
      `RentalRoute: PUT /:id/assess-damage - Successfully assessed damage for rental: ${req.params.id}`
    );
    res.json({
      message: "Damage assessment completed successfully",
      success: true,
      rental: rental
    });
  } catch (err) {
    logger.error(`RentalRoute: PUT /:id/assess-damage - Error: ${err.message}`, err);
    next(err);
  }
});

// Cancel rental - requires authentication
router.put("/:id/cancel", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `RentalRoute: PUT /:id/cancel - Request received to cancel rental: ${req.params.id} by user: ${userId}`
  );
  try {
    const rental = await rentalService.cancelRental(userId, req.params.id);
    logger.info(
      `RentalRoute: PUT /:id/cancel - Successfully cancelled rental: ${req.params.id}`
    );
    res.json({
      message: "Rental cancelled successfully",
      success: true,
      rental: rental
    });
  } catch (err) {
    logger.error(`RentalRoute: PUT /:id/cancel - Error: ${err.message}`, err);
    next(err);
  }
});

// Checkout rental (add address) - requires authentication
// Supports both POST /checkout (with rental_id in body) and PUT /checkout/:id (with rental_id in URL)
router.post("/checkout", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `RentalRoute: POST /checkout - Request received to checkout rental by user: ${userId}`
  );
  try {
    const rental = await rentalService.checkoutRental(userId, req.body);
    logger.info(
      `RentalRoute: POST /checkout - Successfully processed rental checkout: ${rental._id}`
    );
    res.json({
      message: "Rental checkout completed successfully",
      success: true,
      rental: rental
    });
  } catch (err) {
    logger.error(`RentalRoute: POST /checkout - Error: ${err.message}`, err);
    next(err);
  }
});

// Checkout rental by ID (alternative route - rental ID in URL)
router.put("/checkout/:id", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const rentalId = req.params.id;
  logger.info(
    `RentalRoute: PUT /checkout/:id - Request received to checkout rental: ${rentalId} by user: ${userId}`
  );
  try {
    const rental = await rentalService.checkoutRental(userId, {
      rental_id: rentalId,
      ...req.body,
    });
    logger.info(
      `RentalRoute: PUT /checkout/:id - Successfully processed rental checkout: ${rental._id}`
    );
    res.json({
      message: "Rental checkout completed successfully",
      success: true,
      rental: rental
    });
  } catch (err) {
    logger.error(`RentalRoute: PUT /checkout/:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Future: Confirm payment (stub for payment integration)
router.post("/:id/confirm-payment", auth, async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  logger.info(
    `RentalRoute: POST /:id/confirm-payment - Request received to confirm payment for rental: ${req.params.id} by user: ${userId}`
  );
  try {
    const rental = await rentalService.confirmRentalPayment(
      userId,
      req.params.id,
      req.body
    );
    logger.info(
      `RentalRoute: POST /:id/confirm-payment - Successfully confirmed payment for rental: ${req.params.id}`
    );
    res.json({
      message: "Rental payment confirmed successfully",
      success: true,
      rental: rental
    });
  } catch (err) {
    logger.error(
      `RentalRoute: POST /:id/confirm-payment - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

module.exports = router;

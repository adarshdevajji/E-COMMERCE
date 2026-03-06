const express = require("express");
const router = express.Router();
const rentalService = require("../../services/rentalService");
const auth = require("../../middlewares/auth");
const adminAuth = require("../../middlewares/adminAuth");
const logger = require("../../logger");

// Get all rentals (admin only) - with filters
router.get("/", auth, adminAuth, async (req, res, next) => {
  logger.info("AdminRentalRoute: GET / - Request received from admin");
  try {
    // Extract filters from query parameters
    const filters = {
      created_by: req.query.created_by, // Filter by user
      rental_status: req.query.rental_status,
      payment_status: req.query.payment_status,
      security_deposit_refund_status: req.query.security_deposit_refund_status,
      product_id: req.query.product_id,
      rental_start_date_from: req.query.rental_start_date_from,
      rental_start_date_to: req.query.rental_start_date_to,
      rental_end_date_from: req.query.rental_end_date_from,
      rental_end_date_to: req.query.rental_end_date_to,
      created_date_from: req.query.created_date_from,
      created_date_to: req.query.created_date_to,
      sort: req.query.sort,
      sort_by: req.query.sort_by,
    };

    // Remove undefined filters
    Object.keys(filters).forEach(key => filters[key] === undefined && delete filters[key]);

    const rentals = await rentalService.getAllRentals(filters);
    logger.info(
      `AdminRentalRoute: GET / - Successfully returned ${rentals.length} rentals`
    );
    res.json(rentals);
  } catch (err) {
    logger.error(`AdminRentalRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

// Get rental by ID (admin only)
router.get("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `AdminRentalRoute: GET /:id - Request received for rental id: ${req.params.id}`
  );
  try {
    const rental = await rentalService.getRentalByIdAdmin(req.params.id);
    logger.info(
      `AdminRentalRoute: GET /:id - Successfully returned rental: ${req.params.id}`
    );
    res.json(rental);
  } catch (err) {
    logger.error(`AdminRentalRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

// Admin: Process refund for rental
router.put("/:id/refund", auth, adminAuth, async (req, res, next) => {
  const adminId = req.user._id || req.user.id;
  logger.info(
    `AdminRentalRoute: PUT /:id/refund - Request received to process refund for rental: ${req.params.id} by admin: ${adminId}`
  );
  try {
    const { refund_amount, refund_reason } = req.body;
    
    // Get rental
    const rental = await rentalService.getRentalByIdAdmin(req.params.id);
    
    // Process refund logic here (you can extend this based on your payment gateway)
    // For now, we'll update the refund status
    const RentalRepository = require("../../repository/rentalRepository");
    const updateData = {
      refund_status: "PROCESSED",
      refund_amount: refund_amount || rental.total_amount,
      refund_reason: refund_reason || "Admin processed refund",
      refund_date: new Date(),
      updated_date: new Date(),
    };

    const updatedRental = await RentalRepository.update(req.params.id, updateData);
    
    logger.info(
      `AdminRentalRoute: PUT /:id/refund - Successfully processed refund for rental: ${req.params.id}`
    );
    res.json({
      message: "Refund processed successfully",
      success: true,
      rental: updatedRental
    });
  } catch (err) {
    logger.error(`AdminRentalRoute: PUT /:id/refund - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;


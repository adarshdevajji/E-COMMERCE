/**
 * Calculate rental amount based on product, start date, and end date
 * @param {Object} product - Product object with rental_price, rental_price_period, or price
 * @param {Date} startDate - Rental start date
 * @param {Date} endDate - Rental end date
 * @returns {Object} Object with rental_days, rental_price, rental_price_period, and total_amount
 */
function calculateRentalAmount(product, startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  // Normalize dates to midnight for accurate day calculation
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  // Calculate number of days (inclusive of both start and end dates)
  // Example: Jan 1 to Jan 1 = 1 day, Jan 1 to Jan 2 = 2 days
  const timeDiff = end.getTime() - start.getTime();
  const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  const rentalDays = daysDiff + 1; // +1 for inclusive counting (both start and end dates count)

  // Get rental price and period from product
  const rentalPrice = product.rental_price || product.price || 0;
  const rentalPeriod = product.rental_price_period || "daily";

  // Calculate total amount based on rental period
  let totalAmount = 0;
  
  if (rentalPeriod === "daily") {
    // Daily rate: rental_price per day
    totalAmount = rentalPrice * rentalDays;
  } else if (rentalPeriod === "weekly") {
    // Weekly rate: rental_price per week
    // Calculate number of weeks (round up for partial weeks)
    const weeks = Math.ceil(rentalDays / 7);
    totalAmount = rentalPrice * weeks;
  } else if (rentalPeriod === "monthly") {
    // Monthly rate: rental_price per month
    // Calculate number of months (approximate: 30 days per month)
    const months = Math.ceil(rentalDays / 30);
    totalAmount = rentalPrice * months;
  } else {
    // Default to daily if period is unknown
    totalAmount = rentalPrice * rentalDays;
  }

  return {
    rental_days: rentalDays,
    rental_price: rentalPrice,
    rental_price_period: rentalPeriod,
    total_amount: totalAmount,
  };
}

/**
 * Validate rental dates
 * @param {Date} startDate - Rental start date
 * @param {Date} endDate - Rental end date
 * @returns {Object} Object with isValid boolean and error message if invalid
 */
function validateRentalDates(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { isValid: false, error: "Invalid date format" };
  }

  if (start < today) {
    return { isValid: false, error: "Rental start date cannot be in the past" };
  }

  if (end <= start) {
    return {
      isValid: false,
      error: "Rental end date must be after start date",
    };
  }

  return { isValid: true };
}

/**
 * Calculate rental amount for multiple products
 * @param {Array} products - Array of product objects with rental_price, rental_price_period, security_deposit
 * @param {Date} startDate - Rental start date
 * @param {Date} endDate - Rental end date
 * @returns {Object} Object with rental_days, total_rental_amount, total_security_deposit, total_amount, and items breakdown
 */
function calculateMultipleRentalAmount(products, startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  // Normalize dates to midnight for accurate day calculation
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  // Calculate number of days (inclusive of both start and end dates)
  const timeDiff = end.getTime() - start.getTime();
  const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  const rentalDays = daysDiff + 1; // +1 for inclusive counting

  let totalRentalAmount = 0;
  let totalSecurityDeposit = 0;
  const itemsBreakdown = [];

  for (const item of products) {
    const product = item.product;
    const quantity = item.quantity || 1;
    const rentalPrice = product.rental_price || product.price || 0;
    const rentalPeriod = product.rental_price_period || "daily";
    const securityDeposit = product.security_deposit || 0;

    // Calculate rental amount for this item based on period
    let itemRentalAmount = 0;
    
    if (rentalPeriod === "daily") {
      itemRentalAmount = rentalPrice * rentalDays;
    } else if (rentalPeriod === "weekly") {
      const weeks = Math.ceil(rentalDays / 7);
      itemRentalAmount = rentalPrice * weeks;
    } else if (rentalPeriod === "monthly") {
      const months = Math.ceil(rentalDays / 30);
      itemRentalAmount = rentalPrice * months;
    } else {
      itemRentalAmount = rentalPrice * rentalDays;
    }

    // Multiply by quantity
    const totalItemRentalAmount = itemRentalAmount * quantity;
    const totalItemSecurityDeposit = securityDeposit * quantity;

    totalRentalAmount += totalItemRentalAmount;
    totalSecurityDeposit += totalItemSecurityDeposit;

    itemsBreakdown.push({
      product_id: product._id || product.id,
      quantity: quantity,
      rental_price: rentalPrice,
      rental_price_period: rentalPeriod,
      item_rental_amount: itemRentalAmount,
      total_item_rental_amount: totalItemRentalAmount,
      security_deposit: securityDeposit,
      total_item_security_deposit: totalItemSecurityDeposit,
    });
  }

  const totalAmount = totalRentalAmount + totalSecurityDeposit;

  return {
    rental_days: rentalDays,
    total_rental_amount: totalRentalAmount,
    total_security_deposit: totalSecurityDeposit,
    total_amount: totalAmount,
    items_breakdown: itemsBreakdown,
  };
}

module.exports = {
  calculateRentalAmount,
  calculateMultipleRentalAmount,
  validateRentalDates,
};

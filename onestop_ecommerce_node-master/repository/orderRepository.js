const Order = require("../models/Order");
const logger = require("../logger");

async function findByUserId(userId, filters = {}) {
  logger.info(
    `OrderRepository: findByUserId - Fetching orders for user: ${userId}, filters: ${JSON.stringify(
      filters
    )}`
  );
  try {
    const query = { user_id: userId };
    if (filters.order_status) {
      query.order_status = filters.order_status;
    }
    if (filters.order_type) {
      query.order_type = filters.order_type;
    }
    if (filters.payment_status) {
      query.payment_status = filters.payment_status;
    }

    const orders = await Order.find(query)
      .populate("shipping_address_id")
      .populate("order_items.product_id")
      .populate("rental_id")
      .sort({ created_date: -1 });
    logger.info(
      `OrderRepository: findByUserId - Successfully retrieved ${orders.length} orders for user: ${userId}`
    );
    return orders;
  } catch (error) {
    logger.error(
      `OrderRepository: findByUserId - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findById(id) {
  logger.info(`OrderRepository: findById - Fetching order with id: ${id}`);
  try {
    const order = await Order.findById(id)
      .populate("shipping_address_id")
      .populate("order_items.product_id")
      .populate("rental_id")
      .populate("user_id", "user_id firstname lastname email username");
    if (order) {
      logger.info(
        `OrderRepository: findById - Successfully found order with id: ${id}`
      );
    } else {
      logger.info(`OrderRepository: findById - Order not found with id: ${id}`);
    }
    return order;
  } catch (error) {
    logger.error(
      `OrderRepository: findById - Database error for id ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByOrderId(orderId) {
  logger.info(
    `OrderRepository: findByOrderId - Fetching order with order_id: ${orderId}`
  );
  try {
    const order = await Order.findOne({ order_id: orderId })
      .populate("shipping_address_id")
      .populate("order_items.product_id")
      .populate("rental_id")
      .populate("user_id", "user_id firstname lastname email username");
    if (order) {
      logger.info(
        `OrderRepository: findByOrderId - Successfully found order with order_id: ${orderId}`
      );
    } else {
      logger.info(
        `OrderRepository: findByOrderId - Order not found with order_id: ${orderId}`
      );
    }
    return order;
  } catch (error) {
    logger.error(
      `OrderRepository: findByOrderId - Database error for order_id ${orderId}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `OrderRepository: create - Creating order for user: ${data.user_id}`
  );
  try {
    const order = new Order(data);
    const savedOrder = await order.save();
    await savedOrder.populate("shipping_address_id");
    await savedOrder.populate("order_items.product_id");
    if (savedOrder.rental_id) {
      await savedOrder.populate("rental_id");
    }
    logger.info(
      `OrderRepository: create - Successfully created order: ${savedOrder._id} with order_id: ${savedOrder.order_id}`
    );
    return savedOrder;
  } catch (error) {
    // Log detailed error information
    logger.error(
      `OrderRepository: create - Database error creating order: ${error.message}`,
      {
        error: error.message,
        stack: error.stack,
        name: error.name,
        code: error.code,
        keyPattern: error.keyPattern,
        keyValue: error.keyValue,
        errors: error.errors,
      }
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(`OrderRepository: update - Updating order id: ${id}`);
  try {
    const order = await Order.findByIdAndUpdate(
      id,
      { ...data, updated_date: new Date() },
      { new: true }
    )
      .populate("shipping_address_id")
      .populate("order_items.product_id")
      .populate("rental_id");
    if (order) {
      logger.info(
        `OrderRepository: update - Successfully updated order in database: ${id}`
      );
    } else {
      logger.warn(
        `OrderRepository: update - Order not found for update: ${id}`
      );
    }
    return order;
  } catch (error) {
    logger.error(
      `OrderRepository: update - Database error updating order ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteOrder(id) {
  logger.info(`OrderRepository: deleteOrder - Deleting order id: ${id}`);
  try {
    const result = await Order.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `OrderRepository: deleteOrder - Successfully deleted order from database: ${id}`
      );
    } else {
      logger.warn(
        `OrderRepository: deleteOrder - Order not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `OrderRepository: deleteOrder - Database error deleting order ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findByUserId,
  findById,
  findByOrderId,
  create,
  update,
  delete: deleteOrder,
};

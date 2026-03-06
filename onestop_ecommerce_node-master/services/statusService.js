const mongoose = require('mongoose');
const logger = require('../logger');

async function getStatus() {
  logger.info('Checking app and DB status');
  return {
    app: 'onestop_node',
    dbConnected: mongoose.connection.readyState === 1
  };
}

module.exports = { getStatus };
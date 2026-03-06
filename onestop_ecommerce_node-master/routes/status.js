const express = require('express');
const router = express.Router();
const statusService = require('../services/statusService');

router.get('/', async (req, res, next) => {
  try {
    const status = await statusService.getStatus();
    res.json(status);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
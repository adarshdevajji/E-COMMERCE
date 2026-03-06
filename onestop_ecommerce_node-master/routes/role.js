const express = require("express");
const router = express.Router();
const roleService = require("../services/roleService");
const auth = require("../middlewares/auth");
const adminAuth = require("../middlewares/adminAuth");
const logger = require("../logger");

router.get("/", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `RoleRoute: GET / - Request received from user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const roles = await roleService.getAllRoles();
    logger.info(
      `RoleRoute: GET / - Successfully returned ${roles.length} roles`
    );
    res.json(roles);
  } catch (err) {
    logger.error(`RoleRoute: GET / - Error: ${err.message}`, err);
    next(err);
  }
});

router.get("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `RoleRoute: GET /:id - Request received for role id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const role = await roleService.getRoleById(req.params.id);
    logger.info(
      `RoleRoute: GET /:id - Successfully returned role: ${req.params.id}`
    );
    res.json(role);
  } catch (err) {
    logger.error(`RoleRoute: GET /:id - Error: ${err.message}`, err);
    next(err);
  }
});

router.post("/", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `RoleRoute: POST / - Request received to create role by user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const role = await roleService.createRole(req.body);
    logger.info(`RoleRoute: POST / - Successfully created role: ${role._id}`);
    res.status(201).json({
      message: "Role created successfully",
      success: true,
      role: role
    });
  } catch (err) {
    logger.error(`RoleRoute: POST / - Error: ${err.message}`, err);
    next(err);
  }
});

router.put("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `RoleRoute: PUT /:id - Request received for role id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const role = await roleService.updateRole(req.params.id, req.body);
    logger.info(
      `RoleRoute: PUT /:id - Successfully updated role: ${req.params.id}`
    );
    res.json({
      message: "Role updated successfully",
      success: true,
      role: role
    });
  } catch (err) {
    logger.error(`RoleRoute: PUT /:id - Error: ${err.message}`, err);
    next(err);
  }
});

router.delete("/:id", auth, adminAuth, async (req, res, next) => {
  logger.info(
    `RoleRoute: DELETE /:id - Request received for role id: ${
      req.params.id
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    await roleService.deleteRole(req.params.id);
    logger.info(
      `RoleRoute: DELETE /:id - Successfully deleted role: ${req.params.id}`
    );
    res.status(200).json({
      message: "Role deleted successfully",
      success: true
    });
  } catch (err) {
    logger.error(`RoleRoute: DELETE /:id - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;

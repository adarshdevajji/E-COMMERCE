const RoleRepository = require("../repository/roleRepository");
const { NotFoundError } = require("../errors/NotFoundError");
const { BadRequestError } = require("../errors/BadRequestError");
const logger = require("../logger");

async function getAllRoles() {
  logger.info("RoleService: getAllRoles - Starting to fetch all roles");
  try {
    const roles = await RoleRepository.findAll();
    logger.info(
      `RoleService: getAllRoles - Successfully fetched ${roles.length} roles`
    );
    return roles;
  } catch (error) {
    logger.error(`RoleService: getAllRoles - Error: ${error.message}`, error);
    throw error;
  }
}

async function getRoleById(id) {
  logger.info(`RoleService: getRoleById - Fetching role with id: ${id}`);
  try {
    const role = await RoleRepository.findById(id);
    if (!role) {
      logger.warn(`RoleService: getRoleById - Role not found with id: ${id}`);
      throw new NotFoundError("Role not found");
    }
    logger.info(`RoleService: getRoleById - Successfully fetched role: ${id}`);
    return role;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `RoleService: getRoleById - Error fetching role ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function createRole(data) {
  logger.info(
    `RoleService: createRole - Creating new role: ${
      data.role_name || "unknown"
    }`
  );
  try {
    // Validate required fields
    const { role_id, role_name, role_display_name } = data;
    const missingFields = [];
    if (!role_id) missingFields.push("role_id");
    if (!role_name) missingFields.push("role_name");
    if (!role_display_name) missingFields.push("role_display_name");

    if (missingFields.length > 0) {
      logger.warn(
        `RoleService: createRole - Missing required fields: ${missingFields.join(
          ", "
        )}`
      );
      throw new BadRequestError(
        `Missing required fields: ${missingFields.join(", ")}`
      );
    }

    const role = await RoleRepository.create(data);
    logger.info(
      `RoleService: createRole - Successfully created role: ${role._id} - ${role.role_name}`
    );
    return role;
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `RoleService: createRole - Validation error: ${messages.join(", ")}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `RoleService: createRole - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `RoleService: createRole - Error creating role: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to create role. Please check your input."
    );
  }
}

async function updateRole(id, data) {
  logger.info(`RoleService: updateRole - Starting update for role id: ${id}`);
  try {
    const role = await RoleRepository.update(id, data);
    if (!role) {
      logger.warn(`RoleService: updateRole - Role not found for update: ${id}`);
      throw new NotFoundError("Role not found");
    }
    logger.info(`RoleService: updateRole - Successfully updated role: ${id}`);
    return role;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof BadRequestError) {
      throw error;
    }
    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      logger.warn(
        `RoleService: updateRole - Validation error: ${messages.join(", ")}`
      );
      throw new BadRequestError(messages.join(", "));
    }
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      logger.warn(
        `RoleService: updateRole - Duplicate ${field}: ${error.keyValue[field]}`
      );
      throw new BadRequestError(`${field} already exists`);
    }
    logger.error(
      `RoleService: updateRole - Error updating role ${id}: ${error.message}`,
      error
    );
    throw new BadRequestError(
      "Failed to update role. Please check your input."
    );
  }
}

async function deleteRole(id) {
  logger.info(`RoleService: deleteRole - Starting deletion for role id: ${id}`);
  try {
    const result = await RoleRepository.delete(id);
    if (!result) {
      logger.warn(
        `RoleService: deleteRole - Role not found for deletion: ${id}`
      );
      throw new NotFoundError("Role not found");
    }
    logger.info(`RoleService: deleteRole - Successfully deleted role: ${id}`);
    return result;
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(
      `RoleService: deleteRole - Error deleting role ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  getAllRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
};

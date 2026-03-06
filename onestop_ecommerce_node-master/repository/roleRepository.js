const Role = require("../models/Roles");
const logger = require("../logger");

async function findAll() {
  logger.info(
    "RoleRepository: findAll - Starting database query to find all roles"
  );
  try {
    const roles = await Role.find();
    logger.info(
      `RoleRepository: findAll - Successfully retrieved ${roles.length} roles from database`
    );
    return roles;
  } catch (error) {
    logger.error(
      `RoleRepository: findAll - Database error: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findById(id) {
  logger.info(
    `RoleRepository: findById - Starting database query for role id: ${id}`
  );
  try {
    const role = await Role.findById(id);
    if (role) {
      logger.info(
        `RoleRepository: findById - Successfully found role with id: ${id}`
      );
    } else {
      logger.info(`RoleRepository: findById - Role not found with id: ${id}`);
    }
    return role;
  } catch (error) {
    logger.error(
      `RoleRepository: findById - Database error for id ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function findByRoleName(roleName) {
  logger.info(
    `RoleRepository: findByRoleName - Starting database query for role_name: ${roleName}`
  );
  try {
    const role = await Role.findOne({ role_name: roleName });
    if (role) {
      logger.info(
        `RoleRepository: findByRoleName - Successfully found role with role_name: ${roleName}`
      );
    } else {
      logger.info(
        `RoleRepository: findByRoleName - Role not found with role_name: ${roleName}`
      );
    }
    return role;
  } catch (error) {
    logger.error(
      `RoleRepository: findByRoleName - Database error for role_name ${roleName}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function create(data) {
  logger.info(
    `RoleRepository: create - Starting database operation to create role: ${
      data.role_name || "unknown"
    }`
  );
  try {
    const role = new Role(data);
    const savedRole = await role.save();
    logger.info(
      `RoleRepository: create - Successfully created role in database: ${savedRole._id} - ${savedRole.role_name}`
    );
    return savedRole;
  } catch (error) {
    logger.error(
      `RoleRepository: create - Database error creating role: ${error.message}`,
      error
    );
    throw error;
  }
}

async function update(id, data) {
  logger.info(
    `RoleRepository: update - Starting database operation to update role id: ${id}`
  );
  try {
    const role = await Role.findByIdAndUpdate(id, data, { new: true });
    if (role) {
      logger.info(
        `RoleRepository: update - Successfully updated role in database: ${id}`
      );
    } else {
      logger.warn(`RoleRepository: update - Role not found for update: ${id}`);
    }
    return role;
  } catch (error) {
    logger.error(
      `RoleRepository: update - Database error updating role ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

async function deleteRole(id) {
  logger.info(
    `RoleRepository: deleteRole - Starting database operation to delete role id: ${id}`
  );
  try {
    const result = await Role.findByIdAndDelete(id);
    if (result) {
      logger.info(
        `RoleRepository: deleteRole - Successfully deleted role from database: ${id}`
      );
    } else {
      logger.warn(
        `RoleRepository: deleteRole - Role not found for deletion: ${id}`
      );
    }
    return result;
  } catch (error) {
    logger.error(
      `RoleRepository: deleteRole - Database error deleting role ${id}: ${error.message}`,
      error
    );
    throw error;
  }
}

module.exports = {
  findAll,
  findById,
  findByRoleName,
  create,
  update,
  delete: deleteRole,
};

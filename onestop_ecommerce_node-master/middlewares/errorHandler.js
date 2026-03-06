const { InternalServerError } = require("../errors/InternalServerError");
const logger = require("../logger");

module.exports = (err, req, res, next) => {
  // Log the error
  logger.error(
    `ErrorHandler: ${req.method} ${req.url} - ${
      err.message || "Unknown error"
    }`,
    err
  );

  // Handle CORS errors specifically
  if (err.message === "Not allowed by CORS") {
    logger.warn(
      `CORS Error: Request from origin ${req.headers.origin} was blocked`
    );
    return res.status(403).json({ error: "CORS: Origin not allowed" });
  }

  if (err.statusCode) {
    res.status(err.statusCode).json({ error: err.message });
  } else {
    res.status(500).json({ error: "Internal Server Error" });
  }
};

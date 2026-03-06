require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cron = require("node-cron");
const http = require("http");
const logger = require("./logger");
const app = express();
const port = process.env.PORT || 1010;

// CORS configuration - dynamic whitelist from environment variables
// Set CORS_ORIGINS in .env file as comma-separated URLs: CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://onestopo.netlify.app
const getCorsWhitelist = () => {
  const defaultOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:51734",
    "https://onestopo.netlify.app",
  ];

  if (process.env.CORS_ORIGINS) {
    // Parse comma-separated origins from environment variable
    const envOrigins = process.env.CORS_ORIGINS.split(",").map((url) =>
      url.trim()
    );
    logger.info(
      `CORS: Using origins from environment variable: ${envOrigins.join(", ")}`
    );
    return envOrigins;
  }

  logger.info(`CORS: Using default origins: ${defaultOrigins.join(", ")}`);
  return defaultOrigins;
};

const corsOptions = {
  origin: function (origin, callback) {
    const whitelist = getCorsWhitelist();

    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    if (whitelist.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      logger.warn(`CORS: Blocked request from origin: ${origin}`);
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true, // Allow cookies/credentials to be sent
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "x-refresh-token",
    "Origin",
    "Accept",
    "X-Requested-With",
    "Referer",
    "User-Agent",
    "sec-ch-ua",
    "sec-ch-ua-mobile",
    "sec-ch-ua-platform",
    "Access-Control-Request-Method",
    "Access-Control-Request-Headers",
    "Cache-Control",
    "Pragma",
    "If-Modified-Since",
    "If-None-Match",
  ],
  exposedHeaders: ["Authorization", "x-refresh-token"], // Expose custom headers in responses
  preflightContinue: false, // Let CORS handle preflight
  optionsSuccessStatus: 200, // Some legacy browsers (IE11) choke on 204
};

// Request logging middleware - must be before routes
app.use((req, res, next) => {
  logger.info(
    `Incoming request: ${req.method} ${req.url} from origin: ${
      req.headers.origin || "no origin"
    }`
  );
  next();
});

app.use(cors(corsOptions));
app.use(express.json());

// Import all models to ensure they are registered with Mongoose
require("./models/User");
require("./models/Product");
require("./models/Roles");
require("./models/Categories");
require("./models/SubCategory");
require("./models/UserAddress");
require("./models/Order");
require("./models/ShippingConfig");
require("./models/Cart");
require("./models/Wishlist");
require("./models/Rental");
require("./models/ProductRentalVote");
require("./models/OTP");
require("./models/EmailLog");

// Import routes
const statusRoutes = require("./routes/status");
const userRoutes = require("./routes/user");
const productRoutes = require("./routes/product");
const roleRoutes = require("./routes/role");
const categoryRoutes = require("./routes/category");
const subCategoryRoutes = require("./routes/subCategory");
const addressRoutes = require("./routes/address");
const orderRoutes = require("./routes/order");
const paymentRoutes = require("./routes/payment");
const publicApisRoutes = require("./routes/publicApis");
const cartRoutes = require("./routes/cart");
const wishlistRoutes = require("./routes/wishlist");
const rentalRoutes = require("./routes/rental");
const adminProductRoutes = require("./routes/admin/products");
const adminRentalRoutes = require("./routes/admin/rentals");
const voteRoutes = require("./routes/vote");
const sellerRoutes = require("./routes/seller");

app.use("/api/status", statusRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/subcategories", subCategoryRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/public", publicApisRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/rentals", rentalRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/admin/rentals", adminRentalRoutes);
app.use("/api/votes", voteRoutes);
app.use("/api/seller", sellerRoutes);

// 404 handler - must be before error handler
app.use((req, res, next) => {
  logger.warn(
    `404 - Route not found: ${req.method} ${req.url} from origin: ${
      req.headers.origin || "no origin"
    }`
  );
  res.status(404).json({ error: "Route not found" });
});

// Error handling middleware
const errorHandler = require("./middlewares/errorHandler");
app.use(errorHandler);

logger.info("Starting server initialization...");
mongoose
  .connect(process.env.MONGO_URI, {
    user: process.env.MONGO_USER,
    pass: process.env.MONGO_PASS,
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    logger.info("Connected to MongoDB");
    app.listen(port, () => {
      logger.info(`Server running on port ${port}`);

      // Setup cron job to ping status API every minute to keep server awake
      const statusUrl = `http://localhost:${port}/api/status`;

      // Function to ping the status endpoint
      const pingStatus = () => {
        http
          .get(statusUrl, (res) => {
            let data = "";
            res.on("data", (chunk) => {
              data += chunk;
            });
            res.on("end", () => {
              logger.info(
                `KeepAlive: Status check successful - ${res.statusCode} - ${data}`
              );
            });
          })
          .on("error", (err) => {
            logger.error(
              `KeepAlive: Error pinging status endpoint: ${err.message}`
            );
          });
      };

      // Run cron job every minute: * * * * *
      cron.schedule("* * * * *", () => {
        logger.info("KeepAlive: Running scheduled status check...");
        pingStatus();
      });

      logger.info("KeepAlive: Cron job scheduled to run every minute");

      // Run immediately on startup
      logger.info("KeepAlive: Running initial status check...");
      pingStatus();
    });
  })
  .catch((err) => {
    logger.error("Failed to connect to MongoDB: " + err.message);
  });

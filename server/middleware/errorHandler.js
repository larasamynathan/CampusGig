// server/middleware/errorHandler.js

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode ?? 500;
  let message    = err.message ?? "Internal Server Error";

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    message     = `${field} already exists`;
    statusCode  = 409;
  }

  // Mongoose validation
  if (err.name === "ValidationError") {
    message    = Object.values(err.errors).map((e) => e.message).join(", ");
    statusCode = 400;
  }

  // JWT
  if (err.name === "JsonWebTokenError")  { message = "Invalid token";  statusCode = 401; }
  if (err.name === "TokenExpiredError")  { message = "Token expired";  statusCode = 401; }
  if (err.name === "CastError")          { message = "Resource not found"; statusCode = 404; }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
};

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { AppError, errorHandler, asyncHandler };

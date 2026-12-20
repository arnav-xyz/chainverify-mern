/**
 * Centralized Express error-handling middleware.
 * Formats Mongoose validation, cast, and duplicate-key errors cleanly as JSON.
 */
const errorHandler = (err, req, res, next) => {
  // Handle Mongoose schema validation errors (e.g., missing/invalid fields)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: 'Validation failed.',
      details: messages,
    });
  }

  // Handle invalid MongoDB ObjectId cast errors
  if (err.name === 'CastError') {
    return res.status(400).json({
      error: `Invalid value for field '${err.path}'.`,
    });
  }

  // Handle MongoDB duplicate key errors (unique index violation)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {}).join(', ');
    return res.status(400).json({
      error: `Duplicate value detected for unique field: ${duplicateField}.`,
    });
  }

  // Handle malformed JSON request bodies
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON payload.',
    });
  }

  console.error('[Server Error]', err);

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    error: err.message || 'Internal server error.',
  });
};

module.exports = errorHandler;

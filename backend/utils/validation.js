const Joi = require('joi');

/**
 * Validation schemas for different API endpoints
 */
const validationSchemas = {
  // Stock quote validation
  stockQuote: Joi.object({
    symbol: Joi.string().required().min(1).max(10).pattern(/^[A-Z]+$/),
    provider: Joi.string().valid('alphavantage', 'yahoo', 'finnhub').default('alphavantage')
  }),

  // Multiple stock symbols validation
  stockSymbols: Joi.object({
    symbols: Joi.string().required().min(1).max(500),
    sector: Joi.string().optional().min(1).max(50),
    provider: Joi.string().valid('alphavantage', 'yahoo', 'finnhub').default('alphavantage')
  }),

  // Historical data validation
  historicalData: Joi.object({
    symbol: Joi.string().required().min(1).max(10).pattern(/^[A-Z]+$/),
    period: Joi.string().valid('1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max').default('1mo'),
    interval: Joi.string().valid('1m', '2m', '5m', '15m', '30m', '60m', '90m', '1h', '1d', '5d', '1wk', '1mo', '3mo').default('1d'),
    provider: Joi.string().valid('alphavantage', 'yahoo').default('alphavantage')
  }),

  // User login validation
  userLogin: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
  }),

  // User registration validation
  userRegistration: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    name: Joi.string().min(1).max(100).required()
  }),

  // Stock summary validation
  stockSummary: Joi.object({
    symbols: Joi.array().items(Joi.string().min(1).max(10).pattern(/^[A-Z]+$/)).min(1).max(20).required(),
    date: Joi.date().iso().optional().default(() => new Date()),
    format: Joi.string().valid('json', 'text', 'html').default('json')
  }),

  // Watchlist validation
  watchlist: Joi.object({
    symbols: Joi.array().items(Joi.string().min(1).max(10).pattern(/^[A-Z]+$/)).min(1).max(50).required(),
    name: Joi.string().min(1).max(100).optional().default('My Watchlist')
  })
};

/**
 * Middleware to validate request body
 * @param {string} schemaName - Name of the validation schema to use
 * @returns {Function} Express middleware function
 */
function validateBody(schemaName) {
  return (req, res, next) => {
    const schema = validationSchemas[schemaName];
    if (!schema) {
      return res.status(500).json({ error: 'Invalid validation schema' });
    }

    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    // Replace validated data
    req.body = value;
    next();
  };
}

/**
 * Middleware to validate request query parameters
 * @param {string} schemaName - Name of the validation schema to use
 * @returns {Function} Express middleware function
 */
function validateQuery(schemaName) {
  return (req, res, next) => {
    const schema = validationSchemas[schemaName];
    if (!schema) {
      return res.status(500).json({ error: 'Invalid validation schema' });
    }

    const { error, value } = schema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    // Replace validated query data
    req.query = value;
    next();
  };
}

/**
 * Middleware to validate request parameters
 * @param {string} schemaName - Name of the validation schema to use
 * @returns {Function} Express middleware function
 */
function validateParams(schemaName) {
  return (req, res, next) => {
    const schema = validationSchemas[schemaName];
    if (!schema) {
      return res.status(500).json({ error: 'Invalid validation schema' });
    }

    const { error, value } = schema.validate(req.params);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    // Replace validated params data
    req.params = value;
    next();
  };
}

/**
 * Helper function to validate a single value against a schema
 * @param {string} schemaName - Name of the validation schema to use
 * @param {any} value - Value to validate
 * @returns {Object} Validation result with error and value properties
 */
function validateValue(schemaName, value) {
  const schema = validationSchemas[schemaName];
  if (!schema) {
    throw new Error('Invalid validation schema');
  }
  return schema.validate(value);
}

module.exports = {
  validationSchemas,
  validateBody,
  validateQuery,
  validateParams,
  validateValue
};

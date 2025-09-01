/**
 * Custom error class for API errors
 */
class ApiError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

/**
 * Common error types with predefined status codes and messages
 */
const ErrorTypes = {
  BAD_REQUEST: (message = 'Bad request', details = null) => 
    new ApiError(message, 400, details),
  
  UNAUTHORIZED: (message = 'Unauthorized', details = null) => 
    new ApiError(message, 401, details),
  
  FORBIDDEN: (message = 'Forbidden', details = null) => 
    new ApiError(message, 403, details),
  
  NOT_FOUND: (message = 'Resource not found', details = null) => 
    new ApiError(message, 404, details),
  
  CONFLICT: (message = 'Resource conflict', details = null) => 
    new ApiError(message, 409, details),
  
  RATE_LIMIT_EXCEEDED: (message = 'Rate limit exceeded', details = null) => 
    new ApiError(message, 429, details),
  
  INTERNAL_SERVER_ERROR: (message = 'Internal server error', details = null) => 
    new ApiError(message, 500, details),
  
  SERVICE_UNAVAILABLE: (message = 'Service temporarily unavailable', details = null) => 
    new ApiError(message, 503, details),
  
  GATEWAY_TIMEOUT: (message = 'Gateway timeout', details = null) => 
    new ApiError(message, 504, details)
};

/**
 * Error handler middleware for Express
 */
function errorHandler(err, req, res, next) {
  // Log error for debugging
  console.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Handle known API errors
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        statusCode: err.statusCode,
        timestamp: err.timestamp,
        path: req.path,
        ...(err.details && { details: err.details })
      }
    });
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        statusCode: 400,
        timestamp: new Date().toISOString(),
        path: req.path,
        details: err.details || err.message
      }
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: {
        message: 'Invalid token',
        statusCode: 401,
        timestamp: new Date().toISOString(),
        path: req.path
      }
    });
  }

  // Handle JWT expiration
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: {
        message: 'Token expired',
        statusCode: 401,
        timestamp: new Date().toISOString(),
        path: req.path
      }
    });
  }

  // Handle rate limiting errors
  if (err.status === 429) {
    return res.status(429).json({
      error: {
        message: 'Too many requests',
        statusCode: 429,
        timestamp: new Date().toISOString(),
        path: req.path,
        retryAfter: err.headers?.['retry-after'] || 60
      }
    });
  }

  // Handle network/API errors
  if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
    return res.status(503).json({
      error: {
        message: 'External service unavailable',
        statusCode: 503,
        timestamp: new Date().toISOString(),
        path: req.path
      }
    });
  }

  // Handle timeout errors
  if (err.code === 'ETIMEDOUT') {
    return res.status(504).json({
      error: {
        message: 'Request timeout',
        statusCode: 504,
        timestamp: new Date().toISOString(),
        path: req.path
      }
    });
  }

  // Default error response
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error';
  
  res.status(statusCode).json({
    error: {
      message: process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
      statusCode,
      timestamp: new Date().toISOString(),
      path: req.path,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
}

/**
 * Async error wrapper to catch async errors in Express routes
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Create a standardized error response
 */
function createErrorResponse(message, statusCode = 500, details = null) {
  return {
    error: {
      message,
      statusCode,
      timestamp: new Date().toISOString(),
      ...(details && { details })
    }
  };
}

/**
 * Create a standardized success response
 */
function createSuccessResponse(data, message = 'Success', statusCode = 200) {
  return {
    success: true,
    message,
    statusCode,
    timestamp: new Date().toISOString(),
    data
  };
}

module.exports = {
  ApiError,
  ErrorTypes,
  errorHandler,
  asyncHandler,
  createErrorResponse,
  createSuccessResponse
};

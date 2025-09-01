const userService = require('../services/userService');
const { ErrorTypes, createErrorResponse } = require('../utils/errorHandler');

/**
 * Authentication middleware to protect private routes
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
async function authenticateToken(req, res, next) {
  try {
    // Get token from various sources
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.body.token || 
                  req.query.token;
    
    if (!token) {
      return res.status(401).json(createErrorResponse(
        'Authentication token required',
        401
      ));
    }
    
    // Validate token and get user
    const user = await userService.validateSession(token);
    
    // Attach user to request object
    req.user = user;
    req.token = token;
    
    next();
  } catch (error) {
    console.error('Authentication error:', error.message);
    
    if (error.name === 'ApiError') {
      return res.status(error.statusCode).json(createErrorResponse(
        error.message,
        error.statusCode
      ));
    }
    
    return res.status(401).json(createErrorResponse(
      'Invalid or expired token',
      401
    ));
  }
}

/**
 * Optional authentication middleware - doesn't fail if no token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
async function optionalAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.body.token || 
                  req.query.token;
    
    if (token) {
      const user = await userService.validateSession(token);
      req.user = user;
      req.token = token;
    }
    
    next();
  } catch (error) {
    // Don't fail the request, just continue without user
    console.log('Optional auth failed:', error.message);
    next();
  }
}

/**
 * Role-based access control middleware
 * @param {Array<string>} allowedRoles - Array of allowed roles
 * @returns {Function} Middleware function
 */
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(createErrorResponse(
        'Authentication required',
        401
      ));
    }
    
    if (!Array.isArray(allowedRoles)) {
      allowedRoles = [allowedRoles];
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json(createErrorResponse(
        'Insufficient permissions',
        403
      ));
    }
    
    next();
  };
}

/**
 * Rate limiting middleware for specific endpoints
 * @param {number} maxRequests - Maximum requests per window
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Function} Middleware function
 */
function createRateLimiter(maxRequests, windowMs) {
  const requests = new Map();
  
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    if (!requests.has(ip)) {
      requests.set(ip, { count: 1, resetTime: now + windowMs });
    } else {
      const userRequests = requests.get(ip);
      
      if (now > userRequests.resetTime) {
        userRequests.count = 1;
        userRequests.resetTime = now + windowMs;
      } else {
        userRequests.count++;
      }
      
      if (userRequests.count > maxRequests) {
        return res.status(429).json(createErrorResponse(
          'Rate limit exceeded',
          429
        ));
      }
    }
    
    next();
  };
}

/**
 * API key validation middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function validateApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'] || req.query.apiKey || req.body.apiKey;
  
  if (!apiKey) {
    return res.status(401).json(createErrorResponse(
      'API key required',
      401
    ));
  }
  
  // In production, you'd validate against a database of valid API keys
  // For now, we'll accept any non-empty API key
  if (typeof apiKey !== 'string' || apiKey.trim().length === 0) {
    return res.status(401).json(createErrorResponse(
      'Invalid API key',
      401
    ));
  }
  
  req.apiKey = apiKey;
  next();
}

/**
 * Request logging middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function requestLogger(req, res, next) {
  const start = Date.now();
  
  // Log request
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path} - IP: ${req.ip || req.connection.remoteAddress}`);
  
  // Log response
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
  });
  
  next();
}

/**
 * Error logging middleware
 * @param {Object} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function errorLogger(err, req, res, next) {
  console.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });
  
  next(err);
}

module.exports = {
  authenticateToken,
  optionalAuth,
  requireRole,
  createRateLimiter,
  validateApiKey,
  requestLogger,
  errorLogger
};

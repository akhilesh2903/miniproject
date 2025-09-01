const express = require('express');
const router = express.Router();
const userService = require('../services/userService');
const { validateBody, asyncHandler } = require('../utils/validation');
const { createSuccessResponse, createErrorResponse } = require('../utils/errorHandler');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', 
  validateBody('userRegistration'),
  asyncHandler(async (req, res) => {
    const { email, password, name } = req.body;
    
    try {
      const user = await userService.registerUser(email, password, name);
      
      res.status(201).json(createSuccessResponse(
        { user },
        'User registered successfully',
        201
      ));
    } catch (error) {
      console.error('Registration error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and create session
 * @access  Public
 */
router.post('/login',
  validateBody('userLogin'),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    
    try {
      const result = await userService.loginUser(email, password);
      
      res.json(createSuccessResponse(
        result,
        'Login successful'
      ));
    } catch (error) {
      console.error('Login error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user and invalidate session
 * @access  Private
 */
router.post('/logout',
  asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.body.token || 
                  req.query.token;
    
    if (!token) {
      return res.status(400).json(createErrorResponse(
        'Token is required for logout',
        400
      ));
    }
    
    try {
      await userService.logoutUser(token);
      
      res.json(createSuccessResponse(
        null,
        'Logout successful'
      ));
    } catch (error) {
      console.error('Logout error:', error.message);
      // Even if there's an error, we should still return success
      // as the client will discard the token anyway
      res.json(createSuccessResponse(
        null,
        'Logout successful'
      ));
    }
  })
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me',
  asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.query.token;
    
    if (!token) {
      return res.status(401).json(createErrorResponse(
        'Authentication token required',
        401
      ));
    }
    
    try {
      const user = await userService.validateSession(token);
      
      res.json(createSuccessResponse(
        { user },
        'User profile retrieved successfully'
      ));
    } catch (error) {
      console.error('Profile retrieval error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   PUT /api/auth/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put('/preferences',
  asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.body.token;
    
    if (!token) {
      return res.status(401).json(createErrorResponse(
        'Authentication token required',
        401
      ));
    }
    
    try {
      const user = await userService.validateSession(token);
      const { preferences } = req.body;
      
      if (!preferences || typeof preferences !== 'object') {
        return res.status(400).json(createErrorResponse(
          'Preferences object is required',
          400
        ));
      }
      
      const updatedUser = await userService.updateUserPreferences(user.id, preferences);
      
      res.json(createSuccessResponse(
        { user: updatedUser },
        'Preferences updated successfully'
      ));
    } catch (error) {
      console.error('Preferences update error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/auth/watchlist
 * @desc    Get user's watchlist
 * @access  Private
 */
router.get('/watchlist',
  asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.query.token;
    
    if (!token) {
      return res.status(401).json(createErrorResponse(
        'Authentication token required',
        401
      ));
    }
    
    try {
      const user = await userService.validateSession(token);
      const watchlist = await userService.getWatchlist(user.id);
      
      res.json(createSuccessResponse(
        { watchlist },
        'Watchlist retrieved successfully'
      ));
    } catch (error) {
      console.error('Watchlist retrieval error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   POST /api/auth/watchlist
 * @desc    Add stock to user's watchlist
 * @access  Private
 */
router.post('/watchlist',
  asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.body.token;
    
    if (!token) {
      return res.status(401).json(createErrorResponse(
        'Authentication token required',
        401
      ));
    }
    
    try {
      const user = await userService.validateSession(token);
      const { symbol } = req.body;
      
      if (!symbol || typeof symbol !== 'string') {
        return res.status(400).json(createErrorResponse(
          'Valid stock symbol is required',
          400
        ));
      }
      
      const updatedUser = await userService.addToWatchlist(user.id, symbol);
      
      res.json(createSuccessResponse(
        { user: updatedUser },
        'Stock added to watchlist successfully'
      ));
    } catch (error) {
      console.error('Watchlist add error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   DELETE /api/auth/watchlist/:symbol
 * @desc    Remove stock from user's watchlist
 * @access  Private
 */
router.delete('/watchlist/:symbol',
  asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.query.token;
    
    if (!token) {
      return res.status(401).json(createErrorResponse(
        'Authentication token required',
        401
      ));
    }
    
    try {
      const user = await userService.validateSession(token);
      const { symbol } = req.params;
      
      const updatedUser = await userService.removeFromWatchlist(user.id, symbol);
      
      res.json(createSuccessResponse(
        { user: updatedUser },
        'Stock removed from watchlist successfully'
      ));
    } catch (error) {
      console.error('Watchlist remove error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh user session (extend expiration)
 * @access  Private
 */
router.post('/refresh',
  asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || 
                  req.body.token;
    
    if (!token) {
      return res.status(401).json(createErrorResponse(
        'Authentication token required',
        401
      ));
    }
    
    try {
      const user = await userService.validateSession(token);
      
      res.json(createSuccessResponse(
        { user },
        'Session refreshed successfully'
      ));
    } catch (error) {
      console.error('Session refresh error:', error.message);
      throw error;
    }
  })
);

module.exports = router;

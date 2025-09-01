const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const { ErrorTypes } = require('../utils/errorHandler');

/**
 * User service for managing user authentication and data
 * Uses in-memory storage and JSON file backup for simplicity
 */
class UserService {
  constructor() {
    this.users = new Map();
    this.sessions = new Map();
    this.dataFile = path.join(__dirname, '../data/users.json');
    this.sessionsFile = path.join(__dirname, '../data/sessions.json');
    
    // Initialize data directory and load existing data
    this.initializeData();
  }

  /**
   * Initialize data directory and load existing users/sessions
   */
  async initializeData() {
    try {
      const dataDir = path.dirname(this.dataFile);
      await fs.mkdir(dataDir, { recursive: true });
      
      // Load existing users
      try {
        const userData = await fs.readFile(this.dataFile, 'utf8');
        const users = JSON.parse(userData);
        users.forEach(user => {
          this.users.set(user.email, user);
        });
        console.log(`Loaded ${users.length} users from storage`);
      } catch (error) {
        // File doesn't exist or is invalid, start with empty users
        console.log('No existing user data found, starting fresh');
      }

      // Load existing sessions
      try {
        const sessionData = await fs.readFile(this.sessionsFile, 'utf8');
        const sessions = JSON.parse(sessionData);
        sessions.forEach(session => {
          this.sessions.set(session.token, session);
        });
        console.log(`Loaded ${sessions.length} sessions from storage`);
      } catch (error) {
        // File doesn't exist or is invalid, start with empty sessions
        console.log('No existing session data found, starting fresh');
      }
    } catch (error) {
      console.error('Error initializing user data:', error.message);
    }
  }

  /**
   * Save users to JSON file
   */
  async saveUsers() {
    try {
      const usersArray = Array.from(this.users.values());
      await fs.writeFile(this.dataFile, JSON.stringify(usersArray, null, 2));
    } catch (error) {
      console.error('Error saving users:', error.message);
    }
  }

  /**
   * Save sessions to JSON file
   */
  async saveSessions() {
    try {
      const sessionsArray = Array.from(this.sessions.values());
      await fs.writeFile(this.sessionsFile, JSON.stringify(sessionsArray, null, 2));
    } catch (error) {
      console.error('Error saving sessions:', error.message);
    }
  }

  /**
   * Hash password using SHA-256
   * @param {string} password - Plain text password
   * @returns {string} Hashed password
   */
  hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
  }

  /**
   * Generate a random session token
   * @returns {string} Random token
   */
  generateToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Register a new user
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {string} name - User name
   * @returns {Object} Created user object (without password)
   */
  async registerUser(email, password, name) {
    // Validate input
    if (!email || !password || !name) {
      throw ErrorTypes.BAD_REQUEST('Email, password, and name are required');
    }

    if (password.length < 6) {
      throw ErrorTypes.BAD_REQUEST('Password must be at least 6 characters long');
    }

    // Check if user already exists
    if (this.users.has(email)) {
      throw ErrorTypes.CONFLICT('User with this email already exists');
    }

    // Create new user
    const user = {
      id: crypto.randomUUID(),
      email: email.toLowerCase(),
      password: this.hashPassword(password),
      name: name.trim(),
      watchlist: [],
      preferences: {
        emailNotifications: true,
        defaultProvider: 'alphavantage',
        theme: 'light'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Store user
    this.users.set(email, user);
    await this.saveUsers();

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Authenticate user login
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Object} User object and session token
   */
  async loginUser(email, password) {
    // Validate input
    if (!email || !password) {
      throw ErrorTypes.BAD_REQUEST('Email and password are required');
    }

    // Find user
    const user = this.users.get(email.toLowerCase());
    if (!user) {
      throw ErrorTypes.UNAUTHORIZED('Invalid email or password');
    }

    // Check password
    if (user.password !== this.hashPassword(password)) {
      throw ErrorTypes.UNAUTHORIZED('Invalid email or password');
    }

    // Generate session token
    const token = this.generateToken();
    const session = {
      token,
      userId: user.id,
      email: user.email,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
    };

    // Store session
    this.sessions.set(token, session);
    await this.saveSessions();

    // Return user and token
    const { password: _, ...userWithoutPassword } = user;
    return {
      user: userWithoutPassword,
      token,
      expiresAt: session.expiresAt
    };
  }

  /**
   * Logout user by invalidating session
   * @param {string} token - Session token
   */
  async logoutUser(token) {
    if (this.sessions.has(token)) {
      this.sessions.delete(token);
      await this.saveSessions();
    }
  }

  /**
   * Validate session token and get user
   * @param {string} token - Session token
   * @returns {Object} User object if valid
   */
  async validateSession(token) {
    if (!token) {
      throw ErrorTypes.UNAUTHORIZED('No session token provided');
    }

    const session = this.sessions.get(token);
    if (!session) {
      throw ErrorTypes.UNAUTHORIZED('Invalid session token');
    }

    // Check if session has expired
    if (new Date(session.expiresAt) < new Date()) {
      this.sessions.delete(token);
      await this.saveSessions();
      throw ErrorTypes.UNAUTHORIZED('Session has expired');
    }

    // Get user
    const user = this.users.get(session.email);
    if (!user) {
      // Clean up invalid session
      this.sessions.delete(token);
      await this.saveSessions();
      throw ErrorTypes.UNAUTHORIZED('User not found');
    }

    // Extend session
    session.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await this.saveSessions();

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Get user by email
   * @param {string} email - User email
   * @returns {Object} User object (without password)
   */
  async getUserByEmail(email) {
    const user = this.users.get(email.toLowerCase());
    if (!user) {
      throw ErrorTypes.NOT_FOUND('User not found');
    }

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Get user by ID
   * @param {string} userId - User ID
   * @returns {Object} User object (without password)
   */
  async getUserById(userId) {
    const user = Array.from(this.users.values()).find(u => u.id === userId);
    if (!user) {
      throw ErrorTypes.NOT_FOUND('User not found');
    }

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Update user preferences
   * @param {string} userId - User ID
   * @param {Object} preferences - New preferences
   * @returns {Object} Updated user object
   */
  async updateUserPreferences(userId, preferences) {
    const user = Array.from(this.users.values()).find(u => u.id === userId);
    if (!user) {
      throw ErrorTypes.NOT_FOUND('User not found');
    }

    // Update preferences
    user.preferences = { ...user.preferences, ...preferences };
    user.updatedAt = new Date().toISOString();

    // Save changes
    await this.saveUsers();

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Add stock to user's watchlist
   * @param {string} userId - User ID
   * @param {string} symbol - Stock symbol
   * @returns {Object} Updated user object
   */
  async addToWatchlist(userId, symbol) {
    const user = Array.from(this.users.values()).find(u => u.id === userId);
    if (!user) {
      throw ErrorTypes.NOT_FOUND('User not found');
    }

    // Validate symbol
    if (!symbol || typeof symbol !== 'string') {
      throw ErrorTypes.BAD_REQUEST('Valid stock symbol is required');
    }

    const upperSymbol = symbol.toUpperCase();
    
    // Check if already in watchlist
    if (user.watchlist.includes(upperSymbol)) {
      throw ErrorTypes.CONFLICT('Stock already in watchlist');
    }

    // Add to watchlist
    user.watchlist.push(upperSymbol);
    user.updatedAt = new Date().toISOString();

    // Save changes
    await this.saveUsers();

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Remove stock from user's watchlist
   * @param {string} userId - User ID
   * @param {string} symbol - Stock symbol
   * @returns {Object} Updated user object
   */
  async removeFromWatchlist(userId, symbol) {
    const user = Array.from(this.users.values()).find(u => u.id === userId);
    if (!user) {
      throw ErrorTypes.NOT_FOUND('User not found');
    }

    const upperSymbol = symbol.toUpperCase();
    const index = user.watchlist.indexOf(upperSymbol);
    
    if (index === -1) {
      throw ErrorTypes.NOT_FOUND('Stock not found in watchlist');
    }

    // Remove from watchlist
    user.watchlist.splice(index, 1);
    user.updatedAt = new Date().toISOString();

    // Save changes
    await this.saveUsers();

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Get user's watchlist
   * @param {string} userId - User ID
   * @returns {Array} Array of stock symbols
   */
  async getWatchlist(userId) {
    const user = Array.from(this.users.values()).find(u => u.id === userId);
    if (!user) {
      throw ErrorTypes.NOT_FOUND('User not found');
    }

    return user.watchlist;
  }

  /**
   * Clean up expired sessions
   */
  async cleanupExpiredSessions() {
    const now = new Date();
    let cleanedCount = 0;

    for (const [token, session] of this.sessions.entries()) {
      if (new Date(session.expiresAt) < now) {
        this.sessions.delete(token);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      await this.saveSessions();
      console.log(`Cleaned up ${cleanedCount} expired sessions`);
    }
  }

  /**
   * Get all users (for admin purposes)
   * @returns {Array} Array of users without passwords
   */
  async getAllUsers() {
    return Array.from(this.users.values()).map(user => {
      const { password: _, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
  }

  /**
   * Delete user account
   * @param {string} userId - User ID
   */
  async deleteUser(userId) {
    const user = Array.from(this.users.values()).find(u => u.id === userId);
    if (!user) {
      throw ErrorTypes.NOT_FOUND('User not found');
    }

    // Remove user
    this.users.delete(user.email);
    
    // Remove all sessions for this user
    for (const [token, session] of this.sessions.entries()) {
      if (session.userId === userId) {
        this.sessions.delete(token);
      }
    }

    // Save changes
    await this.saveUsers();
    await this.saveSessions();
  }
}

module.exports = new UserService();

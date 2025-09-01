const express = require('express');
const router = express.Router();
const summaryService = require('../services/summaryService');
const userService = require('../services/userService');
const { validateBody, validateQuery, asyncHandler } = require('../utils/validation');
const { createSuccessResponse, createErrorResponse } = require('../utils/errorHandler');

/**
 * @route   POST /api/summary/generate
 * @desc    Generate a daily summary for selected stocks
 * @access  Public (can be restricted to authenticated users)
 */
router.post('/generate',
  validateBody('stockSummary'),
  asyncHandler(async (req, res) => {
    const { symbols, format, date } = req.body;
    
    try {
      const summary = await summaryService.generateDailySummary(symbols, format, date);
      
      res.json(createSuccessResponse(
        { summary },
        'Daily summary generated successfully'
      ));
    } catch (error) {
      console.error('Summary generation error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/summary/generate
 * @desc    Generate a daily summary for selected stocks (GET method for convenience)
 * @access  Public
 */
router.get('/generate',
  validateQuery('stockSummary'),
  asyncHandler(async (req, res) => {
    const { symbols, format, date } = req.query;
    
    try {
      const symbolArray = symbols.split(',').map(s => s.trim().toUpperCase());
      const summaryDate = date ? new Date(date) : new Date();
      
      const summary = await summaryService.generateDailySummary(symbolArray, format, summaryDate);
      
      res.json(createSuccessResponse(
        { summary },
        'Daily summary generated successfully'
      ));
    } catch (error) {
      console.error('Summary generation error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   POST /api/summary/user-watchlist
 * @desc    Generate summary for user's watchlist
 * @access  Private
 */
router.post('/user-watchlist',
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
      const { format = 'json', date } = req.body;
      
      if (user.watchlist.length === 0) {
        return res.status(400).json(createErrorResponse(
          'User watchlist is empty',
          400
        ));
      }
      
      const summaryDate = date ? new Date(date) : new Date();
      const summary = await summaryService.generateDailySummary(
        user.watchlist, 
        format, 
        summaryDate
      );
      
      res.json(createSuccessResponse(
        { 
          summary,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            watchlistCount: user.watchlist.length
          }
        },
        'User watchlist summary generated successfully'
      ));
    } catch (error) {
      console.error('User watchlist summary error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/summary/user-watchlist
 * @desc    Generate summary for user's watchlist (GET method)
 * @access  Private
 */
router.get('/user-watchlist',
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
      const { format = 'json', date } = req.query;
      
      if (user.watchlist.length === 0) {
        return res.status(400).json(createErrorResponse(
          'User watchlist is empty',
          400
        ));
      }
      
      const summaryDate = date ? new Date(date) : new Date();
      const summary = await summaryService.generateDailySummary(
        user.watchlist, 
        format, 
        summaryDate
      );
      
      res.json(createSuccessResponse(
        { 
          summary,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            watchlistCount: user.watchlist.length
          }
        },
        'User watchlist summary generated successfully'
      ));
    } catch (error) {
      console.error('User watchlist summary error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   POST /api/summary/sector/:sector
 * @desc    Generate summary for stocks in a specific sector
 * @access  Public
 */
router.post('/sector/:sector',
  asyncHandler(async (req, res) => {
    const { sector } = req.params;
    const { format = 'json', date, limit = 20 } = req.body;
    
    try {
      // Get sector stocks (this would integrate with stockService in production)
      const sectorStocks = await getSectorStocks(sector, parseInt(limit));
      
      if (sectorStocks.length === 0) {
        return res.status(404).json(createErrorResponse(
          `No stocks found for sector: ${sector}`,
          404
        ));
      }
      
      const symbols = sectorStocks.map(stock => stock.symbol);
      const summaryDate = date ? new Date(date) : new Date();
      
      const summary = await summaryService.generateDailySummary(symbols, format, summaryDate);
      
      res.json(createSuccessResponse(
        { 
          summary,
          sector,
          stockCount: symbols.length
        },
        `Sector summary for ${sector} generated successfully`
      ));
    } catch (error) {
      console.error(`Sector summary error for ${sector}:`, error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/summary/sector/:sector
 * @desc    Generate summary for stocks in a specific sector (GET method)
 * @access  Public
 */
router.get('/sector/:sector',
  asyncHandler(async (req, res) => {
    const { sector } = req.params;
    const { format = 'json', date, limit = 20 } = req.query;
    
    try {
      // Get sector stocks (this would integrate with stockService in production)
      const sectorStocks = await getSectorStocks(sector, parseInt(limit));
      
      if (sectorStocks.length === 0) {
        return res.status(404).json(createErrorResponse(
          `No stocks found for sector: ${sector}`,
          404
        ));
      }
      
      const symbols = sectorStocks.map(stock => stock.symbol);
      const summaryDate = date ? new Date(date) : new Date();
      
      const summary = await summaryService.generateDailySummary(symbols, format, summaryDate);
      
      res.json(createSuccessResponse(
        { 
          summary,
          sector,
          stockCount: symbols.length
        },
        `Sector summary for ${sector} generated successfully`
      ));
    } catch (error) {
      console.error(`Sector summary error for ${sector}:`, error.message);
      throw error;
    }
  })
);

/**
 * @route   POST /api/summary/email-template
 * @desc    Generate email template for stock summary
 * @access  Public
 */
router.post('/email-template',
  validateBody('stockSummary'),
  asyncHandler(async (req, res) => {
    const { symbols, format = 'text', date, emailType = 'daily' } = req.body;
    
    try {
      const summary = await summaryService.generateDailySummary(symbols, format, date);
      
      // Generate email-specific content
      const emailContent = generateEmailContent(summary, emailType);
      
      res.json(createSuccessResponse(
        { 
          summary,
          emailContent,
          emailType,
          symbols: symbols.length
        },
        'Email template generated successfully'
      ));
    } catch (error) {
      console.error('Email template generation error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/summary/formats
 * @desc    Get available summary formats
 * @access  Public
 */
router.get('/formats',
  asyncHandler(async (req, res) => {
    try {
      const formats = [
        {
          id: 'json',
          name: 'JSON',
          description: 'Structured data format for applications',
          contentType: 'application/json'
        },
        {
          id: 'text',
          name: 'Plain Text',
          description: 'Simple text format for email and display',
          contentType: 'text/plain'
        },
        {
          id: 'html',
          name: 'HTML',
          description: 'Rich HTML format for web display and email',
          contentType: 'text/html'
        }
      ];
      
      res.json(createSuccessResponse(
        { formats },
        'Available summary formats retrieved successfully'
      ));
    } catch (error) {
      console.error('Formats error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/summary/cache/clear
 * @desc    Clear summary cache (admin/development endpoint)
 * @access  Public (should be restricted in production)
 */
router.get('/cache/clear',
  asyncHandler(async (req, res) => {
    try {
      summaryService.clearCache();
      
      res.json(createSuccessResponse(
        null,
        'Summary cache cleared successfully'
      ));
    } catch (error) {
      console.error('Summary cache clear error:', error.message);
      throw error;
    }
  })
);

/**
 * Helper method to get sector stocks (demo implementation)
 * @param {string} sector - Sector name
 * @param {number} limit - Maximum number of stocks
 * @returns {Promise<Array>} Array of sector stocks
 */
async function getSectorStocks(sector, limit) {
  const sectorMap = {
    technology: [
      { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology' },
      { symbol: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology' },
      { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Technology' },
      { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Technology' },
      { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Technology' },
      { symbol: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology' },
      { symbol: 'META', name: 'Meta Platforms Inc.', sector: 'Technology' },
      { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Technology' }
    ],
    healthcare: [
      { symbol: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare' },
      { symbol: 'PFE', name: 'Pfizer Inc.', sector: 'Healthcare' },
      { symbol: 'UNH', name: 'UnitedHealth Group Inc.', sector: 'Healthcare' },
      { symbol: 'ABBV', name: 'AbbVie Inc.', sector: 'Healthcare' },
      { symbol: 'TMO', name: 'Thermo Fisher Scientific Inc.', sector: 'Healthcare' }
    ],
    finance: [
      { symbol: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Financial' },
      { symbol: 'BAC', name: 'Bank of America Corp.', sector: 'Financial' },
      { symbol: 'WFC', name: 'Wells Fargo & Company', sector: 'Financial' },
      { symbol: 'GS', name: 'Goldman Sachs Group Inc.', sector: 'Financial' },
      { symbol: 'MS', name: 'Morgan Stanley', sector: 'Financial' }
    ],
    energy: [
      { symbol: 'XOM', name: 'Exxon Mobil Corporation', sector: 'Energy' },
      { symbol: 'CVX', name: 'Chevron Corporation', sector: 'Energy' },
      { symbol: 'COP', name: 'ConocoPhillips', sector: 'Energy' },
      { symbol: 'EOG', name: 'EOG Resources Inc.', sector: 'Energy' }
    ]
  };
  
  const stocks = sectorMap[sector.toLowerCase()] || [];
  return stocks.slice(0, limit);
}

/**
 * Helper method to generate email content
 * @param {Object} summary - Summary data
 * @param {string} emailType - Type of email (daily, weekly, etc.)
 * @returns {Object} Email content in different formats
 */
function generateEmailContent(summary, emailType) {
  const subject = `${emailType.charAt(0).toUpperCase() + emailType.slice(1)} Stock Market Summary - ${new Date().toDateString()}`;
  
  const textBody = summary.textContent || summary.summary ? 
    `Daily Stock Market Summary\n\n` +
    `Market Overview:\n` +
    `• Total Stocks: ${summary.summary.totalStocks}\n` +
    `• Market Sentiment: ${summary.summary.marketSentiment}\n` +
    `• Gainers: ${summary.summary.gainers} | Losers: ${summary.summary.losers}\n\n` +
    `Generated by Daily Stock Market Email Alerts` :
    'Summary content not available';
  
  const htmlBody = summary.htmlContent || 
    `<h1>Daily Stock Market Summary</h1>` +
    `<p>Market Overview:</p>` +
    `<ul>` +
    `<li>Total Stocks: ${summary.summary.totalStocks}</li>` +
    `<li>Market Sentiment: ${summary.summary.marketSentiment}</li>` +
    `<li>Gainers: ${summary.summary.gainers} | Losers: ${summary.summary.losers}</li>` +
    `</ul>` +
    `<p><em>Generated by Daily Stock Market Email Alerts</em></p>`;
  
  return {
    subject,
    textBody,
    htmlBody,
    summary: summary.summary
  };
}

module.exports = router;

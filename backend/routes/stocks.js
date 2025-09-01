const express = require('express');
const router = express.Router();
const stockService = require('../services/stockService');
const { validateQuery, validateParams, asyncHandler } = require('../utils/validation');
const { createSuccessResponse, createErrorResponse } = require('../utils/errorHandler');

/**
 * @route   GET /api/stocks/quote
 * @desc    Get stock quote for a single symbol
 * @access  Public
 */
router.get('/quote',
  validateQuery('stockQuote'),
  asyncHandler(async (req, res) => {
    const { symbol, provider } = req.query;
    
    try {
      const quote = await stockService.getStockQuote(symbol, provider);
      
      res.json(createSuccessResponse(
        { quote },
        'Stock quote retrieved successfully'
      ));
    } catch (error) {
      console.error(`Quote error for ${symbol}:`, error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/stocks/quotes
 * @desc    Get stock quotes for multiple symbols
 * @access  Public
 */
router.get('/quotes',
  validateQuery('stockSymbols'),
  asyncHandler(async (req, res) => {
    const { symbols, provider } = req.query;
    
    try {
      const symbolArray = symbols.split(',').map(s => s.trim().toUpperCase());
      const quotes = await stockService.getMultipleStockQuotes(symbolArray, provider);
      
      res.json(createSuccessResponse(
        { 
          quotes,
          count: quotes.length,
          provider,
          symbols: symbolArray
        },
        'Stock quotes retrieved successfully'
      ));
    } catch (error) {
      console.error('Multiple quotes error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/stocks/sector/:sector
 * @desc    Get stocks by sector
 * @access  Public
 */
router.get('/sector/:sector',
  asyncHandler(async (req, res) => {
    const { sector } = req.params;
    const { limit = 50 } = req.query;
    
    try {
      const stocks = await stockService.getStocksBySector(sector, parseInt(limit));
      
      res.json(createSuccessResponse(
        { 
          stocks,
          sector,
          count: stocks.length,
          limit: parseInt(limit)
        },
        `Stocks for ${sector} sector retrieved successfully`
      ));
    } catch (error) {
      console.error(`Sector stocks error for ${sector}:`, error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/stocks/history/:symbol
 * @desc    Get historical data for a stock
 * @access  Public
 */
router.get('/history/:symbol',
  validateParams('historicalData'),
  asyncHandler(async (req, res) => {
    const { symbol } = req.params;
    const { period, interval } = req.query;
    
    try {
      const history = await stockService.getHistoricalData(symbol, period, interval);
      
      res.json(createSuccessResponse(
        { history },
        `Historical data for ${symbol} retrieved successfully`
      ));
    } catch (error) {
      console.error(`History error for ${symbol}:`, error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/stocks/search
 * @desc    Search for stocks by name or symbol
 * @access  Public
 */
router.get('/search',
  asyncHandler(async (req, res) => {
    const { q, limit = 20 } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json(createErrorResponse(
        'Search query must be at least 2 characters long',
        400
      ));
    }
    
    try {
      // For demo purposes, return a simple search result
      // In production, you'd integrate with a real stock search API
      const searchResults = this.searchStocks(q.trim(), parseInt(limit));
      
      res.json(createSuccessResponse(
        { 
          results: searchResults,
          query: q.trim(),
          count: searchResults.length
        },
        'Stock search completed successfully'
      ));
    } catch (error) {
      console.error('Stock search error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/stocks/popular
 * @desc    Get popular/most traded stocks
 * @access  Public
 */
router.get('/popular',
  asyncHandler(async (req, res) => {
    const { limit = 20 } = req.query;
    
    try {
      const popularSymbols = [
        'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NVDA', 'META', 'NFLX',
        'JNJ', 'PFE', 'UNH', 'ABBV', 'JPM', 'BAC', 'WFC', 'GS',
        'XOM', 'CVX', 'COP', 'EOG'
      ].slice(0, parseInt(limit));
      
      const quotes = await stockService.getMultipleStockQuotes(popularSymbols);
      
      res.json(createSuccessResponse(
        { 
          stocks: quotes,
          count: quotes.length,
          limit: parseInt(limit)
        },
        'Popular stocks retrieved successfully'
      ));
    } catch (error) {
      console.error('Popular stocks error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/stocks/sectors
 * @desc    Get available sectors
 * @access  Public
 */
router.get('/sectors',
  asyncHandler(async (req, res) => {
    try {
      const sectors = [
        { id: 'technology', name: 'Technology', description: 'Software, hardware, and IT services' },
        { id: 'healthcare', name: 'Healthcare', description: 'Pharmaceuticals, medical devices, and healthcare services' },
        { id: 'finance', name: 'Financial', description: 'Banks, insurance, and financial services' },
        { id: 'energy', name: 'Energy', description: 'Oil, gas, and renewable energy' },
        { id: 'consumer', name: 'Consumer', description: 'Retail, consumer goods, and services' },
        { id: 'industrial', name: 'Industrial', description: 'Manufacturing, construction, and industrial services' },
        { id: 'materials', name: 'Materials', description: 'Chemicals, metals, and building materials' },
        { id: 'utilities', name: 'Utilities', description: 'Electric, gas, and water utilities' }
      ];
      
      res.json(createSuccessResponse(
        { sectors },
        'Available sectors retrieved successfully'
      ));
    } catch (error) {
      console.error('Sectors error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/stocks/market-status
 * @desc    Get current market status and trading hours
 * @access  Public
 */
router.get('/market-status',
  asyncHandler(async (req, res) => {
    try {
      const now = new Date();
      const isWeekend = now.getDay() === 0 || now.getDay() === 6;
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      
      // Simple market hours logic (9:30 AM - 4:00 PM ET, Monday-Friday)
      let marketStatus = 'closed';
      let nextOpen = null;
      let nextClose = null;
      
      if (!isWeekend) {
        const marketOpen = 9 * 60 + 30; // 9:30 AM in minutes
        const marketClose = 16 * 60; // 4:00 PM in minutes
        const currentTime = currentHour * 60 + currentMinute;
        
        if (currentTime >= marketOpen && currentTime < marketClose) {
          marketStatus = 'open';
          nextClose = new Date(now);
          nextClose.setHours(16, 0, 0, 0);
        } else if (currentTime < marketOpen) {
          nextOpen = new Date(now);
          nextOpen.setHours(9, 30, 0, 0);
        } else {
          nextOpen = new Date(now);
          nextOpen.setDate(nextOpen.getDate() + 1);
          nextOpen.setHours(9, 30, 0, 0);
        }
      } else {
        // Weekend - next open is Monday
        const daysUntilMonday = 8 - now.getDay(); // 8 - 0 = 8 (Sunday), 8 - 6 = 2 (Saturday)
        nextOpen = new Date(now);
        nextOpen.setDate(now.getDate() + daysUntilMonday);
        nextOpen.setHours(9, 30, 0, 0);
      }
      
      const marketInfo = {
        status: marketStatus,
        isWeekend,
        currentTime: now.toISOString(),
        nextOpen: nextOpen?.toISOString(),
        nextClose: nextClose?.toISOString(),
        tradingHours: {
          open: '09:30',
          close: '16:00',
          timezone: 'ET'
        }
      };
      
      res.json(createSuccessResponse(
        { market: marketInfo },
        'Market status retrieved successfully'
      ));
    } catch (error) {
      console.error('Market status error:', error.message);
      throw error;
    }
  })
);

/**
 * @route   GET /api/stocks/cache/clear
 * @desc    Clear stock data cache (admin/development endpoint)
 * @access  Public (should be restricted in production)
 */
router.get('/cache/clear',
  asyncHandler(async (req, res) => {
    try {
      stockService.clearCache();
      
      res.json(createSuccessResponse(
        null,
        'Stock cache cleared successfully'
      ));
    } catch (error) {
      console.error('Cache clear error:', error.message);
      throw error;
    }
  })
);

/**
 * Helper method to search stocks (demo implementation)
 * @param {string} query - Search query
 * @param {number} limit - Maximum results
 * @returns {Array} Search results
 */
searchStocks(query, limit) {
  const allStocks = [
    { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology' },
    { symbol: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology' },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Technology' },
    { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Technology' },
    { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Technology' },
    { symbol: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology' },
    { symbol: 'META', name: 'Meta Platforms Inc.', sector: 'Technology' },
    { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Technology' },
    { symbol: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare' },
    { symbol: 'PFE', name: 'Pfizer Inc.', sector: 'Healthcare' },
    { symbol: 'UNH', name: 'UnitedHealth Group Inc.', sector: 'Healthcare' },
    { symbol: 'ABBV', name: 'AbbVie Inc.', sector: 'Healthcare' },
    { symbol: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Financial' },
    { symbol: 'BAC', name: 'Bank of America Corp.', sector: 'Financial' },
    { symbol: 'WFC', name: 'Wells Fargo & Company', sector: 'Financial' },
    { symbol: 'GS', name: 'Goldman Sachs Group Inc.', sector: 'Financial' },
    { symbol: 'XOM', name: 'Exxon Mobil Corporation', sector: 'Energy' },
    { symbol: 'CVX', name: 'Chevron Corporation', sector: 'Energy' },
    { symbol: 'COP', name: 'ConocoPhillips', sector: 'Energy' },
    { symbol: 'EOG', name: 'EOG Resources Inc.', sector: 'Energy' }
  ];
  
  const queryLower = query.toLowerCase();
  const results = allStocks.filter(stock => 
    stock.symbol.toLowerCase().includes(queryLower) ||
    stock.name.toLowerCase().includes(queryLower) ||
    stock.sector.toLowerCase().includes(queryLower)
  );
  
  return results.slice(0, limit);
}

module.exports = router;

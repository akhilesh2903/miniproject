const axios = require('axios');
const { ErrorTypes, asyncHandler } = require('../utils/errorHandler');

/**
 * Stock data service for fetching quotes, historical data, and sector information
 */
class StockService {
  constructor() {
    this.alphaVantageApiKey = process.env.ALPHA_VANTAGE_API_KEY || 'demo';
    this.yahooApiKey = process.env.YAHOO_FINANCE_API_KEY;
    this.baseUrl = 'https://www.alphavantage.co/query';
    
    // Cache for storing recent requests (in-memory for now)
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  /**
   * Get stock quote for a single symbol
   * @param {string} symbol - Stock symbol
   * @param {string} provider - Data provider (alphavantage, yahoo)
   * @returns {Promise<Object>} Stock quote data
   */
  async getStockQuote(symbol, provider = 'alphavantage') {
    const cacheKey = `quote:${symbol}:${provider}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      let quoteData;
      
      if (provider === 'alphavantage') {
        quoteData = await this.fetchAlphaVantageQuote(symbol);
      } else if (provider === 'yahoo' && this.yahooApiKey) {
        quoteData = await this.fetchYahooQuote(symbol);
      } else {
        throw ErrorTypes.BAD_REQUEST('Unsupported provider or missing API key');
      }

      this.setCache(cacheKey, quoteData);
      return quoteData;
    } catch (error) {
      console.error(`Error fetching quote for ${symbol}:`, error.message);
      throw error;
    }
  }

  /**
   * Get stock quotes for multiple symbols
   * @param {Array<string>} symbols - Array of stock symbols
   * @param {string} provider - Data provider
   * @returns {Promise<Array>} Array of stock quotes
   */
  async getMultipleStockQuotes(symbols, provider = 'alphavantage') {
    if (!Array.isArray(symbols) || symbols.length === 0) {
      throw ErrorTypes.BAD_REQUEST('Symbols array is required and cannot be empty');
    }

    if (symbols.length > 20) {
      throw ErrorTypes.BAD_REQUEST('Maximum 20 symbols allowed per request');
    }

    try {
      const quotes = await Promise.allSettled(
        symbols.map(symbol => this.getStockQuote(symbol, provider))
      );

      return quotes.map((result, index) => {
        if (result.status === 'fulfilled') {
          return result.value;
        } else {
          return {
            symbol: symbols[index],
            error: result.reason.message,
            price: null,
            changePercent: null,
            high: null,
            low: null,
            volume: null,
            timestamp: Date.now()
          };
        }
      });
    } catch (error) {
      console.error('Error fetching multiple quotes:', error.message);
      throw error;
    }
  }

  /**
   * Get stocks by sector
   * @param {string} sector - Sector name
   * @param {number} limit - Maximum number of stocks to return
   * @returns {Promise<Array>} Array of stocks in the sector
   */
  async getStocksBySector(sector, limit = 50) {
    const cacheKey = `sector:${sector}:${limit}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      // For demo purposes, return some popular stocks by sector
      // In production, you'd integrate with a real sector API
      const sectorStocks = this.getSectorStocks(sector, limit);
      
      // Fetch quotes for these stocks
      const symbols = sectorStocks.map(stock => stock.symbol);
      const quotes = await this.getMultipleStockQuotes(symbols);
      
      // Combine sector info with quotes
      const result = sectorStocks.map((stock, index) => ({
        ...stock,
        ...quotes[index]
      }));

      this.setCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error(`Error fetching stocks for sector ${sector}:`, error.message);
      throw error;
    }
  }

  /**
   * Get historical data for a stock
   * @param {string} symbol - Stock symbol
   * @param {string} period - Time period (1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max)
   * @param {string} interval - Data interval (1m, 2m, 5m, 15m, 30m, 60m, 90m, 1h, 1d, 5d, 1wk, 1mo, 3mo)
   * @returns {Promise<Object>} Historical data
   */
  async getHistoricalData(symbol, period = '1mo', interval = '1d') {
    const cacheKey = `history:${symbol}:${period}:${interval}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const url = `${this.baseUrl}?function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(symbol)}&apikey=${this.alphaVantageApiKey}&outputsize=compact`;
      
      const response = await axios.get(url, { timeout: 10000 });
      
      if (response.data['Error Message']) {
        throw ErrorTypes.BAD_REQUEST(response.data['Error Message']);
      }

      if (response.data['Note']) {
        throw ErrorTypes.RATE_LIMIT_EXCEEDED(response.data['Note']);
      }

      const timeSeries = response.data['Time Series (Daily)'];
      if (!timeSeries) {
        throw ErrorTypes.NOT_FOUND(`No historical data found for ${symbol}`);
      }

      const data = Object.entries(timeSeries)
        .map(([date, values]) => ({
          date,
          open: parseFloat(values['1. open']) || null,
          high: parseFloat(values['2. high']) || null,
          low: parseFloat(values['3. low']) || null,
          close: parseFloat(values['4. close']) || null,
          volume: parseInt(values['5. volume']) || null
        }))
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(-30); // Last 30 days

      const result = {
        symbol,
        period,
        interval,
        data,
        count: data.length,
        timestamp: Date.now()
      };

      this.setCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error(`Error fetching historical data for ${symbol}:`, error.message);
      if (error instanceof Error && error.name === 'ApiError') {
        throw error;
      }
      throw ErrorTypes.INTERNAL_SERVER_ERROR(`Failed to fetch historical data for ${symbol}`);
    }
  }

  /**
   * Fetch quote from Alpha Vantage API
   * @param {string} symbol - Stock symbol
   * @returns {Promise<Object>} Quote data
   */
  async fetchAlphaVantageQuote(symbol) {
    const url = `${this.baseUrl}?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}&apikey=${this.alphaVantageApiKey}`;
    
    const response = await axios.get(url, { timeout: 10000 });
    
    if (response.data['Error Message']) {
      throw ErrorTypes.BAD_REQUEST(response.data['Error Message']);
    }

    if (response.data['Note']) {
      throw ErrorTypes.RATE_LIMIT_EXCEEDED(response.data['Note']);
    }

    const quote = response.data['Global Quote'];
    if (!quote || Object.keys(quote).length === 0) {
      throw ErrorTypes.NOT_FOUND(`No quote data found for ${symbol}`);
    }

    return {
      symbol: quote['01. symbol'],
      price: parseFloat(quote['05. price']) || null,
      change: parseFloat(quote['09. change']) || null,
      changePercent: quote['10. change percent'] || null,
      changePercentNum: this.parsePercent(quote['10. change percent']) || null,
      high: parseFloat(quote['03. high']) || null,
      low: parseFloat(quote['04. low']) || null,
      volume: parseInt(quote['06. volume']) || null,
      previousClose: parseFloat(quote['08. previous close']) || null,
      open: parseFloat(quote['02. open']) || null,
      lastUpdated: quote['07. latest trading day'] || null,
      provider: 'alphavantage',
      timestamp: Date.now()
    };
  }

  /**
   * Fetch quote from Yahoo Finance API (placeholder for future implementation)
   * @param {string} symbol - Stock symbol
   * @returns {Promise<Object>} Quote data
   */
  async fetchYahooQuote(symbol) {
    // This is a placeholder for Yahoo Finance API integration
    // You would implement the actual Yahoo Finance API call here
    throw ErrorTypes.SERVICE_UNAVAILABLE('Yahoo Finance API not yet implemented');
  }

  /**
   * Get demo sector stocks (for development/testing)
   * @param {string} sector - Sector name
   * @param {number} limit - Maximum number of stocks
   * @returns {Array} Array of sector stocks
   */
  getSectorStocks(sector, limit = 50) {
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

    const stocks = sectorMap[sector.toLowerCase()] || sectorMap.technology;
    return stocks.slice(0, limit);
  }

  /**
   * Parse percentage string to number
   * @param {string} percentStr - Percentage string (e.g., "1.23%")
   * @returns {number|null} Parsed percentage number
   */
  parsePercent(percentStr) {
    if (!percentStr) return null;
    const match = percentStr.match(/(-?\d+\.?\d*)%/);
    return match ? parseFloat(match[1]) : null;
  }

  /**
   * Get data from cache
   * @param {string} key - Cache key
   * @returns {any|null} Cached data or null if expired/not found
   */
  getFromCache(key) {
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    if (Date.now() - cached.timestamp > this.cacheTimeout) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }

  /**
   * Set data in cache
   * @param {string} key - Cache key
   * @param {any} data - Data to cache
   */
  setCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
    
    // Clean up old cache entries if cache gets too large
    if (this.cache.size > 1000) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }
}

module.exports = new StockService();

const stockService = require('./stockService');
const { ErrorTypes } = require('../utils/errorHandler');

/**
 * Summary service for generating daily stock summaries and reports
 */
class SummaryService {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 10 * 60 * 1000; // 10 minutes
  }

  /**
   * Generate a daily summary for selected stocks
   * @param {Array<string>} symbols - Array of stock symbols
   * @param {string} format - Output format (json, text, html)
   * @param {Date} date - Date for summary (defaults to today)
   * @returns {Promise<Object>} Summary data
   */
  async generateDailySummary(symbols, format = 'json', date = new Date()) {
    if (!Array.isArray(symbols) || symbols.length === 0) {
      throw ErrorTypes.BAD_REQUEST('Symbols array is required and cannot be empty');
    }

    if (symbols.length > 20) {
      throw ErrorTypes.BAD_REQUEST('Maximum 20 symbols allowed per summary');
    }

    const cacheKey = `summary:${symbols.sort().join(',')}:${format}:${date.toISOString().split('T')[0]}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    try {
      // Fetch current quotes for all symbols
      const quotes = await stockService.getMultipleStockQuotes(symbols);
      
      // Calculate summary statistics
      const summary = this.calculateSummaryStats(quotes, date);
      
      // Generate formatted output
      const result = {
        summary,
        quotes,
        generatedAt: new Date().toISOString(),
        date: date.toISOString().split('T')[0],
        symbolCount: symbols.length,
        format: format
      };

      // Add formatted content based on requested format
      if (format === 'text') {
        result.textContent = this.generateTextSummary(summary, quotes);
      } else if (format === 'html') {
        result.htmlContent = this.generateHtmlSummary(summary, quotes);
      }

      this.setCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error generating daily summary:', error.message);
      throw error;
    }
  }

  /**
   * Calculate summary statistics from stock quotes
   * @param {Array} quotes - Array of stock quotes
   * @param {Date} date - Summary date
   * @returns {Object} Summary statistics
   */
  calculateSummaryStats(quotes, date) {
    const validQuotes = quotes.filter(quote => !quote.error && quote.price !== null);
    const errorQuotes = quotes.filter(quote => quote.error || quote.price === null);

    if (validQuotes.length === 0) {
      return {
        totalStocks: quotes.length,
        successfulQuotes: 0,
        failedQuotes: quotes.length,
        averagePrice: 0,
        totalChange: 0,
        averageChangePercent: 0,
        gainers: 0,
        losers: 0,
        unchanged: 0,
        totalVolume: 0,
        marketSentiment: 'neutral',
        topGainers: [],
        topLosers: [],
        sectorBreakdown: {},
        timestamp: Date.now()
      };
    }

    // Calculate basic statistics
    const totalPrice = validQuotes.reduce((sum, quote) => sum + (quote.price || 0), 0);
    const averagePrice = totalPrice / validQuotes.length;
    
    const totalChange = validQuotes.reduce((sum, quote) => sum + (quote.change || 0), 0);
    const averageChangePercent = validQuotes.reduce((sum, quote) => sum + (quote.changePercentNum || 0), 0) / validQuotes.length;
    
    const totalVolume = validQuotes.reduce((sum, quote) => sum + (quote.volume || 0), 0);

    // Count gainers, losers, and unchanged
    const gainers = validQuotes.filter(quote => (quote.changePercentNum || 0) > 0).length;
    const losers = validQuotes.filter(quote => (quote.changePercentNum || 0) < 0).length;
    const unchanged = validQuotes.filter(quote => (quote.changePercentNum || 0) === 0).length;

    // Determine market sentiment
    let marketSentiment = 'neutral';
    if (gainers > losers * 1.5) marketSentiment = 'bullish';
    else if (losers > gainers * 1.5) marketSentiment = 'bearish';

    // Get top gainers and losers
    const sortedQuotes = [...validQuotes].sort((a, b) => (b.changePercentNum || 0) - (a.changePercentNum || 0));
    const topGainers = sortedQuotes.slice(0, 3).map(quote => ({
      symbol: quote.symbol,
      changePercent: quote.changePercent,
      changePercentNum: quote.changePercentNum,
      price: quote.price
    }));
    
    const topLosers = sortedQuotes.slice(-3).reverse().map(quote => ({
      symbol: quote.symbol,
      changePercent: quote.changePercent,
      changePercentNum: quote.changePercentNum,
      price: quote.price
    }));

    // Generate sector breakdown (simplified for demo)
    const sectorBreakdown = this.generateSectorBreakdown(validQuotes);

    return {
      totalStocks: quotes.length,
      successfulQuotes: validQuotes.length,
      failedQuotes: errorQuotes.length,
      averagePrice: Math.round(averagePrice * 100) / 100,
      totalChange: Math.round(totalChange * 100) / 100,
      averageChangePercent: Math.round(averageChangePercent * 100) / 100,
      gainers,
      losers,
      unchanged,
      totalVolume: totalVolume.toLocaleString(),
      marketSentiment,
      topGainers,
      topLosers,
      sectorBreakdown,
      timestamp: Date.now()
    };
  }

  /**
   * Generate sector breakdown for stocks
   * @param {Array} quotes - Array of stock quotes
   * @returns {Object} Sector breakdown
   */
  generateSectorBreakdown(quotes) {
    const sectorMap = {
      'AAPL': 'Technology', 'MSFT': 'Technology', 'GOOGL': 'Technology', 'AMZN': 'Technology',
      'TSLA': 'Technology', 'NVDA': 'Technology', 'META': 'Technology', 'NFLX': 'Technology',
      'JNJ': 'Healthcare', 'PFE': 'Healthcare', 'UNH': 'Healthcare', 'ABBV': 'Healthcare',
      'JPM': 'Financial', 'BAC': 'Financial', 'WFC': 'Financial', 'GS': 'Financial',
      'XOM': 'Energy', 'CVX': 'Energy', 'COP': 'Energy', 'EOG': 'Energy'
    };

    const sectorCounts = {};
    const sectorPerformance = {};

    quotes.forEach(quote => {
      const sector = sectorMap[quote.symbol] || 'Other';
      
      if (!sectorCounts[sector]) {
        sectorCounts[sector] = 0;
        sectorPerformance[sector] = { totalChange: 0, count: 0 };
      }
      
      sectorCounts[sector]++;
      sectorPerformance[sector].totalChange += quote.changePercentNum || 0;
      sectorPerformance[sector].count++;
    });

    // Calculate average performance per sector
    Object.keys(sectorPerformance).forEach(sector => {
      const perf = sectorPerformance[sector];
      perf.averageChange = Math.round((perf.totalChange / perf.count) * 100) / 100;
    });

    return {
      counts: sectorCounts,
      performance: sectorPerformance
    };
  }

  /**
   * Generate text summary
   * @param {Object} summary - Summary statistics
   * @param {Array} quotes - Stock quotes
   * @returns {string} Text summary
   */
  generateTextSummary(summary, quotes) {
    const lines = [];
    
    lines.push(`Daily Stock Market Summary - ${new Date().toDateString()}`);
    lines.push('='.repeat(50));
    lines.push('');
    
    // Overview
    lines.push('MARKET OVERVIEW:');
    lines.push(`• Total Stocks Tracked: ${summary.totalStocks}`);
    lines.push(`• Successful Quotes: ${summary.successfulQuotes}`);
    lines.push(`• Failed Quotes: ${summary.failedQuotes}`);
    lines.push(`• Market Sentiment: ${summary.marketSentiment.toUpperCase()}`);
    lines.push('');
    
    // Performance
    lines.push('PERFORMANCE SUMMARY:');
    lines.push(`• Average Price: $${summary.averagePrice}`);
    lines.push(`• Total Change: $${summary.totalChange}`);
    lines.push(`• Average Change: ${summary.averageChangePercent}%`);
    lines.push(`• Gainers: ${summary.gainers} | Losers: ${summary.losers} | Unchanged: ${summary.unchanged}`);
    lines.push(`• Total Volume: ${summary.totalVolume}`);
    lines.push('');
    
    // Top performers
    if (summary.topGainers.length > 0) {
      lines.push('TOP GAINERS:');
      summary.topGainers.forEach(stock => {
        lines.push(`• ${stock.symbol}: ${stock.changePercent} ($${stock.price})`);
      });
      lines.push('');
    }
    
    if (summary.topLosers.length > 0) {
      lines.push('TOP LOSERS:');
      summary.topLosers.forEach(stock => {
        lines.push(`• ${stock.symbol}: ${stock.changePercent} ($${stock.price})`);
      });
      lines.push('');
    }
    
    // Individual stock details
    lines.push('INDIVIDUAL STOCK DETAILS:');
    quotes.forEach(quote => {
      if (quote.error) {
        lines.push(`• ${quote.symbol}: ERROR - ${quote.error}`);
      } else {
        const change = quote.changePercentNum >= 0 ? '+' : '';
        lines.push(`• ${quote.symbol}: $${quote.price} (${change}${quote.changePercent}) | High: $${quote.high || 'N/A'} | Low: $${quote.low || 'N/A'}`);
      }
    });
    
    lines.push('');
    lines.push('Generated by Daily Stock Market Email Alerts');
    lines.push(`Report generated at: ${new Date().toLocaleString()}`);
    
    return lines.join('\n');
  }

  /**
   * Generate HTML summary
   * @param {Object} summary - Summary statistics
   * @param {Array} quotes - Stock quotes
   * @returns {string} HTML summary
   */
  generateHtmlSummary(summary, quotes) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Daily Stock Market Summary</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }
          .container { max-width: 800px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { text-align: center; border-bottom: 2px solid #007bff; padding-bottom: 20px; margin-bottom: 20px; }
          .section { margin-bottom: 25px; }
          .section h3 { color: #007bff; border-bottom: 1px solid #eee; padding-bottom: 5px; }
          .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 15px 0; }
          .stat-card { background: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; }
          .stat-value { font-size: 24px; font-weight: bold; color: #007bff; }
          .stat-label { color: #666; font-size: 14px; }
          .stock-list { list-style: none; padding: 0; }
          .stock-item { padding: 10px; border-bottom: 1px solid #eee; }
          .stock-item:last-child { border-bottom: none; }
          .positive { color: #28a745; }
          .negative { color: #dc3545; }
          .neutral { color: #6c757d; }
          .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Daily Stock Market Summary</h1>
            <p>${new Date().toDateString()}</p>
          </div>
          
          <div class="section">
            <h3>Market Overview</h3>
            <div class="stats-grid">
              <div class="stat-card">
                <div class="stat-value">${summary.totalStocks}</div>
                <div class="stat-label">Total Stocks</div>
              </div>
              <div class="stat-card">
                <div class="stat-value">${summary.successfulQuotes}</div>
                <div class="stat-label">Successful Quotes</div>
              </div>
              <div class="stat-card">
                <div class="stat-value">${summary.marketSentiment}</div>
                <div class="stat-label">Market Sentiment</div>
              </div>
            </div>
          </div>
          
          <div class="section">
            <h3>Performance Summary</h3>
            <div class="stats-grid">
              <div class="stat-card">
                <div class="stat-value">$${summary.averagePrice}</div>
                <div class="stat-label">Average Price</div>
              </div>
              <div class="stat-card">
                <div class="stat-value">${summary.averageChangePercent}%</div>
                <div class="stat-label">Average Change</div>
              </div>
              <div class="stat-card">
                <div class="stat-value">${summary.gainers}/${summary.losers}</div>
                <div class="stat-label">Gainers/Losers</div>
              </div>
            </div>
          </div>
          
          ${summary.topGainers.length > 0 ? `
          <div class="section">
            <h3>Top Gainers</h3>
            <ul class="stock-list">
              ${summary.topGainers.map(stock => `
                <li class="stock-item positive">
                  <strong>${stock.symbol}</strong>: ${stock.changePercent} ($${stock.price})
                </li>
              `).join('')}
            </ul>
          </div>
          ` : ''}
          
          ${summary.topLosers.length > 0 ? `
          <div class="section">
            <h3>Top Losers</h3>
            <ul class="stock-list">
              ${summary.topLosers.map(stock => `
                <li class="stock-item negative">
                  <strong>${stock.symbol}</strong>: ${stock.changePercent} ($${stock.price})
                </li>
              `).join('')}
            </ul>
          </div>
          ` : ''}
          
          <div class="section">
            <h3>Individual Stock Details</h3>
            <ul class="stock-list">
              ${quotes.map(quote => {
                if (quote.error) {
                  return `<li class="stock-item neutral">${quote.symbol}: ERROR - ${quote.error}</li>`;
                } else {
                  const changeClass = (quote.changePercentNum || 0) > 0 ? 'positive' : (quote.changePercentNum || 0) < 0 ? 'negative' : 'neutral';
                  const change = (quote.changePercentNum || 0) >= 0 ? '+' : '';
                  return `
                    <li class="stock-item ${changeClass}">
                      <strong>${quote.symbol}</strong>: $${quote.price} (${change}${quote.changePercent}) | 
                      High: $${quote.high || 'N/A'} | Low: $${quote.low || 'N/A'}
                    </li>
                  `;
                }
              }).join('')}
            </ul>
          </div>
          
          <div class="footer">
            <p>Generated by Daily Stock Market Email Alerts</p>
            <p>Report generated at: ${new Date().toLocaleString()}</p>
          </div>
        </div>
      </body>
      </html>
    `;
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
    if (this.cache.size > 500) {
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

module.exports = new SummaryService();

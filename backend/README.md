# Daily Stock Market Email Alerts - Backend

A production-ready Node.js/Express backend for the Daily Stock Market Email Alerts project. This backend provides comprehensive stock data APIs, user management, and daily summary generation capabilities.

## 🚀 Features

- **Stock Data APIs**: Real-time quotes, historical data, and sector-based stock information
- **User Management**: Registration, authentication, and session management
- **Daily Summaries**: Generate comprehensive stock summaries in multiple formats
- **Caching**: Intelligent caching for improved performance and reduced API calls
- **Security**: Rate limiting, input validation, and secure authentication
- **Multiple Providers**: Support for Alpha Vantage and Yahoo Finance APIs
- **RESTful Design**: Clean, well-documented API endpoints

## 📋 Prerequisites

- Node.js 18.0.0 or higher
- npm or pnpm package manager
- Alpha Vantage API key (free tier available)
- Optional: Yahoo Finance API key

## 🛠️ Installation

1. **Clone or navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or
   pnpm install
   ```

3. **Set up environment variables:**
   ```bash
   # Copy the example environment file
   cp env.example .env
   
   # Edit .env with your configuration
   nano .env
   ```

4. **Configure your API keys:**
   ```env
   ALPHA_VANTAGE_API_KEY=your_actual_api_key_here
   YAHOO_FINANCE_API_KEY=your_yahoo_api_key_here
   ```

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `PORT` | Server port | 3001 | No |
| `NODE_ENV` | Environment (development/production) | development | No |
| `ALPHA_VANTAGE_API_KEY` | Alpha Vantage API key | demo | Yes (for real data) |
| `YAHOO_FINANCE_API_KEY` | Yahoo Finance API key | - | No |
| `RATE_LIMIT_WINDOW_MS` | Rate limiting window (ms) | 900000 (15 min) | No |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | 100 | No |
| `ALLOWED_ORIGINS` | CORS allowed origins | localhost:3000,3001 | No |
| `JWT_SECRET` | JWT signing secret | - | Yes (for production) |
| `SESSION_SECRET` | Session encryption secret | - | Yes (for production) |

### API Keys Setup

1. **Alpha Vantage (Recommended for beginners):**
   - Visit [Alpha Vantage](https://www.alphavantage.co/support/#api-key)
   - Sign up for a free API key
   - Free tier: 5 requests per minute, 500 per day

2. **Yahoo Finance (Optional):**
   - Visit [Yahoo Finance API](https://developer.yahoo.com/finance/)
   - Apply for API access
   - Higher rate limits but requires approval

## 🚀 Running the Backend

### Development Mode
```bash
npm run dev
# or
pnpm dev
```

### Production Mode
```bash
npm start
# or
pnpm start
```

The server will start on `http://localhost:3001` (or your configured PORT).

## 📊 API Endpoints

### Health Check
- `GET /health` - Server health status

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/preferences` - Update user preferences
- `GET /api/auth/watchlist` - Get user's watchlist
- `POST /api/auth/watchlist` - Add stock to watchlist
- `DELETE /api/auth/watchlist/:symbol` - Remove stock from watchlist

### Stock Data
- `GET /api/stocks/quote?symbol=AAPL` - Get single stock quote
- `GET /api/stocks/quotes?symbols=AAPL,MSFT,GOOGL` - Get multiple stock quotes
- `GET /api/stocks/sector/technology` - Get stocks by sector
- `GET /api/stocks/history/AAPL` - Get historical data
- `GET /api/stocks/search?q=apple` - Search stocks
- `GET /api/stocks/popular` - Get popular stocks
- `GET /api/stocks/sectors` - Get available sectors
- `GET /api/stocks/market-status` - Get market status

### Summaries
- `POST /api/summary/generate` - Generate daily summary
- `GET /api/summary/generate?symbols=AAPL,MSFT&format=text` - Generate summary (GET)
- `POST /api/summary/user-watchlist` - Generate user watchlist summary
- `POST /api/summary/sector/technology` - Generate sector summary
- `POST /api/summary/email-template` - Generate email template
- `GET /api/summary/formats` - Get available formats

## 🔐 Authentication

### Public Endpoints
Most stock data endpoints are public and don't require authentication.

### Protected Endpoints
User-specific endpoints require a valid session token:

```bash
# Include token in headers
Authorization: Bearer your_session_token_here

# Or include in request body/query
{
  "token": "your_session_token_here"
}
```

### Getting a Token
1. Register: `POST /api/auth/register`
2. Login: `POST /api/auth/login`
3. Use the returned token for authenticated requests

## 📱 Frontend Integration

### Update Frontend API Calls

Your existing frontend can now use these backend endpoints instead of the current Next.js API routes:

```typescript
// Old (Next.js API)
const response = await fetch('/api/quote?symbol=AAPL');

// New (Backend API)
const response = await fetch('http://localhost:3001/api/stocks/quote?symbol=AAPL');
```

### CORS Configuration
The backend is configured to allow requests from your frontend. Update the `ALLOWED_ORIGINS` in `.env` if needed:

```env
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

## 🗄️ Data Storage

### Current Implementation
- **Users & Sessions**: In-memory storage with JSON file backup
- **Stock Data**: Cached in-memory with configurable TTL
- **No Database Required**: Perfect for development and small-scale deployment

### Production Considerations
For production deployment, consider:
- **Database**: PostgreSQL, MongoDB, or similar
- **Redis**: For session storage and caching
- **File Storage**: AWS S3, Google Cloud Storage for data persistence

## 🚀 Deployment

### Local Development
```bash
npm run dev
```

### Production Deployment

#### Option 1: Standalone Node Server
```bash
# Build and start
npm start

# Use PM2 for process management
npm install -g pm2
pm2 start server.js --name "stock-alerts-backend"
pm2 startup
pm2 save
```

#### Option 2: Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

```bash
docker build -t stock-alerts-backend .
docker run -p 3001:3001 stock-alerts-backend
```

#### Option 3: Vercel Serverless
The backend can be adapted for Vercel serverless functions by:
1. Creating individual API route files in `/api` directory
2. Using Vercel's serverless function format
3. Deploying alongside your frontend

### Environment Variables in Production
- Set all required environment variables
- Use strong, unique secrets for JWT and sessions
- Configure proper CORS origins
- Set appropriate rate limits

## 🔧 Development

### Project Structure
```
backend/
├── middleware/          # Authentication and utility middleware
├── routes/             # API route definitions
├── services/           # Business logic and external API calls
├── utils/              # Validation, error handling, utilities
├── data/               # JSON file storage (auto-created)
├── server.js           # Main server file
├── package.json        # Dependencies and scripts
└── env.example         # Environment variables template
```

### Adding New Features

1. **New API Endpoint:**
   - Add route in appropriate `routes/` file
   - Implement business logic in `services/`
   - Add validation schemas in `utils/validation.js`

2. **New Service:**
   - Create file in `services/` directory
   - Export service instance
   - Import in routes as needed

3. **New Middleware:**
   - Add to `middleware/` directory
   - Import and use in `server.js` or specific routes

### Testing
```bash
# Run tests (when implemented)
npm test

# Manual testing with curl
curl http://localhost:3001/health
curl http://localhost:3001/api/stocks/quote?symbol=AAPL
```

## 📈 Performance & Scaling

### Caching Strategy
- **Stock Quotes**: 5-minute cache to reduce API calls
- **Historical Data**: 10-minute cache for chart data
- **User Data**: In-memory with file persistence
- **Summary Data**: 10-minute cache for generated reports

### Rate Limiting
- **Global**: 100 requests per 15 minutes per IP
- **Configurable**: Adjust via environment variables
- **Per-Endpoint**: Custom limits for specific routes

### Optimization Tips
1. **Use Caching**: Leverage built-in caching for repeated requests
2. **Batch Requests**: Use `/api/stocks/quotes` for multiple symbols
3. **Monitor API Usage**: Track your Alpha Vantage API calls
4. **Implement CDN**: For static assets in production

## 🐛 Troubleshooting

### Common Issues

1. **Port Already in Use:**
   ```bash
   # Find process using port 3001
   lsof -i :3001
   # Kill process
   kill -9 <PID>
   ```

2. **API Key Issues:**
   - Verify API key in `.env` file
   - Check Alpha Vantage rate limits
   - Ensure key has proper permissions

3. **CORS Errors:**
   - Verify `ALLOWED_ORIGINS` in `.env`
   - Check frontend URL matches allowed origins

4. **Data Not Loading:**
   - Check network connectivity
   - Verify API endpoints are accessible
   - Check server logs for errors

### Debug Mode
```bash
# Enable debug logging
NODE_ENV=development npm run dev

# Check logs for detailed error information
```

## 📚 API Documentation

### Request/Response Examples

#### Get Stock Quote
```bash
GET /api/stocks/quote?symbol=AAPL&provider=alphavantage
```

Response:
```json
{
  "success": true,
  "message": "Stock quote retrieved successfully",
  "data": {
    "quote": {
      "symbol": "AAPL",
      "price": 150.25,
      "change": 2.50,
      "changePercent": "+1.69%",
      "high": 152.00,
      "low": 148.75,
      "volume": 45678900
    }
  }
}
```

#### Generate Daily Summary
```bash
POST /api/summary/generate
Content-Type: application/json

{
  "symbols": ["AAPL", "MSFT", "GOOGL"],
  "format": "text",
  "date": "2024-01-15"
}
```

### Error Responses
```json
{
  "error": {
    "message": "Validation failed",
    "statusCode": 400,
    "details": [
      {
        "field": "symbols",
        "message": "Symbols array is required and cannot be empty"
      }
    ]
  }
}
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section
2. Review server logs
3. Verify configuration
4. Check API documentation

## 🔮 Future Enhancements

- [ ] Real-time WebSocket support for live stock updates
- [ ] Email service integration for automated alerts
- [ ] Advanced charting and technical analysis
- [ ] Portfolio tracking and performance metrics
- [ ] Social features and stock discussions
- [ ] Mobile app API endpoints
- [ ] Webhook support for external integrations
- [ ] Advanced caching with Redis
- [ ] Database integration (PostgreSQL/MongoDB)
- [ ] Docker containerization
- [ ] Kubernetes deployment manifests
- [ ] CI/CD pipeline setup
- [ ] Comprehensive test suite
- [ ] API documentation with Swagger/OpenAPI
- [ ] Monitoring and analytics dashboard

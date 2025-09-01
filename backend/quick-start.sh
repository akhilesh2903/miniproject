#!/bin/bash

echo "🚀 Daily Stock Alerts Backend - Quick Start"
echo "============================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    echo "   Please upgrade Node.js: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Check if package.json exists
if [ ! -f "package.json" ]; then
    echo "❌ package.json not found. Please run this script from the backend directory."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Check if .env exists, if not create from example
if [ ! -f ".env" ]; then
    echo "🔧 Creating .env file from template..."
    if [ -f "env.example" ]; then
        cp env.example .env
        echo "✅ .env file created"
        echo "⚠️  Please edit .env file with your API keys before starting the server"
        echo "   - ALPHA_VANTAGE_API_KEY (required for real stock data)"
        echo "   - Other optional settings"
    else
        echo "❌ env.example not found"
        exit 1
    fi
else
    echo "✅ .env file already exists"
fi

# Create data directory
if [ ! -d "data" ]; then
    echo "📁 Creating data directory..."
    mkdir -p data
    echo "✅ Data directory created"
fi

echo ""
echo "🎯 Setup complete! Next steps:"
echo "1. Edit .env file with your API keys"
echo "2. Run: npm run dev (for development)"
echo "3. Run: npm start (for production)"
echo ""
echo "📚 For more information, see README.md"
echo "🌐 Server will run on: http://localhost:3001"
echo "🔗 Health check: http://localhost:3001/health"
echo ""
echo "Happy coding! 🚀"

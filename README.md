# 🌊 MoodWeather Dashboard - The Data Weaver

> **AI for Bharat Hackathon Week 3 Submission**  
> Weaving together global weather patterns and music streaming trends to reveal how environmental conditions influence human musical preferences.

## 🎯 Project Overview

MoodWeather Dashboard is an innovative data visualization platform that combines two seemingly unrelated data sources:

- **🌤️ Global Weather Data** (OpenWeatherMap API)
- **🎵 Music Streaming Trends** (Spotify API)

The result is a fascinating exploration of how weather conditions correlate with music listening habits, mood preferences, and genre popularity across different regions and seasons.

## ✨ What Makes This Special

### Unique Data Combination

- First-of-its-kind correlation between meteorological conditions and musical preferences
- Real-time analysis of weather-music relationships across major global cities
- Historical trend analysis revealing seasonal patterns in music consumption

### Advanced Analytics

- Statistical correlation analysis using Pearson and Spearman coefficients
- Mood score calculation from Spotify's audio features (valence, energy, danceability)
- Pattern recognition for seasonal and weather-driven music trends
- Significance testing to identify meaningful correlations

### Interactive Visualizations

- Real-time weather maps with music mood overlays
- Correlation heatmaps showing strength of weather-music relationships
- Time-series charts revealing historical trends and patterns
- Genre distribution analysis by weather conditions

## 🛠️ Technology Stack

### Frontend

- **React 18** with TypeScript for type-safe development
- **D3.js** for advanced data visualizations and interactive charts
- **Tailwind CSS** for responsive, modern UI design
- **Chart.js** for additional charting capabilities

### Backend

- **Node.js** with Express.js for RESTful API
- **TypeScript** for enhanced developer experience
- **WebSocket** for real-time data streaming
- **Redis** for intelligent caching and performance optimization

### Data & Analytics

- **OpenWeatherMap API** for comprehensive weather data
- **Spotify Web API** for music trends and audio features
- **Custom correlation algorithms** for statistical analysis
- **InfluxDB** for time-series data storage

### Testing & Quality

- **Jest** for unit testing
- **fast-check** for property-based testing (100+ iterations per property)
- **Cypress** for end-to-end testing
- **ESLint + Prettier** for code quality

## 🚀 Key Features

### Real-Time Correlations

- Live weather-music correlation analysis
- Automatic data refresh every 30 minutes
- Real-time dashboard updates without page refresh

### Historical Analysis

- Seasonal pattern recognition and highlighting
- Historical trend visualization with interactive timelines
- Data export functionality for external analysis

### Mobile-First Design

- Responsive layout optimized for all device sizes
- Touch gesture support (pinch-to-zoom, swipe navigation)
- Progressive Web App (PWA) capabilities

### Robust Error Handling

- Graceful degradation with cached data during API outages
- Circuit breaker patterns for external API calls
- Comprehensive offline mode support

## 📊 Correlation Insights

The dashboard reveals fascinating patterns such as:

- **Rainy Weather** ↔ Higher preference for melancholic, acoustic music
- **Sunny Conditions** ↔ Increased listening to upbeat, high-energy tracks
- **Cold Temperatures** ↔ Greater consumption of jazz and classical music
- **High Humidity** ↔ Preference for electronic and ambient genres

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐
│   Weather API   │    │   Spotify API   │
│  (OpenWeather)  │    │                 │
└─────────┬───────┘    └─────────┬───────┘
          │                      │
          └──────────┬───────────┘
                     │
        ┌─────────────┴─────────────┐
        │    Correlation Engine     │
        │   (Statistical Analysis)  │
        └─────────────┬─────────────┘
                      │
        ┌─────────────┴─────────────┐
        │      Data Storage         │
        │    (Time Series DB)       │
        └─────────────┬─────────────┘
                      │
        ┌─────────────┴─────────────┐
        │   Interactive Dashboard   │
        │    (React + D3.js)        │
        └───────────────────────────┘
```

## 🧪 Comprehensive Testing

### Property-Based Testing

- 15 correctness properties validated with fast-check
- 100+ iterations per property test for robust validation
- Smart test data generation for realistic scenarios

### Unit & Integration Testing

- 90%+ code coverage target
- API integration tests with real endpoints
- End-to-end user workflow validation

## 📈 Development Approach

This project showcases **Kiro's spec-driven development methodology**:

1. **Requirements Analysis** - EARS-compliant requirements with INCOSE quality rules
2. **Comprehensive Design** - Detailed architecture with 15 correctness properties
3. **Task-Driven Implementation** - 19 structured implementation tasks
4. **Property-Based Testing** - Formal correctness validation

## 🚀 Quick Start

```bash
# Clone the repository
git clone [repository-url]
cd moodweather-dashboard

# Install dependencies
npm run install-all

# Set up environment variables
cp .env.example .env
# Add your OpenWeatherMap and Spotify API keys

# Start development servers
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## 📝 Environment Variables

```env
# OpenWeatherMap API
OPENWEATHER_API_KEY=your_openweather_api_key

# Spotify API
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret

# Database
REDIS_URL=redis://localhost:6379
INFLUXDB_URL=http://localhost:8086

# Application
NODE_ENV=development
PORT=5000
```

## 🏆 Hackathon Submission

### GitHub Repository

- Complete project code with comprehensive documentation
- `.kiro` directory included showcasing spec-driven development
- Property-based testing implementation
- Mobile-responsive dashboard

### Technical Blog Post

- Published on AWS Builder Center
- Documents problem, solution, and development process
- Showcases how Kiro accelerated development
- Includes code snippets and dashboard screenshots

## 📊 Live Demo

[Dashboard URL will be added after deployment]

## 🤝 Contributing

This project was developed for the AI for Bharat Hackathon using Kiro's spec-driven development approach. The comprehensive requirements, design, and task specifications are available in the `.kiro/specs/` directory.

## 📄 License

MIT License - see LICENSE file for details

---

**Built with ❤️ for AI for Bharat Hackathon Week 3: The Data Weaver Challenge**

_Showcasing how environmental psychology meets data science through innovative visualization and correlation analysis._

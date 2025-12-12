# MoodWeather Data Integration Services

## Overview

The MoodWeather platform integrates multiple data sources to analyze correlations between weather patterns and music listening trends. This directory contains services for weather data collection and music trend analysis.

## Components

### Weather Services

#### WeatherService

Core service that handles:

- OpenWeatherMap API integration
- Rate limiting (1 request per second)
- Redis caching with 30-minute freshness
- Weather condition categorization
- Exponential backoff retry logic
- Data validation using Zod schemas

#### WeatherManager

High-level manager that provides:

- Automatic data refresh every 30 minutes
- Singleton pattern for application-wide access
- Graceful initialization and shutdown
- Error handling and logging

### Music Services

#### MusicService

Core service that handles:

- Spotify Web API integration with OAuth authentication
- Music trend data fetching by region
- Mood score calculation from audio features
- Music genre categorization and distribution analysis
- Rate limiting (100ms between requests)
- In-memory caching with 30-minute freshness
- Error handling and retry mechanisms

#### MusicManager

High-level manager that provides:

- Automatic data refresh every 30 minutes for all regions
- Singleton pattern for application-wide access
- Multi-region music trend monitoring
- Graceful initialization and shutdown
- Cache management and statistics

## API Endpoints

### Weather Endpoints

#### GET /api/weather

Returns current weather data for all monitored cities.

#### GET /api/weather/cities

Returns the list of configured cities.

#### GET /api/weather/:cityId

Returns weather data for a specific city.

### Music Endpoints

#### GET /api/music

Returns music trend data for all monitored regions.

#### GET /api/music/regions

Returns the list of monitored regions.

#### GET /api/music/:region

Returns music trend data for a specific region.

## Configuration

Required environment variables:

- `OPENWEATHER_API_KEY`: Your OpenWeatherMap API key
- `SPOTIFY_CLIENT_ID`: Your Spotify application client ID
- `SPOTIFY_CLIENT_SECRET`: Your Spotify application client secret
- `REDIS_URL`: Redis connection URL (optional, falls back to in-memory caching)

## Monitored Locations

### Weather Cities

The weather service monitors 10 major cities worldwide:

- New York, US
- London, GB
- Tokyo, JP
- Paris, FR
- Sydney, AU
- Mumbai, IN
- São Paulo, BR
- Cairo, EG
- Moscow, RU
- Beijing, CN

### Music Regions

The music service monitors 14 regional markets:

- Global (worldwide trends)
- United States (us)
- United Kingdom (uk)
- Germany (de)
- France (fr)
- Spain (es)
- Italy (it)
- Brazil (br)
- Mexico (mx)
- Canada (ca)
- Australia (au)
- Japan (jp)
- South Korea (kr)
- India (in)

## Data Processing

### Weather Condition Mapping

OpenWeatherMap conditions are mapped to our standardized enum:

- Clear → SUNNY
- Clouds → CLOUDY
- Rain/Drizzle → RAINY
- Thunderstorm → STORMY
- Snow → SNOWY
- Mist/Fog → FOGGY

### Music Genre Categorization

Tracks are categorized into genres based on keywords in track and artist names:

- Pop (pop, mainstream, chart)
- Rock (rock, metal, punk, alternative)
- Hip-Hop (hip hop, rap, trap, drill)
- Electronic (electronic, edm, house, techno, dubstep)
- R&B (r&b, soul, funk)
- Country (country, folk, americana)
- Jazz (jazz, blues, swing)
- Classical (classical, orchestral, symphony)
- Latin (latin, reggaeton, salsa, bachata)
- Indie (indie, alternative, underground)

### Mood Score Calculation

Mood scores are calculated from Spotify audio features:

- Happiness: 60% valence + 30% energy + 10% (1 - acousticness)
- Energy: Direct mapping from Spotify energy feature
- Calmness: Direct mapping from Spotify acousticness feature

## Error Handling

### Weather Service

- API failures trigger exponential backoff retry (up to 3 attempts)
- Network issues fall back to cached data
- Invalid data is rejected with validation errors
- All errors are logged with appropriate detail levels

### Music Service

- OAuth token refresh handled automatically
- Rate limiting with 100ms delays between requests
- API failures fall back to cached data (even if expired)
- Invalid Spotify data is filtered out gracefully
- Comprehensive error logging and monitoring

## Testing

The services include comprehensive property-based tests that validate:

### Weather Service Tests

- Weather condition categorization consistency
- Cache key generation
- Rate limiting behavior
- Data validation integrity

### Music Service Tests

- Music categorization accuracy and consistency
- Genre distribution calculations
- Mood score calculations
- Aggregated mood consistency
- Data validation integrity

Run tests with: `npm test`

### Property-Based Testing

Both services use fast-check for property-based testing with 100+ iterations per property to ensure robustness across the entire input space.

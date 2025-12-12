---
inclusion: fileMatch
fileMatchPattern: '**/api/**/*'
---

# API Integration Standards for MoodWeather Dashboard

## External API Guidelines

### OpenWeatherMap API

- **Base URL**: `https://api.openweathermap.org/data/2.5/`
- **Rate Limit**: 1000 calls/day (free tier), 60 calls/minute
- **Required Parameters**: API key, city coordinates or names
- **Response Format**: JSON with weather conditions, temperature, humidity, pressure

**Implementation Requirements**:

- Implement exponential backoff for rate limiting
- Cache responses for 10 minutes to reduce API calls
- Handle API failures gracefully with cached data
- Validate response data structure before processing

### Spotify Web API

- **Base URL**: `https://api.spotify.com/v1/`
- **Authentication**: OAuth 2.0 Client Credentials flow
- **Rate Limit**: Variable based on endpoint
- **Required Scopes**: None for public data

**Implementation Requirements**:

- Implement OAuth token refresh mechanism
- Use batch requests where possible to minimize API calls
- Cache audio features and track data for 30 minutes
- Handle authentication failures and token expiration

## Data Processing Standards

### Weather Data Normalization

```typescript
interface NormalizedWeatherData {
  cityId: string
  temperature: number // Celsius
  humidity: number // Percentage 0-100
  pressure: number // hPa
  condition: WeatherCondition // Enum
  timestamp: Date
}
```

### Music Data Processing

```typescript
interface ProcessedMusicData {
  region: string
  moodScore: number // Calculated from audio features
  genreDistribution: GenreStats[]
  popularityIndex: number
  timestamp: Date
}
```

## Error Handling Patterns

### Circuit Breaker Implementation

- Open circuit after 5 consecutive failures
- Half-open state after 30 seconds
- Close circuit after 3 successful requests

### Retry Logic

- Maximum 3 retry attempts
- Exponential backoff: 1s, 2s, 4s
- Different strategies for different error types

### Fallback Strategies

- Use cached data for temporary failures
- Provide mock data for development/demo
- Display appropriate user messages for extended outages

## Performance Optimization

### Caching Strategy

- **Weather Data**: 10-minute cache TTL
- **Music Data**: 30-minute cache TTL
- **Correlation Results**: 1-hour cache TTL
- Use Redis for distributed caching in production

### Request Optimization

- Batch API requests where possible
- Implement request deduplication
- Use compression for large responses
- Implement request queuing for rate limiting

## Security Considerations

### API Key Management

- Store API keys in environment variables
- Never commit API keys to version control
- Use different keys for development and production
- Implement key rotation procedures

### Data Privacy

- Do not store personal user data
- Anonymize location data where possible
- Comply with API terms of service
- Implement data retention policies

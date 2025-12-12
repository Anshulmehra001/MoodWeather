---
inclusion: fileMatch
fileMatchPattern: '**/*.test.*'
---

# Testing Strategy for MoodWeather Dashboard

## Property-Based Testing with fast-check

### Configuration Standards

- **Minimum Iterations**: 100 per property test
- **Library**: fast-check for JavaScript/TypeScript
- **Timeout**: 30 seconds per property test
- **Seed**: Use deterministic seeds for reproducible failures

### Property Test Patterns

#### Data Validation Properties

```typescript
// Example: Correlation coefficients must be between -1 and 1
fc.assert(
  fc.property(
    fc.record({
      weather: weatherDataArbitrary,
      music: musicDataArbitrary,
    }),
    (data) => {
      const correlation = calculateCorrelation(data.weather, data.music)
      return correlation >= -1 && correlation <= 1
    }
  ),
  { numRuns: 100 }
)
```

#### Round-Trip Properties

```typescript
// Example: Data serialization/deserialization
fc.assert(
  fc.property(correlationDataArbitrary, (originalData) => {
    const serialized = JSON.stringify(originalData)
    const deserialized = JSON.parse(serialized)
    return deepEqual(originalData, deserialized)
  })
)
```

### Custom Arbitraries

#### Weather Data Generator

```typescript
const weatherDataArbitrary = fc.record({
  temperature: fc.float({ min: -50, max: 50 }),
  humidity: fc.integer({ min: 0, max: 100 }),
  pressure: fc.float({ min: 900, max: 1100 }),
  condition: fc.constantFrom(...Object.values(WeatherCondition)),
})
```

#### Music Data Generator

```typescript
const musicDataArbitrary = fc.record({
  moodScore: fc.float({ min: 0, max: 1 }),
  energy: fc.float({ min: 0, max: 1 }),
  valence: fc.float({ min: 0, max: 1 }),
  genre: fc.constantFrom('pop', 'rock', 'jazz', 'classical', 'electronic'),
})
```

## Unit Testing Standards

### Test Structure

- **Arrange**: Set up test data and mocks
- **Act**: Execute the function under test
- **Assert**: Verify expected outcomes

### Mock Strategy

- Mock external API calls
- Use dependency injection for testability
- Create realistic mock data that matches API schemas
- Avoid over-mocking - test real logic where possible

### Coverage Requirements

- **Minimum**: 80% line coverage
- **Target**: 90% line coverage
- **Critical Paths**: 100% coverage for correlation algorithms
- **Error Handling**: 100% coverage for error scenarios

## Integration Testing

### API Integration Tests

- Test actual API endpoints with rate limiting
- Use test API keys and sandbox environments
- Validate response schemas and data quality
- Test error scenarios and fallback mechanisms

### End-to-End Testing

- Use Cypress for full user workflows
- Test real-time data updates
- Validate visualization rendering
- Test mobile responsiveness

## Performance Testing

### Load Testing

- Test API endpoints under concurrent load
- Validate correlation calculation performance
- Test real-time update scalability
- Monitor memory usage and garbage collection

### Benchmarking

- Correlation algorithm performance benchmarks
- Data processing pipeline benchmarks
- Visualization rendering performance
- Mobile device performance testing

## Test Data Management

### Test Data Generation

- Generate realistic weather patterns
- Create diverse music preference datasets
- Include edge cases and boundary conditions
- Maintain test data versioning

### Data Fixtures

- Store common test scenarios as fixtures
- Include both positive and negative test cases
- Maintain fixtures for different correlation strengths
- Version control test data changes

## Continuous Testing

### Pre-commit Hooks

- Run unit tests before commits
- Validate code formatting and linting
- Check for API key leaks
- Verify test coverage thresholds

### CI/CD Pipeline

- Run full test suite on pull requests
- Execute property tests with extended iterations
- Perform integration tests against staging APIs
- Generate and publish test coverage reports

## Test Documentation

### Property Test Comments

Each property test must include:

```typescript
/**
 * Feature: moodweather-dashboard, Property 2: Correlation Calculation Consistency
 * Validates: Requirements 1.3
 *
 * This property ensures that correlation coefficients calculated between
 * weather patterns and music mood scores always fall within the valid
 * mathematical range of -1 to 1, regardless of input data variations.
 */
```

### Test Naming Conventions

- Unit tests: `describe('ComponentName', () => { it('should do something when condition', () => {}) })`
- Property tests: `describe('Property N: PropertyName', () => {})`
- Integration tests: `describe('Integration: FeatureName', () => {})`

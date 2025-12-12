// Performance test processor for Artillery
const fs = require('fs')

module.exports = {
  // Generate random city IDs for testing
  randomCityId: function (context, events, done) {
    const cities = ['london', 'paris', 'tokyo', 'newyork', 'sydney', 'berlin', 'mumbai', 'toronto']
    context.vars.cityId = cities[Math.floor(Math.random() * cities.length)]
    return done()
  },

  // Generate random date ranges
  randomDateRange: function (context, events, done) {
    const days = [1, 3, 7, 14, 30]
    context.vars.days = days[Math.floor(Math.random() * days.length)]
    return done()
  },

  // Log response times for analysis
  logResponseTime: function (requestParams, response, context, events, done) {
    if (response.statusCode >= 400) {
      console.log(`Error: ${response.statusCode} for ${requestParams.url}`)
    }
    return done()
  },

  // Custom metrics collection
  collectMetrics: function (requestParams, response, context, events, done) {
    const responseTime = response.timings.response

    // Log slow responses
    if (responseTime > 1000) {
      console.log(`Slow response: ${responseTime}ms for ${requestParams.url}`)
    }

    // Collect custom metrics
    events.emit('customStat', 'response_time', responseTime)
    events.emit('customStat', 'status_code', response.statusCode)

    return done()
  },

  // Setup function to prepare test data
  setupTest: function (context, events, done) {
    // Initialize any test data or configuration
    context.vars.testStartTime = Date.now()
    return done()
  },

  // Cleanup function
  teardownTest: function (context, events, done) {
    // Generate performance report
    const testDuration = Date.now() - context.vars.testStartTime
    const report = {
      testDuration,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'test',
    }

    // Save performance results
    fs.writeFileSync('performance-results.json', JSON.stringify(report, null, 2))

    return done()
  },
}

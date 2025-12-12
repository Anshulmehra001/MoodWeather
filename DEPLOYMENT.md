# MoodWeather Dashboard - Deployment Guide

This guide covers the deployment process for the MoodWeather Dashboard application.

## Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ (for local development)
- Required API keys:
  - OpenWeatherMap API key
  - Spotify Web API credentials

## Environment Setup

### 1. Configure Environment Variables

Run the setup script to configure your environment:

```bash
./scripts/setup-secrets.sh
```

Or manually create a `.env` file with the following variables:

```env
# API Configuration
OPENWEATHER_API_KEY=your_openweather_api_key
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret

# Database Configuration
REDIS_URL=redis://redis:6379

# Application Configuration
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://your-domain.com

# Security
JWT_SECRET=your_jwt_secret

# Logging
LOG_LEVEL=info
LOG_FILE_PATH=/app/logs

# Performance
CACHE_TTL=300
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100

# Monitoring
METRICS_ENABLED=true
HEALTH_CHECK_INTERVAL=30000
```

## Deployment Options

### Option 1: Docker Compose (Recommended)

#### Development Deployment

```bash
# Build and start all services
npm run docker:build
npm run docker:up

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```

#### Production Deployment

```bash
# Deploy to production
npm run deploy:production

# Or manually with Docker Compose
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

#### Staging Deployment

```bash
# Deploy to staging
npm run deploy:staging
```

### Option 2: Manual Deployment

#### Build the Application

```bash
# Install dependencies
npm ci

# Build all packages
npm run build

# Run tests
npm run test
```

#### Start Services

```bash
# Start Redis (if not using Docker)
redis-server

# Start backend
cd packages/backend
npm start

# Start frontend (in another terminal)
cd packages/frontend
npm run preview
```

## CI/CD Pipeline

The project includes a GitHub Actions workflow that:

1. **Tests**: Runs unit tests, integration tests, and linting
2. **Security**: Performs vulnerability scanning
3. **Build**: Creates Docker images and pushes to registry
4. **Deploy**: Automatically deploys to staging/production

### Setting up CI/CD

1. **GitHub Secrets**: Add the following secrets to your GitHub repository:
   - `OPENWEATHER_API_KEY`
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
   - `JWT_SECRET`

2. **Registry Access**: The workflow uses GitHub Container Registry (ghcr.io)

3. **Deployment Environments**: Configure staging and production environments in GitHub

## Monitoring and Observability

### Production Monitoring

The production deployment includes:

- **Prometheus**: Metrics collection
- **Grafana**: Visualization dashboards
- **Redis**: Caching and session storage

Access monitoring:

- Grafana: http://localhost:3000 (admin/admin)
- Prometheus: http://localhost:9090

### Health Checks

- Backend health: `GET /health`
- System metrics: `GET /metrics`
- Redis status: Included in health check

### Logging

Logs are structured JSON format and include:

- Application logs: `/app/logs/combined.log`
- Error logs: `/app/logs/error.log`
- Exception logs: `/app/logs/exceptions.log`

## Performance Optimization

### Caching Strategy

- **Redis**: Primary cache for API responses and correlations
- **In-memory fallback**: When Redis is unavailable
- **CDN**: For static assets (configure in production)

### Compression

- **Gzip compression**: Enabled for all text-based responses
- **Image optimization**: Handled by nginx in frontend container
- **API response caching**: 60-second cache for dynamic data

## Security Considerations

### Production Security

- **HTTPS**: Configure SSL/TLS certificates
- **CORS**: Restrict origins in production
- **Rate limiting**: Configured per environment
- **Security headers**: Automatically added

### API Security

- **Rate limiting**: 100 requests per 15 minutes per IP
- **Input validation**: All API inputs validated
- **Error handling**: No sensitive information in error responses

## Scaling

### Horizontal Scaling

```yaml
# docker-compose.prod.yml
services:
  backend:
    deploy:
      replicas: 3

  frontend:
    deploy:
      replicas: 2
```

### Load Balancing

Configure a load balancer (nginx, HAProxy, or cloud provider) to distribute traffic across multiple instances.

## Troubleshooting

### Common Issues

1. **API Rate Limits**: Check API key quotas and rate limiting
2. **Redis Connection**: Verify Redis is running and accessible
3. **Memory Issues**: Monitor container memory usage
4. **CORS Errors**: Check CORS_ORIGIN configuration

### Debug Commands

```bash
# Check container status
docker-compose ps

# View container logs
docker-compose logs backend
docker-compose logs frontend

# Execute commands in container
docker-compose exec backend npm run health-check

# Check Redis connection
docker-compose exec redis redis-cli ping
```

### Rollback

```bash
# Rollback to previous version
npm run deploy:rollback

# Or manually
docker-compose down
docker-compose up -d --scale backend=0
docker-compose up -d
```

## Maintenance

### Regular Tasks

1. **Log Rotation**: Configure log rotation for production
2. **Database Cleanup**: Redis memory management
3. **Security Updates**: Regular dependency updates
4. **Performance Monitoring**: Review metrics and optimize

### Backup Strategy

- **Configuration**: Version control all configuration files
- **Data**: Redis persistence enabled with AOF
- **Logs**: Archive logs regularly

## Support

For deployment issues:

1. Check the logs for error messages
2. Verify all environment variables are set
3. Ensure all required services are running
4. Review the health check endpoints

## Performance Benchmarks

Expected performance metrics:

- **Response Time**: < 200ms for cached responses
- **Throughput**: 1000+ requests/minute per backend instance
- **Memory Usage**: < 512MB per backend container
- **Cache Hit Rate**: > 80% for weather/music data

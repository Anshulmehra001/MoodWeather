#!/bin/bash

# Deployment script for MoodWeather Dashboard
set -e

echo "🚀 MoodWeather Dashboard - Deployment Script"
echo "============================================="

# Configuration
ENVIRONMENT=${1:-production}
BUILD_VERSION=$(date +%Y%m%d-%H%M%S)
DOCKER_REGISTRY=${DOCKER_REGISTRY:-""}
PROJECT_NAME="moodweather-dashboard"

echo "Environment: $ENVIRONMENT"
echo "Build Version: $BUILD_VERSION"
echo ""

# Function to check if required environment variables are set
check_env_vars() {
    local required_vars=("OPENWEATHER_API_KEY" "SPOTIFY_CLIENT_ID" "SPOTIFY_CLIENT_SECRET")
    local missing_vars=()
    
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            missing_vars+=("$var")
        fi
    done
    
    if [ ${#missing_vars[@]} -ne 0 ]; then
        echo "❌ Missing required environment variables:"
        printf '%s\n' "${missing_vars[@]}"
        echo ""
        echo "Please set these variables before deploying."
        exit 1
    fi
}

# Function to build Docker images
build_images() {
    echo "🔨 Building Docker images..."
    
    # Build backend
    echo "Building backend image..."
    docker build -f packages/backend/Dockerfile -t ${PROJECT_NAME}-backend:${BUILD_VERSION} .
    docker tag ${PROJECT_NAME}-backend:${BUILD_VERSION} ${PROJECT_NAME}-backend:latest
    
    # Build frontend
    echo "Building frontend image..."
    docker build -f packages/frontend/Dockerfile -t ${PROJECT_NAME}-frontend:${BUILD_VERSION} .
    docker tag ${PROJECT_NAME}-frontend:${BUILD_VERSION} ${PROJECT_NAME}-frontend:latest
    
    echo "✅ Docker images built successfully"
}

# Function to run tests
run_tests() {
    echo "🧪 Running tests..."
    
    # Run backend tests
    echo "Running backend tests..."
    npm run test:backend --silent
    
    # Run frontend tests
    echo "Running frontend tests..."
    npm run test:frontend --silent
    
    # Run integration tests
    echo "Running integration tests..."
    npm run test:integration --silent
    
    echo "✅ All tests passed"
}

# Function to push images to registry
push_images() {
    if [ -n "$DOCKER_REGISTRY" ]; then
        echo "📤 Pushing images to registry..."
        
        docker tag ${PROJECT_NAME}-backend:${BUILD_VERSION} ${DOCKER_REGISTRY}/${PROJECT_NAME}-backend:${BUILD_VERSION}
        docker tag ${PROJECT_NAME}-frontend:${BUILD_VERSION} ${DOCKER_REGISTRY}/${PROJECT_NAME}-frontend:${BUILD_VERSION}
        
        docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}-backend:${BUILD_VERSION}
        docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}-frontend:${BUILD_VERSION}
        
        echo "✅ Images pushed to registry"
    else
        echo "ℹ️  No Docker registry configured, skipping push"
    fi
}

# Function to deploy to production
deploy_production() {
    echo "🌐 Deploying to production..."
    
    # Stop existing containers
    docker-compose -f docker-compose.yml -f docker-compose.prod.yml down
    
    # Start new containers
    docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
    
    # Wait for services to be healthy
    echo "⏳ Waiting for services to be healthy..."
    sleep 30
    
    # Health check
    if curl -f http://localhost:3001/health > /dev/null 2>&1; then
        echo "✅ Backend health check passed"
    else
        echo "❌ Backend health check failed"
        exit 1
    fi
    
    if curl -f http://localhost:80 > /dev/null 2>&1; then
        echo "✅ Frontend health check passed"
    else
        echo "❌ Frontend health check failed"
        exit 1
    fi
    
    echo "✅ Deployment completed successfully"
}

# Function to deploy to staging
deploy_staging() {
    echo "🧪 Deploying to staging..."
    
    # Use development override for staging
    docker-compose -f docker-compose.yml -f docker-compose.override.yml down
    docker-compose -f docker-compose.yml -f docker-compose.override.yml up -d
    
    echo "✅ Staging deployment completed"
}

# Function to rollback deployment
rollback() {
    echo "🔄 Rolling back deployment..."
    
    # Get previous version
    PREVIOUS_VERSION=$(docker images --format "table {{.Repository}}:{{.Tag}}" | grep ${PROJECT_NAME}-backend | head -2 | tail -1 | cut -d':' -f2)
    
    if [ -n "$PREVIOUS_VERSION" ] && [ "$PREVIOUS_VERSION" != "latest" ]; then
        echo "Rolling back to version: $PREVIOUS_VERSION"
        
        # Update docker-compose to use previous version
        sed -i "s/:latest/:${PREVIOUS_VERSION}/g" docker-compose.yml
        
        # Restart services
        docker-compose down
        docker-compose up -d
        
        echo "✅ Rollback completed"
    else
        echo "❌ No previous version found for rollback"
        exit 1
    fi
}

# Main deployment flow
main() {
    case "$ENVIRONMENT" in
        "production")
            check_env_vars
            run_tests
            build_images
            push_images
            deploy_production
            ;;
        "staging")
            build_images
            deploy_staging
            ;;
        "rollback")
            rollback
            ;;
        *)
            echo "Usage: $0 {production|staging|rollback}"
            echo ""
            echo "Examples:"
            echo "  $0 production    # Deploy to production"
            echo "  $0 staging       # Deploy to staging"
            echo "  $0 rollback      # Rollback to previous version"
            exit 1
            ;;
    esac
}

# Cleanup function
cleanup() {
    echo ""
    echo "🧹 Cleaning up..."
    
    # Remove dangling images
    docker image prune -f
    
    echo "✅ Cleanup completed"
}

# Set trap for cleanup
trap cleanup EXIT

# Run main function
main
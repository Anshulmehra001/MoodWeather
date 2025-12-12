#!/bin/bash

# Setup script for environment secrets
# This script helps configure environment variables for different deployment environments

set -e

echo "🔧 MoodWeather Dashboard - Environment Setup"
echo "============================================="

# Function to prompt for environment variable
prompt_env_var() {
    local var_name=$1
    local description=$2
    local is_secret=${3:-false}
    
    echo ""
    echo "Setting up: $var_name"
    echo "Description: $description"
    
    if [ "$is_secret" = true ]; then
        echo -n "Enter value (input will be hidden): "
        read -s value
        echo ""
    else
        echo -n "Enter value: "
        read value
    fi
    
    export $var_name="$value"
    echo "$var_name=$value" >> .env.local
}

# Create .env.local file
echo "# Generated environment configuration" > .env.local
echo "# Generated on: $(date)" >> .env.local
echo "" >> .env.local

# Prompt for required environment variables
echo "Please provide the following configuration values:"

prompt_env_var "OPENWEATHER_API_KEY" "OpenWeatherMap API key for weather data" true
prompt_env_var "SPOTIFY_CLIENT_ID" "Spotify Web API client ID" false
prompt_env_var "SPOTIFY_CLIENT_SECRET" "Spotify Web API client secret" true
prompt_env_var "JWT_SECRET" "Secret key for JWT token signing" true

# Optional configurations
echo ""
echo "Optional configurations (press Enter to use defaults):"

echo -n "Redis URL (default: redis://localhost:6379): "
read redis_url
redis_url=${redis_url:-redis://localhost:6379}
echo "REDIS_URL=$redis_url" >> .env.local

echo -n "CORS Origin (default: http://localhost:5173): "
read cors_origin
cors_origin=${cors_origin:-http://localhost:5173}
echo "CORS_ORIGIN=$cors_origin" >> .env.local

echo -n "Log Level (default: info): "
read log_level
log_level=${log_level:-info}
echo "LOG_LEVEL=$log_level" >> .env.local

echo ""
echo "✅ Environment configuration complete!"
echo "📁 Configuration saved to .env.local"
echo ""
echo "Next steps:"
echo "1. Review the generated .env.local file"
echo "2. Copy .env.local to .env for local development"
echo "3. Set these variables in your production environment"
echo ""
echo "🚀 You can now run: docker-compose up --build"
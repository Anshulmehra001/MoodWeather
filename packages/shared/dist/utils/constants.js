export const WEATHER_CONDITIONS = {
    SUNNY: 'sunny',
    CLOUDY: 'cloudy',
    RAINY: 'rainy',
    STORMY: 'stormy',
    SNOWY: 'snowy',
    FOGGY: 'foggy'
};
export const MUSIC_GENRES = {
    POP: 'pop',
    ROCK: 'rock',
    JAZZ: 'jazz',
    CLASSICAL: 'classical',
    ELECTRONIC: 'electronic',
    HIP_HOP: 'hip-hop',
    COUNTRY: 'country',
    BLUES: 'blues',
    REGGAE: 'reggae',
    FOLK: 'folk'
};
export const CORRELATION_THRESHOLDS = {
    WEAK: 0.3,
    MODERATE: 0.5,
    STRONG: 0.7,
    VERY_STRONG: 0.9
};
export const API_ENDPOINTS = {
    WEATHER: '/api/weather',
    MUSIC: '/api/music',
    CORRELATIONS: '/api/correlations',
    HEALTH: '/api/health'
};
export const DATA_REFRESH_INTERVALS = {
    WEATHER: 30 * 60 * 1000, // 30 minutes
    MUSIC: 60 * 60 * 1000, // 1 hour
    CORRELATIONS: 15 * 60 * 1000 // 15 minutes
};
export const MAJOR_CITIES = [
    { id: 'nyc', name: 'New York', country: 'US', lat: 40.7128, lon: -74.0060 },
    { id: 'london', name: 'London', country: 'GB', lat: 51.5074, lon: -0.1278 },
    { id: 'tokyo', name: 'Tokyo', country: 'JP', lat: 35.6762, lon: 139.6503 },
    { id: 'paris', name: 'Paris', country: 'FR', lat: 48.8566, lon: 2.3522 },
    { id: 'sydney', name: 'Sydney', country: 'AU', lat: -33.8688, lon: 151.2093 },
    { id: 'mumbai', name: 'Mumbai', country: 'IN', lat: 19.0760, lon: 72.8777 },
    { id: 'sao_paulo', name: 'São Paulo', country: 'BR', lat: -23.5505, lon: -46.6333 },
    { id: 'berlin', name: 'Berlin', country: 'DE', lat: 52.5200, lon: 13.4050 }
];
//# sourceMappingURL=constants.js.map
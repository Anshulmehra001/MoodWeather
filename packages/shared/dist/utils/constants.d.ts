export declare const WEATHER_CONDITIONS: {
    readonly SUNNY: "sunny";
    readonly CLOUDY: "cloudy";
    readonly RAINY: "rainy";
    readonly STORMY: "stormy";
    readonly SNOWY: "snowy";
    readonly FOGGY: "foggy";
};
export declare const MUSIC_GENRES: {
    readonly POP: "pop";
    readonly ROCK: "rock";
    readonly JAZZ: "jazz";
    readonly CLASSICAL: "classical";
    readonly ELECTRONIC: "electronic";
    readonly HIP_HOP: "hip-hop";
    readonly COUNTRY: "country";
    readonly BLUES: "blues";
    readonly REGGAE: "reggae";
    readonly FOLK: "folk";
};
export declare const CORRELATION_THRESHOLDS: {
    readonly WEAK: 0.3;
    readonly MODERATE: 0.5;
    readonly STRONG: 0.7;
    readonly VERY_STRONG: 0.9;
};
export declare const API_ENDPOINTS: {
    readonly WEATHER: "/api/weather";
    readonly MUSIC: "/api/music";
    readonly CORRELATIONS: "/api/correlations";
    readonly HEALTH: "/api/health";
};
export declare const DATA_REFRESH_INTERVALS: {
    readonly WEATHER: number;
    readonly MUSIC: number;
    readonly CORRELATIONS: number;
};
export declare const MAJOR_CITIES: readonly [{
    readonly id: "nyc";
    readonly name: "New York";
    readonly country: "US";
    readonly lat: 40.7128;
    readonly lon: -74.006;
}, {
    readonly id: "london";
    readonly name: "London";
    readonly country: "GB";
    readonly lat: 51.5074;
    readonly lon: -0.1278;
}, {
    readonly id: "tokyo";
    readonly name: "Tokyo";
    readonly country: "JP";
    readonly lat: 35.6762;
    readonly lon: 139.6503;
}, {
    readonly id: "paris";
    readonly name: "Paris";
    readonly country: "FR";
    readonly lat: 48.8566;
    readonly lon: 2.3522;
}, {
    readonly id: "sydney";
    readonly name: "Sydney";
    readonly country: "AU";
    readonly lat: -33.8688;
    readonly lon: 151.2093;
}, {
    readonly id: "mumbai";
    readonly name: "Mumbai";
    readonly country: "IN";
    readonly lat: 19.076;
    readonly lon: 72.8777;
}, {
    readonly id: "sao_paulo";
    readonly name: "São Paulo";
    readonly country: "BR";
    readonly lat: -23.5505;
    readonly lon: -46.6333;
}, {
    readonly id: "berlin";
    readonly name: "Berlin";
    readonly country: "DE";
    readonly lat: 52.52;
    readonly lon: 13.405;
}];
//# sourceMappingURL=constants.d.ts.map
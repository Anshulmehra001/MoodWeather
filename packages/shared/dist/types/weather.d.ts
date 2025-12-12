export declare enum WeatherCondition {
    SUNNY = "sunny",
    CLOUDY = "cloudy",
    RAINY = "rainy",
    STORMY = "stormy",
    SNOWY = "snowy",
    FOGGY = "foggy"
}
export interface WeatherRecord {
    id: string;
    cityId: string;
    cityName: string;
    country: string;
    coordinates: {
        lat: number;
        lon: number;
    };
    weather: {
        temperature: number;
        humidity: number;
        pressure: number;
        condition: WeatherCondition;
        windSpeed: number;
        cloudCover: number;
    };
    timestamp: Date;
}
export interface WeatherData {
    cityId: string;
    cityName: string;
    country: string;
    temperature: number;
    humidity: number;
    pressure: number;
    weatherCondition: string;
    timestamp: Date;
}
//# sourceMappingURL=weather.d.ts.map
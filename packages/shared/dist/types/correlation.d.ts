import { WeatherCondition } from './weather.js';
export interface CorrelationRecord {
    id: string;
    cityId: string;
    weatherCondition: WeatherCondition;
    musicMoodScore: number;
    correlationStrength: number;
    statisticalSignificance: number;
    sampleSize: number;
    timeWindow: {
        start: Date;
        end: Date;
    };
    insights: string[];
}
export interface CorrelationResult {
    cityId: string;
    weatherPattern: string;
    musicMoodScore: number;
    correlationCoefficient: number;
    confidence: number;
    sampleSize: number;
    timestamp: Date;
}
//# sourceMappingURL=correlation.d.ts.map
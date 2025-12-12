import { z } from 'zod';
export const WeatherConditionSchema = z.enum(['sunny', 'cloudy', 'rainy', 'stormy', 'snowy', 'foggy']);
export const CoordinatesSchema = z.object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180)
});
export const WeatherRecordSchema = z.object({
    id: z.string(),
    cityId: z.string(),
    cityName: z.string(),
    country: z.string(),
    coordinates: CoordinatesSchema,
    weather: z.object({
        temperature: z.number(),
        humidity: z.number().min(0).max(100),
        pressure: z.number().positive(),
        condition: WeatherConditionSchema,
        windSpeed: z.number().min(0),
        cloudCover: z.number().min(0).max(100)
    }),
    timestamp: z.date()
});
export const AudioFeaturesSchema = z.object({
    valence: z.number().min(0).max(1),
    energy: z.number().min(0).max(1),
    danceability: z.number().min(0).max(1),
    acousticness: z.number().min(0).max(1),
    tempo: z.number().positive()
});
export const TrackSchema = z.object({
    trackId: z.string(),
    name: z.string(),
    artist: z.string(),
    genre: z.string(),
    audioFeatures: AudioFeaturesSchema,
    popularity: z.number().min(0).max(100)
});
export const MusicRecordSchema = z.object({
    id: z.string(),
    region: z.string(),
    tracks: z.array(TrackSchema),
    aggregatedMood: z.object({
        happiness: z.number().min(0).max(1),
        energy: z.number().min(0).max(1),
        calmness: z.number().min(0).max(1)
    }),
    timestamp: z.date()
});
export const CorrelationRecordSchema = z.object({
    id: z.string(),
    cityId: z.string(),
    weatherCondition: WeatherConditionSchema,
    musicMoodScore: z.number().min(0).max(1),
    correlationStrength: z.number().min(-1).max(1),
    statisticalSignificance: z.number().min(0).max(1),
    sampleSize: z.number().positive(),
    timeWindow: z.object({
        start: z.date(),
        end: z.date()
    }),
    insights: z.array(z.string())
});
//# sourceMappingURL=validation.js.map
import { z } from 'zod';
export declare const WeatherConditionSchema: z.ZodEnum<["sunny", "cloudy", "rainy", "stormy", "snowy", "foggy"]>;
export declare const CoordinatesSchema: z.ZodObject<{
    lat: z.ZodNumber;
    lon: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    lat: number;
    lon: number;
}, {
    lat: number;
    lon: number;
}>;
export declare const WeatherRecordSchema: z.ZodObject<{
    id: z.ZodString;
    cityId: z.ZodString;
    cityName: z.ZodString;
    country: z.ZodString;
    coordinates: z.ZodObject<{
        lat: z.ZodNumber;
        lon: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        lat: number;
        lon: number;
    }, {
        lat: number;
        lon: number;
    }>;
    weather: z.ZodObject<{
        temperature: z.ZodNumber;
        humidity: z.ZodNumber;
        pressure: z.ZodNumber;
        condition: z.ZodEnum<["sunny", "cloudy", "rainy", "stormy", "snowy", "foggy"]>;
        windSpeed: z.ZodNumber;
        cloudCover: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        temperature: number;
        humidity: number;
        pressure: number;
        condition: "sunny" | "cloudy" | "rainy" | "stormy" | "snowy" | "foggy";
        windSpeed: number;
        cloudCover: number;
    }, {
        temperature: number;
        humidity: number;
        pressure: number;
        condition: "sunny" | "cloudy" | "rainy" | "stormy" | "snowy" | "foggy";
        windSpeed: number;
        cloudCover: number;
    }>;
    timestamp: z.ZodDate;
}, "strip", z.ZodTypeAny, {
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
        condition: "sunny" | "cloudy" | "rainy" | "stormy" | "snowy" | "foggy";
        windSpeed: number;
        cloudCover: number;
    };
    timestamp: Date;
}, {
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
        condition: "sunny" | "cloudy" | "rainy" | "stormy" | "snowy" | "foggy";
        windSpeed: number;
        cloudCover: number;
    };
    timestamp: Date;
}>;
export declare const AudioFeaturesSchema: z.ZodObject<{
    valence: z.ZodNumber;
    energy: z.ZodNumber;
    danceability: z.ZodNumber;
    acousticness: z.ZodNumber;
    tempo: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    valence: number;
    energy: number;
    danceability: number;
    acousticness: number;
    tempo: number;
}, {
    valence: number;
    energy: number;
    danceability: number;
    acousticness: number;
    tempo: number;
}>;
export declare const TrackSchema: z.ZodObject<{
    trackId: z.ZodString;
    name: z.ZodString;
    artist: z.ZodString;
    genre: z.ZodString;
    audioFeatures: z.ZodObject<{
        valence: z.ZodNumber;
        energy: z.ZodNumber;
        danceability: z.ZodNumber;
        acousticness: z.ZodNumber;
        tempo: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        valence: number;
        energy: number;
        danceability: number;
        acousticness: number;
        tempo: number;
    }, {
        valence: number;
        energy: number;
        danceability: number;
        acousticness: number;
        tempo: number;
    }>;
    popularity: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    trackId: string;
    name: string;
    artist: string;
    genre: string;
    audioFeatures: {
        valence: number;
        energy: number;
        danceability: number;
        acousticness: number;
        tempo: number;
    };
    popularity: number;
}, {
    trackId: string;
    name: string;
    artist: string;
    genre: string;
    audioFeatures: {
        valence: number;
        energy: number;
        danceability: number;
        acousticness: number;
        tempo: number;
    };
    popularity: number;
}>;
export declare const MusicRecordSchema: z.ZodObject<{
    id: z.ZodString;
    region: z.ZodString;
    tracks: z.ZodArray<z.ZodObject<{
        trackId: z.ZodString;
        name: z.ZodString;
        artist: z.ZodString;
        genre: z.ZodString;
        audioFeatures: z.ZodObject<{
            valence: z.ZodNumber;
            energy: z.ZodNumber;
            danceability: z.ZodNumber;
            acousticness: z.ZodNumber;
            tempo: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            valence: number;
            energy: number;
            danceability: number;
            acousticness: number;
            tempo: number;
        }, {
            valence: number;
            energy: number;
            danceability: number;
            acousticness: number;
            tempo: number;
        }>;
        popularity: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        trackId: string;
        name: string;
        artist: string;
        genre: string;
        audioFeatures: {
            valence: number;
            energy: number;
            danceability: number;
            acousticness: number;
            tempo: number;
        };
        popularity: number;
    }, {
        trackId: string;
        name: string;
        artist: string;
        genre: string;
        audioFeatures: {
            valence: number;
            energy: number;
            danceability: number;
            acousticness: number;
            tempo: number;
        };
        popularity: number;
    }>, "many">;
    aggregatedMood: z.ZodObject<{
        happiness: z.ZodNumber;
        energy: z.ZodNumber;
        calmness: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        energy: number;
        happiness: number;
        calmness: number;
    }, {
        energy: number;
        happiness: number;
        calmness: number;
    }>;
    timestamp: z.ZodDate;
}, "strip", z.ZodTypeAny, {
    id: string;
    timestamp: Date;
    region: string;
    tracks: {
        trackId: string;
        name: string;
        artist: string;
        genre: string;
        audioFeatures: {
            valence: number;
            energy: number;
            danceability: number;
            acousticness: number;
            tempo: number;
        };
        popularity: number;
    }[];
    aggregatedMood: {
        energy: number;
        happiness: number;
        calmness: number;
    };
}, {
    id: string;
    timestamp: Date;
    region: string;
    tracks: {
        trackId: string;
        name: string;
        artist: string;
        genre: string;
        audioFeatures: {
            valence: number;
            energy: number;
            danceability: number;
            acousticness: number;
            tempo: number;
        };
        popularity: number;
    }[];
    aggregatedMood: {
        energy: number;
        happiness: number;
        calmness: number;
    };
}>;
export declare const CorrelationRecordSchema: z.ZodObject<{
    id: z.ZodString;
    cityId: z.ZodString;
    weatherCondition: z.ZodEnum<["sunny", "cloudy", "rainy", "stormy", "snowy", "foggy"]>;
    musicMoodScore: z.ZodNumber;
    correlationStrength: z.ZodNumber;
    statisticalSignificance: z.ZodNumber;
    sampleSize: z.ZodNumber;
    timeWindow: z.ZodObject<{
        start: z.ZodDate;
        end: z.ZodDate;
    }, "strip", z.ZodTypeAny, {
        start: Date;
        end: Date;
    }, {
        start: Date;
        end: Date;
    }>;
    insights: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    id: string;
    cityId: string;
    weatherCondition: "sunny" | "cloudy" | "rainy" | "stormy" | "snowy" | "foggy";
    musicMoodScore: number;
    correlationStrength: number;
    statisticalSignificance: number;
    sampleSize: number;
    timeWindow: {
        start: Date;
        end: Date;
    };
    insights: string[];
}, {
    id: string;
    cityId: string;
    weatherCondition: "sunny" | "cloudy" | "rainy" | "stormy" | "snowy" | "foggy";
    musicMoodScore: number;
    correlationStrength: number;
    statisticalSignificance: number;
    sampleSize: number;
    timeWindow: {
        start: Date;
        end: Date;
    };
    insights: string[];
}>;
//# sourceMappingURL=validation.d.ts.map
import { WeatherRecord, WeatherData, WeatherCondition } from '../types/weather.js';
import { MusicRecord, Track } from '../types/music.js';
import { CorrelationRecord, CorrelationResult } from '../types/correlation.js';
/**
 * Transform raw weather API response to WeatherRecord
 */
export declare function transformWeatherApiResponse(apiResponse: any, cityId: string): WeatherRecord;
/**
 * Transform WeatherRecord to simplified WeatherData for API responses
 */
export declare function transformWeatherRecordToData(record: WeatherRecord): WeatherData;
/**
 * Map OpenWeatherMap weather conditions to our enum
 */
export declare function mapWeatherCondition(apiCondition: string): WeatherCondition;
/**
 * Calculate mood score from audio features
 */
export declare function calculateMoodScore(audioFeatures: Track['audioFeatures']): number;
/**
 * Calculate aggregated mood from tracks
 */
export declare function calculateAggregatedMood(tracks: Track[]): MusicRecord['aggregatedMood'];
/**
 * Transform Spotify API response to Track
 */
export declare function transformSpotifyTrack(spotifyTrack: any, audioFeatures: any): Track;
/**
 * Normalize temperature to 0-1 range for correlation analysis
 */
export declare function normalizeTemperature(temperature: number): number;
/**
 * Normalize humidity (already 0-100, convert to 0-1)
 */
export declare function normalizeHumidity(humidity: number): number;
/**
 * Normalize pressure for correlation analysis
 */
export declare function normalizePressure(pressure: number): number;
/**
 * Create correlation result from correlation record
 */
export declare function transformCorrelationRecordToResult(record: CorrelationRecord): CorrelationResult;
/**
 * Validate correlation coefficient range
 */
export declare function isValidCorrelationCoefficient(coefficient: number): boolean;
/**
 * Categorize correlation strength
 */
export declare function categorizeCorrelationStrength(coefficient: number): string;
/**
 * Generate unique ID for records
 */
export declare function generateRecordId(prefix: string): string;
//# sourceMappingURL=transformations.d.ts.map
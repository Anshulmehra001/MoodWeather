import { describe, it, expect } from 'vitest';
import { WeatherCondition, WEATHER_CONDITIONS, MAJOR_CITIES } from './index.js';
describe('Shared Package', () => {
    it('exports weather conditions correctly', () => {
        expect(WeatherCondition.SUNNY).toBe('sunny');
        expect(WeatherCondition.RAINY).toBe('rainy');
        expect(WEATHER_CONDITIONS.SUNNY).toBe('sunny');
    });
    it('exports major cities with required properties', () => {
        expect(MAJOR_CITIES.length).toBeGreaterThan(0);
        const nyc = MAJOR_CITIES.find(city => city.id === 'nyc');
        expect(nyc).toBeDefined();
        expect(nyc?.name).toBe('New York');
        expect(nyc?.country).toBe('US');
        expect(typeof nyc?.lat).toBe('number');
        expect(typeof nyc?.lon).toBe('number');
    });
});
//# sourceMappingURL=index.test.js.map
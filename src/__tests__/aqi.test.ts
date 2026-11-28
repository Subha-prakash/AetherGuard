import { describe, expect, it } from 'vitest';
import { fuzzCoordinate, getAqiSeverity } from '../utils/aqi';

describe('AQI severity boundaries and coordinate fuzzing', () => {
  it('maps boundary AQI values (0, 50, 100, 150, 200, 300, 500) to accurate tiers', () => {
    expect(getAqiSeverity(0).tier).toBe('Good');
    expect(getAqiSeverity(50).tier).toBe('Good');
    expect(getAqiSeverity(51).tier).toBe('Moderate');
    expect(getAqiSeverity(100).tier).toBe('Moderate');
    expect(getAqiSeverity(101).tier).toBe('Sensitive');
    expect(getAqiSeverity(150).tier).toBe('Sensitive');
    expect(getAqiSeverity(151).tier).toBe('Unhealthy');
    expect(getAqiSeverity(200).tier).toBe('Unhealthy');
    expect(getAqiSeverity(201).tier).toBe('Hazardous');
    expect(getAqiSeverity(300).tier).toBe('Hazardous');
    expect(getAqiSeverity(500).tier).toBe('Hazardous');
  });

  it('rounds coordinates to 2 decimal places', () => {
    expect(fuzzCoordinate(28.6139)).toBe(28.61);
    expect(fuzzCoordinate(-73.9851)).toBe(-73.99);
  });
});

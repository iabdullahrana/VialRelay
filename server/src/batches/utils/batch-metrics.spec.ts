import { computeExpiryMetrics, haversineDistanceKm, isIsoDateInPast } from './batch-metrics.js';

describe('batch-metrics utilities (Module M6)', () => {
  const fixedNow = new Date('2026-12-01T12:00:00.000Z');

  it('classifies expiryStatus accurately into EXPIRED / CRITICAL / WARNING / OK', () => {
    expect(computeExpiryMetrics('2026-11-30', fixedNow)).toEqual({
      daysUntilExpiry: -1,
      expiryStatus: 'EXPIRED',
    });
    expect(computeExpiryMetrics('2026-12-10', fixedNow)).toEqual({
      daysUntilExpiry: 9,
      expiryStatus: 'CRITICAL',
    });
    expect(computeExpiryMetrics('2027-01-10', fixedNow)).toEqual({
      daysUntilExpiry: 40,
      expiryStatus: 'WARNING',
    });
    expect(computeExpiryMetrics('2027-06-01', fixedNow)).toEqual({
      daysUntilExpiry: 182,
      expiryStatus: 'OK',
    });
    expect(isIsoDateInPast('2026-11-29', fixedNow)).toBe(true);
    expect(isIsoDateInPast('2026-12-01', fixedNow)).toBe(false);
  });

  it('calculates realistic Haversine distances between Pakistani hospitals', () => {
    // Mayo (Lahore) to Services (Lahore) ~ 4 km
    const localKm = haversineDistanceKm(31.5714, 74.3168, 31.5398, 74.3361);
    expect(localKm).toBeGreaterThan(2);
    expect(localKm).toBeLessThan(8);

    // Mayo (Lahore) to PIMS (Islamabad) ~ 260-280 km straight line
    const intercityKm = haversineDistanceKm(31.5714, 74.3168, 33.7026, 73.0551);
    expect(intercityKm).toBeGreaterThan(240);
    expect(intercityKm).toBeLessThan(300);

    // Same coordinates -> 0 km
    expect(haversineDistanceKm(31.5714, 74.3168, 31.5714, 74.3168)).toBe(0);
  });
});

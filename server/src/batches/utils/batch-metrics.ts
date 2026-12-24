export type ExpiryStatus = 'EXPIRED' | 'CRITICAL' | 'WARNING' | 'OK';

export interface ExpiryMetrics {
  daysUntilExpiry: number;
  expiryStatus: ExpiryStatus;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const EARTH_RADIUS_KM = 6371;

export function computeExpiryMetrics(expiryDateIso: string, now: Date = new Date()): ExpiryMetrics {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const parsed = new Date(`${expiryDateIso.slice(0, 10)}T00:00:00.000Z`);
  const expiryUtc = parsed.getTime();
  const daysUntilExpiry = Math.floor((expiryUtc - todayUtc) / MS_PER_DAY);

  let expiryStatus: ExpiryStatus = 'OK';
  if (daysUntilExpiry < 0) {
    expiryStatus = 'EXPIRED';
  } else if (daysUntilExpiry <= 14) {
    expiryStatus = 'CRITICAL';
  } else if (daysUntilExpiry <= 60) {
    expiryStatus = 'WARNING';
  }

  return { daysUntilExpiry, expiryStatus };
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function isIsoDateInPast(expiryDateIso: string, now: Date = new Date()): boolean {
  return computeExpiryMetrics(expiryDateIso, now).daysUntilExpiry < 0;
}

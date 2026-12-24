import { useMemo } from 'react';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Custom hook #4: Computes remaining days, human countdown label, bar fill ratio,
 * and semantic urgency tone for a biologic lot's expiration date.
 */
export function useExpiryCountdown(expiryDateIso, horizonDays = 365) {
  return useMemo(() => {
    if (!expiryDateIso) {
      return {
        daysRemaining: null,
        label: 'Unknown',
        status: 'OK',
        percent: 0,
      };
    }

    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const targetUtc = new Date(`${String(expiryDateIso).slice(0, 10)}T00:00:00.000Z`).getTime();
    const daysRemaining = Math.floor((targetUtc - todayUtc) / MS_PER_DAY);

    let status = 'OK';
    let label = `${daysRemaining}d remaining`;
    if (daysRemaining < 0) {
      status = 'EXPIRED';
      label = `Expired ${Math.abs(daysRemaining)}d ago`;
    } else if (daysRemaining === 0) {
      status = 'CRITICAL';
      label = 'Expires today';
    } else if (daysRemaining <= 14) {
      status = 'CRITICAL';
      label = `${daysRemaining}d left`;
    } else if (daysRemaining <= 60) {
      status = 'WARNING';
      label = `${daysRemaining}d left`;
    }

    const clamped = Math.max(0, Math.min(horizonDays, daysRemaining));
    const percent = Math.round((clamped / horizonDays) * 100);

    return {
      daysRemaining,
      label,
      status,
      percent,
    };
  }, [expiryDateIso, horizonDays]);
}

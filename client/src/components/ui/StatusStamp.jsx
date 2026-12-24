import './ui.css';

const TONE_MAP = {
  REQUESTED: 'cobalt',
  ACCEPTED: 'cobalt',
  IN_TRANSIT: 'amber',
  OUTSTANDING: 'amber',
  OVERDUE: 'vermilion',
  SETTLED: 'sage',
  REJECTED: 'vermilion',
  CANCELLED: 'neutral',
  CRITICAL: 'vermilion',
  EXPIRED: 'vermilion',
  WARNING: 'amber',
  OK: 'sage',
  ACTIVE: 'sage',
  INACTIVE: 'neutral',
};

export function StatusStamp({ status, label }) {
  const normalized = String(status || '').toUpperCase();
  const tone = TONE_MAP[normalized] || 'neutral';
  const text = label || normalized.replaceAll('_', ' ');

  return (
    <span className={`stamp stamp-${tone}`}>
      <span className="stamp-dot" aria-hidden="true" />
      {text}
    </span>
  );
}

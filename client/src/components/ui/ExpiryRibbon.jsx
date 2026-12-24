import { useExpiryCountdown } from '../../hooks/useExpiryCountdown.js';
import './ui.css';

export function ExpiryRibbon({ expiryDate }) {
  const { label, status, percent } = useExpiryCountdown(expiryDate, 365);

  return (
    <div className="expiry-ribbon" title={`Expires ${String(expiryDate || '').slice(0, 10)}`}>
      <div className="expiry-ribbon-meta">
        <span>{String(expiryDate || '—').slice(0, 10)}</span>
        <span className={`expiry-text-${status}`}>{label}</span>
      </div>
      <div className="expiry-ribbon-track" aria-hidden="true">
        <div
          className={`expiry-ribbon-fill expiry-fill-${status}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

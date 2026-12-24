import { Link } from 'react-router-dom';
import { ExpiryRibbon } from '../components/ui/ExpiryRibbon.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { Barcode } from '../components/ui/Barcode.jsx';

export function ModulePlaceholderPage({ eyebrow, title, description, nextModule }) {
  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{description}</p>
        </div>
        <div className="page-actions">
          <StatusStamp status="OK" label={`Scheduled · ${nextModule}`} />
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 24,
          padding: '24px 0',
          borderBottom: '1px solid var(--hairline)',
        }}
      >
        <div>
          <span className="eyebrow">Signature Component · Expiry Ribbon</span>
          <div style={{ marginTop: 12 }}>
            <ExpiryRibbon expiryDate="2027-01-03" />
          </div>
        </div>
        <div>
          <span className="eyebrow">Signature Component · Status Stamps</span>
          <div style={{ marginTop: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <StatusStamp status="REQUESTED" />
            <StatusStamp status="IN_TRANSIT" />
            <StatusStamp status="OVERDUE" />
            <StatusStamp status="SETTLED" />
          </div>
        </div>
        <div>
          <span className="eyebrow">Signature Component · Lot Barcode</span>
          <div style={{ marginTop: 12, maxWidth: 200 }}>
            <Barcode value="VR-ASV-26101" height={30} />
          </div>
        </div>
      </div>

      <div style={{ marginTop: 24, display: 'flex', gap: 10 }}>
        <Link to="/" className="btn btn-sm">
          Landing
        </Link>
        <Link to="/login" className="btn btn-primary btn-sm">
          Sign in route
        </Link>
      </div>
    </section>
  );
}

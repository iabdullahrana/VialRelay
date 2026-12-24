import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { Barcode } from '../components/ui/Barcode.jsx';
import { ExpiryRibbon } from '../components/ui/ExpiryRibbon.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useApi } from '../hooks/useApi.js';
import './pages.css';

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { isNight, toggleTheme } = useTheme();
  const { data: impact } = useApi('/public/impact');

  const valueSaved = impact?.estimatedValueSavedUsd ?? 0;
  const formattedSaved = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(valueSaved);

  return (
    <div className="landing-wrap">
      <header className="landing-nav">
        <div className="landing-wordmark">
          <span className="landing-wordmark-serif">VialRelay</span>
          <span className="eyebrow">Emergency Biologic Clearinghouse</span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={toggleTheme}
            aria-label="Toggle day or night shift theme"
          >
            {isNight ? <Sun size={14} /> : <Moon size={14} />}
            {isNight ? 'Day Shift' : 'Night Shift'}
          </button>
          <Link to={isAuthenticated ? '/dashboard' : '/login'} className="btn btn-primary btn-sm">
            {isAuthenticated ? 'Open Ledger' : 'Pharmacist Sign In'}
            <ArrowRight size={14} />
          </Link>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero-grid">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="eyebrow">Inter-Hospital Custody &amp; IOU Protocol</span>
            <h1 className="landing-headline">
              Borrow life-saving vials tonight. <em>Settle lot-for-lot</em> tomorrow.
            </h1>
            <p className="landing-lede">
              High-cost emergency biologics—snakebite antivenom, rabies immunoglobulin, botulinum
              antitoxin—expire unused across town while an ER runs dry. VialRelay replaces phone
              trees and paper binders with atomic lot borrowing and a regulatory chain-of-custody
              ledger.
            </p>
            <div className="landing-cta-row">
              <Link to={isAuthenticated ? '/network' : '/login'} className="btn btn-primary">
                {isAuthenticated ? 'Launch Emergency Search' : 'Enter Clearinghouse'}
                <ArrowRight size={15} />
              </Link>
              <Link to="/inventory" className="btn">
                Inspect Inventory Ledger
              </Link>
            </div>
          </motion.div>

          <motion.aside
            className="landing-impact-panel"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="eyebrow">Live Network Telemetry · Computed from PostgreSQL</span>
            <div className="landing-impact-number mono">{impact ? formattedSaved : '—'}</div>
            <p className="landing-impact-caption">
              Estimated value of critical biologics actively relayed across partner hospital
              pharmacies instead of expiring idle.
            </p>
            <div style={{ marginTop: 22, paddingTop: 14, borderTop: '1px solid var(--hairline)' }}>
              <ExpiryRibbon expiryDate="2027-01-05" />
            </div>
          </motion.aside>
        </section>

        <section className="landing-stats-row" aria-label="Network summary statistics">
          <div className="landing-stat-cell">
            <span className="eyebrow">Partner Hospitals</span>
            <div className="landing-stat-num">{impact?.hospitalsConnected ?? '—'}</div>
          </div>
          <div className="landing-stat-cell">
            <span className="eyebrow">Biologics Tracked</span>
            <div className="landing-stat-num">{impact?.biologicsTracked ?? '—'}</div>
          </div>
          <div className="landing-stat-cell">
            <span className="eyebrow">Emergency Units Relayed</span>
            <div className="landing-stat-num">{impact?.unitsRelayed ?? '—'}</div>
          </div>
          <div className="landing-stat-cell">
            <span className="eyebrow">IOUs Settled Lot-for-Lot</span>
            <div className="landing-stat-num">{impact?.loansSettled ?? '—'}</div>
          </div>
        </section>

        <section className="landing-protocol">
          <div>
            <span className="eyebrow">Protocol Preview</span>
            <h2
              className="serif"
              style={{ fontSize: '2.2rem', lineHeight: 1.05, margin: '8px 0 12px' }}
            >
              Every vial leaves a tamper-evident custody trail.
            </h2>
            <p
              style={{
                color: 'var(--graphite)',
                fontSize: 13.5,
                maxWidth: 340,
                margin: '0 0 20px',
              }}
            >
              Unauthorized requests are blocked by server guards and never write a success entry to
              the audit ledger.
            </p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
              <StatusStamp status="REQUESTED" />
              <StatusStamp status="IN_TRANSIT" />
              <StatusStamp status="SETTLED" />
            </div>
            <div style={{ maxWidth: 210 }}>
              <Barcode value="VR-2026-00106" height={28} />
            </div>
          </div>

          <div className="landing-steps">
            <div className="landing-step">
              <span className="mono muted">01</span>
              <div>
                <h3 className="landing-step-title">Locate nearest expiring lot</h3>
                <p className="landing-step-desc">
                  Haversine distance ranking surfaces partner hospitals holding the biologic, sorted
                  by proximity and soonest expiration date to cut regional waste.
                </p>
              </div>
            </div>
            <div className="landing-step">
              <span className="mono muted">02</span>
              <div>
                <h3 className="landing-step-title">Reserve with PostgreSQL row locks</h3>
                <p className="landing-step-desc">
                  Accepting an emergency loan runs inside an atomic transaction with pessimistic
                  write locking—two simultaneous ERs can never oversell the last vials.
                </p>
              </div>
            </div>
            <div className="landing-step">
              <span className="mono muted">03</span>
              <div>
                <h3 className="landing-step-title">Settle strictly with fresher stock</h3>
                <p className="landing-step-desc">
                  Replacement IOUs only close when the returned lot matches the biologic, covers the
                  borrowed quantity, and carries a later expiration date.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span className="eyebrow">VialRelay · CS-301L Full-Stack Project</span>
        <span className="eyebrow">React · NestJS · PostgreSQL + TypeORM · GitHub Actions</span>
      </footer>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { Barcode } from '../components/ui/Barcode.jsx';
import { CountUpNumber } from '../components/ui/CountUpNumber.jsx';
import { ExpiryRibbon } from '../components/ui/ExpiryRibbon.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useApi } from '../hooks/useApi.js';
import './pages.css';

const TICKER_ITEMS = [
  'LOAN_REQUESTED · Services → Mayo · 4 vials · Polyvalent Snake Antivenom',
  'LOAN_SETTLED · PIMS ← Holy Family · Lot VR-RAB-26410 · 2 vials',
  'BATCH_UPDATED · Mayo COLD-A2 · Row-lock verified',
  'LOAN_DISPATCHED · Holy Family → Allied · Cold-chain 4.1°C',
  'AUDIT_GUARD · Unauthorized edit blocked · 0 success rows written',
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { isNight, toggleTheme } = useTheme();
  const { data: impact } = useApi('/public/impact');

  const valueSaved = impact?.estimatedValueSavedUsd ?? 0;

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
            <ArrowRight size={14} className="btn-arrow" />
          </Link>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero-grid">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="eyebrow">Inter-Hospital Custody &amp; IOU Protocol</span>
            <h1 className="landing-headline">
              Borrow life-saving vials tonight.{' '}
              <em className="landing-italic-accent">Settle lot-for-lot</em> tomorrow.
            </h1>
            <p className="landing-lede">
              High-cost antivenom, rabies immunoglobulin, and botulinum antitoxin expire idle on one
              pharmacy shelf while a neighboring ER runs dry. VialRelay links regional tertiary
              hospitals on a locked, tamper-evident IOU clearinghouse.
            </p>
            <div className="landing-cta-row">
              <Link to={isAuthenticated ? '/network' : '/login'} className="btn btn-primary">
                {isAuthenticated ? 'Launch Emergency Search' : 'Enter Clearinghouse'}
                <ArrowRight size={15} className="btn-arrow" />
              </Link>
              <Link to="/inventory" className="btn">
                Inspect Inventory Ledger
              </Link>
            </div>
          </motion.div>

          <motion.aside
            className="landing-impact-panel"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="eyebrow">Live Network Telemetry</span>
              <span
                className="eyebrow"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <span className="pulse-dot" style={{ background: 'var(--sage)' }} /> SYNCED · UTC
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 12,
              }}
            >
              <div className="landing-impact-number mono">
                {impact ? <CountUpNumber value={valueSaved} prefix="$" /> : '—'}
              </div>
              <StatusStamp status="OK" label="0 WASTE" />
            </div>

            <p className="landing-impact-caption">
              Critical biologic value actively relayed across partner hospitals instead of expiring
              idle.
            </p>

            <div className="landing-telemetry-rows">
              <div className="telemetry-mini-row">
                <span className="mono">ASV-POLY · Services ← Mayo</span>
                <span className="mono" style={{ color: 'var(--cobalt)' }}>
                  4 vials · LOCKED
                </span>
              </div>
              <div className="telemetry-mini-row">
                <span className="mono">HRIG-300 · Mayo ← PIMS</span>
                <span className="mono" style={{ color: 'var(--amber)' }}>
                  2 vials · 4°C
                </span>
              </div>
              <div className="telemetry-mini-row">
                <span className="mono">BOT-HEPT · Allied ← Mayo</span>
                <span className="mono" style={{ color: 'var(--vermilion)' }}>
                  1 vial · PRIORITY
                </span>
              </div>
            </div>

            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--hairline)' }}>
              <ExpiryRibbon expiryDate="2027-02-15" />
            </div>
          </motion.aside>
        </section>

        {/* Subtle scrolling live-ledger marquee ticker */}
        <div className="ledger-ticker" aria-label="Protocol event stream">
          <span className="ticker-badge">LIVE LEDGER</span>
          <div className="ticker-viewport">
            <div className="ticker-track">
              {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
                <span key={idx} className="ticker-item mono">
                  {item}
                  <span className="ticker-diamond" aria-hidden="true">
                    ◆
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <section className="landing-stats-row" aria-label="Network summary statistics">
          <div className="landing-stat-cell">
            <span className="eyebrow">Partner Hospitals</span>
            <div className="landing-stat-num">
              {impact ? <CountUpNumber value={impact.hospitalsConnected} /> : '—'}
            </div>
          </div>
          <div className="landing-stat-cell">
            <span className="eyebrow">Biologics Tracked</span>
            <div className="landing-stat-num">
              {impact ? <CountUpNumber value={impact.biologicsTracked} /> : '—'}
            </div>
          </div>
          <div className="landing-stat-cell">
            <span className="eyebrow">Emergency Units Relayed</span>
            <div className="landing-stat-num">
              {impact ? <CountUpNumber value={impact.unitsRelayed} /> : '—'}
            </div>
          </div>
          <div className="landing-stat-cell">
            <span className="eyebrow">IOUs Settled Lot-for-Lot</span>
            <div className="landing-stat-num">
              {impact ? <CountUpNumber value={impact.loansSettled} /> : '—'}
            </div>
          </div>
        </section>

        <section className="landing-protocol">
          <div>
            <span className="eyebrow">Protocol Preview</span>
            <h2
              className="serif"
              style={{ fontSize: '2.35rem', lineHeight: 1.03, margin: '8px 0 12px' }}
            >
              Every vial leaves a tamper-evident custody trail.
            </h2>
            <p
              style={{
                color: 'var(--graphite)',
                fontSize: 13.5,
                maxWidth: 360,
                margin: '0 0 20px',
              }}
            >
              From initial ER request to cold-chain courier handoff and replacement lot settlement,
              every transition is stamped with actor role, facility, and UTC timestamp.
            </p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
              <StatusStamp status="REQUESTED" />
              <StatusStamp status="IN_TRANSIT" />
              <StatusStamp status="SETTLED" />
            </div>
            <div
              style={{
                maxWidth: 230,
                padding: '12px 14px',
                border: '1px solid var(--hairline-strong)',
                background: 'var(--paper-elevated)',
                borderRadius: 'var(--radius-xs)',
              }}
            >
              <Barcode value="VR-2026-00106" height={28} />
            </div>
          </div>

          <div className="landing-steps">
            <div className="landing-step">
              <span className="mono" style={{ color: 'var(--cobalt)', fontWeight: 500 }}>
                01
              </span>
              <div>
                <h3 className="landing-step-title">Locate nearest expiring lot</h3>
                <p className="landing-step-desc">
                  Haversine distance ranking surfaces partner hospitals holding verified cold-chain
                  stock sorted by proximity and soonest expiration date.
                </p>
              </div>
            </div>
            <div className="landing-step">
              <span className="mono" style={{ color: 'var(--cobalt)', fontWeight: 500 }}>
                02
              </span>
              <div>
                <h3 className="landing-step-title">Reserve with PostgreSQL row locks</h3>
                <p className="landing-step-desc">
                  Accepting an emergency request atomically reserves units inside a pessimistic-lock
                  transaction, preventing double allocation across ERs.
                </p>
              </div>
            </div>
            <div className="landing-step">
              <span className="mono" style={{ color: 'var(--cobalt)', fontWeight: 500 }}>
                03
              </span>
              <div>
                <h3 className="landing-step-title">Settle strictly with fresher stock</h3>
                <p className="landing-step-desc">
                  Borrowers repay the IOU ticket lot-for-lot with a replacement batch expiring
                  strictly after the original borrowed lot date.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span className="eyebrow">VialRelay · Apothecary Ledger 2.0</span>
        <span className="eyebrow">Punjab &amp; ICT Cold-Chain Network · UTC</span>
      </footer>
    </div>
  );
}

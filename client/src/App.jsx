import './App.css';

function App() {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

  return (
    <main className="ledger-shell">
      <header className="ledger-topbar">
        <span className="ledger-brand">VialRelay // Clearinghouse Ledger</span>
        <span className="ledger-tag">MODULE M1 · FOUNDATION READY</span>
      </header>

      <section className="ledger-hero">
        <h1 className="ledger-title">
          Inter-hospital emergency biologic custody &amp; replacement ledger.
        </h1>
        <p className="ledger-subtitle">
          Lot-matched emergency unit borrowing, expiry-ranked regional search, and regulatory
          chain-of-custody auditing across partner hospital pharmacies.
        </p>
      </section>

      <section className="ledger-spec-grid" aria-label="Workspace telemetry">
        <div className="ledger-spec-cell">
          <span className="spec-label">Design System</span>
          <span className="spec-value">Apothecary Ledger v0.1</span>
        </div>
        <div className="ledger-spec-cell">
          <span className="spec-label">API Endpoint Target</span>
          <span className="spec-value">{apiBaseUrl}</span>
        </div>
        <div className="ledger-spec-cell">
          <span className="spec-label">Workspace Status</span>
          <span className="spec-value">
            <span className="status-dot" aria-hidden="true" />
            M1 Baseline Initialized
          </span>
        </div>
      </section>
    </main>
  );
}

export default App;

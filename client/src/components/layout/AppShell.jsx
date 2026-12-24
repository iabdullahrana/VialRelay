import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  Building2,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Radar,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CommandPalette } from './CommandPalette.jsx';
import './layout.css';

export function AppShell() {
  const { user, isAdmin, logout } = useAuth();
  const { isNight, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.info('Session revoked on server.', 'Signed out');
    navigate('/login', { replace: true });
  };

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className="app-shell">
      <div
        className={`rail-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <aside className={`app-rail ${drawerOpen ? 'open' : ''}`}>
        <div>
          <div
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}
          >
            <Link to="/dashboard" className="rail-brand" onClick={closeDrawer} style={{ flex: 1 }}>
              <span className="rail-brand-title">VialRelay</span>
              <span className="rail-brand-sub">Biologic Clearinghouse</span>
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={closeDrawer}
              aria-label="Close navigation"
            >
              <X size={16} />
            </button>
          </div>

          <nav className="rail-nav" aria-label="Primary navigation">
            <div className="rail-group">
              <span className="rail-group-label">Operations</span>
              <NavLink to="/dashboard" className="rail-link" onClick={closeDrawer}>
                <LayoutDashboard size={15} strokeWidth={1.7} /> Dashboard
              </NavLink>
              <NavLink to="/network" className="rail-link" onClick={closeDrawer}>
                <Radar size={15} strokeWidth={1.7} /> Network Search
              </NavLink>
              <NavLink to="/inventory" className="rail-link" onClick={closeDrawer}>
                <FlaskConical size={15} strokeWidth={1.7} /> Inventory Lots
              </NavLink>
              <NavLink to="/loans" className="rail-link" onClick={closeDrawer}>
                <ArrowLeftRight size={15} strokeWidth={1.7} /> Loans &amp; IOUs
              </NavLink>
            </div>

            {isAdmin && (
              <div className="rail-group">
                <span className="rail-group-label">Regulatory Admin</span>
                <NavLink to="/admin/audit" className="rail-link" onClick={closeDrawer}>
                  <Activity size={15} strokeWidth={1.7} /> Audit Ledger
                </NavLink>
                <NavLink to="/admin/hospitals" className="rail-link" onClick={closeDrawer}>
                  <Building2 size={15} strokeWidth={1.7} /> Hospitals
                </NavLink>
                <NavLink to="/admin/users" className="rail-link" onClick={closeDrawer}>
                  <Users size={15} strokeWidth={1.7} /> Users
                </NavLink>
              </div>
            )}
          </nav>
        </div>

        <div className="rail-footer">
          <div className="rail-user">
            <span className="rail-user-name">{user?.fullName || user?.email}</span>
            <span className="rail-user-meta">
              {user?.role === 'NETWORK_ADMIN'
                ? 'Network Regulator'
                : user?.hospital?.name || 'Pharmacist'}
            </span>
          </div>
          <div className="rail-controls">
            <button
              type="button"
              className="btn btn-sm"
              style={{ flex: 1 }}
              onClick={toggleTheme}
              aria-label="Toggle day or night shift theme"
            >
              {isNight ? <Sun size={14} /> : <Moon size={14} />}
              {isNight ? 'Day' : 'Night'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleLogout}
              aria-label="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-sm btn-ghost mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={17} />
            </button>
            <button type="button" className="cmd-trigger" onClick={() => setCmdOpen(true)}>
              <Search size={13} />
              <span>Quick jump or emergency search…</span>
              <span className="cmd-kbd">Ctrl+K</span>
            </button>
          </div>

          <div className="eyebrow">
            {isAdmin ? 'SCOPE · ALL HOSPITALS' : `FACILITY · ${user?.hospital?.city || 'LINKED'}`}
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>

      <CommandPalette isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}

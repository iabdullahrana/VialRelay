import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  Building2,
  FlaskConical,
  LayoutDashboard,
  Plus,
  Radar,
  Search,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import './layout.css';

export function CommandPalette({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const commands = useMemo(() => {
    const base = [
      {
        label: 'Emergency network search (find antivenom near me)',
        group: 'Quick',
        path: '/network',
        icon: Radar,
      },
      { label: 'Dashboard overview', group: 'Navigate', path: '/dashboard', icon: LayoutDashboard },
      {
        label: 'Biologic batch inventory',
        group: 'Navigate',
        path: '/inventory',
        icon: FlaskConical,
      },
      { label: 'Log new biologic batch', group: 'Action', path: '/inventory/new', icon: Plus },
      { label: 'Emergency loans & IOUs', group: 'Navigate', path: '/loans', icon: ArrowLeftRight },
    ];
    if (isAdmin) {
      base.push(
        {
          label: 'Chain-of-custody audit trail',
          group: 'Admin',
          path: '/admin/audit',
          icon: Activity,
        },
        {
          label: 'Partner hospitals directory',
          group: 'Admin',
          path: '/admin/hospitals',
          icon: Building2,
        },
        { label: 'Pharmacist & admin accounts', group: 'Admin', path: '/admin/users', icon: Users },
      );
    }
    return base;
  }, [isAdmin]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = commands.filter((cmd) =>
    `${cmd.label} ${cmd.group}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const handleSelect = (path) => {
    setQuery('');
    onClose();
    navigate(path);
  };

  return (
    <div
      className="cmd-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div className="cmd-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-input-row">
          <Search size={16} className="muted" />
          <input
            autoFocus
            className="cmd-input"
            placeholder="Find antivenom, jump to loans, audit ledger…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="cmd-kbd">ESC</span>
        </div>
        <div className="cmd-list">
          {filtered.length === 0 ? (
            <div style={{ padding: '20px 12px', color: 'var(--graphite)', fontSize: 13 }}>
              No matching ledger command.
            </div>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  className="cmd-item"
                  onClick={() => handleSelect(item.path)}
                >
                  <span className="cmd-item-left">
                    <Icon size={15} strokeWidth={1.7} />
                    <span>{item.label}</span>
                  </span>
                  <span className="eyebrow">{item.group}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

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
  const [activeIdx, setActiveIdx] = useState(0);
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const commands = useMemo(() => {
    const base = [
      {
        label: 'Emergency network search (find antivenom near me)',
        group: 'Quick',
        path: '/network',
        icon: Radar,
        keyHint: 'G N',
      },
      {
        label: 'Dashboard overview',
        group: 'Navigate',
        path: '/dashboard',
        icon: LayoutDashboard,
        keyHint: 'G D',
      },
      {
        label: 'Biologic batch inventory',
        group: 'Navigate',
        path: '/inventory',
        icon: FlaskConical,
        keyHint: 'G I',
      },
      {
        label: 'Log new biologic batch',
        group: 'Action',
        path: '/inventory/new',
        icon: Plus,
        keyHint: 'N B',
      },
      {
        label: 'Emergency loans & IOUs',
        group: 'Navigate',
        path: '/loans',
        icon: ArrowLeftRight,
        keyHint: 'G L',
      },
    ];
    if (isAdmin) {
      base.push(
        {
          label: 'Chain-of-custody audit trail',
          group: 'Admin',
          path: '/admin/audit',
          icon: Activity,
          keyHint: 'A A',
        },
        {
          label: 'Partner hospitals directory',
          group: 'Admin',
          path: '/admin/hospitals',
          icon: Building2,
          keyHint: 'A H',
        },
        {
          label: 'Pharmacist & admin accounts',
          group: 'Admin',
          path: '/admin/users',
          icon: Users,
          keyHint: 'A U',
        },
      );
    }
    return base;
  }, [isAdmin]);

  const filtered = commands.filter((cmd) =>
    `${cmd.label} ${cmd.group}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  useEffect(() => {
    setActiveIdx(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        const target = filtered[activeIdx].path;
        setQuery('');
        onClose();
        navigate(target);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, filtered, activeIdx, navigate]);

  if (!isOpen) return null;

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
      <div className="cmd-dialog vr-enter" onClick={(e) => e.stopPropagation()}>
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
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={item.path}
                  type="button"
                  className={`cmd-item ${isSelected ? 'cmd-item-active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => handleSelect(item.path)}
                >
                  <span className="cmd-item-left">
                    <Icon size={15} strokeWidth={1.7} />
                    <span>{item.label}</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span className="eyebrow">{item.group}</span>
                    <span className="cmd-kbd">{item.keyHint}</span>
                  </span>
                </button>
              );
            })
          )}
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '8px 14px',
            borderTop: '1px solid var(--hairline)',
            background: 'var(--paper)',
          }}
          className="eyebrow"
        >
          <span>↑↓ Navigate · ↵ Select · ESC Close</span>
          <span>Apothecary Ledger 2.0</span>
        </div>
      </div>
    </div>
  );
}

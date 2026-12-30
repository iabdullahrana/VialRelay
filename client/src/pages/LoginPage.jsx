import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, Moon, ShieldCheck, Sun } from 'lucide-react';
import { extractApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import './pages.css';

const loginSchema = z.object({
  email: z.string().email('Enter a valid hospital or regulator email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const DEMO_ACCOUNTS = [
  { label: 'Network Admin', email: 'admin@vialrelay.org' },
  { label: 'Mayo (Lahore)', email: 'pharma.mayo@vialrelay.org' },
  { label: 'Services (Lahore)', email: 'pharma.services@vialrelay.org' },
  { label: 'PIMS (Islamabad)', email: 'pharma.pims@vialrelay.org' },
];

const MAP_NODES = [
  { id: 'ISB', label: 'PIMS · Islamabad', x: 255, y: 92 },
  { id: 'RWP', label: 'Holy Family · RWP', x: 266, y: 120 },
  { id: 'FSD', label: 'Allied · FSD', x: 235, y: 205 },
  { id: 'LHR', label: 'Mayo / Services · LHR', x: 350, y: 192, hub: true },
  { id: 'MUX', label: 'Nishtar · Multan (URGENT)', x: 155, y: 292, urgent: true },
];

export function LoginPage() {
  const { login } = useAuth();
  const { isNight, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values.email, values.password);
      toast.success(`Signed in as ${user.role.replace('_', ' ')}`, 'Session verified');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(extractApiErrorMessage(err, 'Invalid email or password'));
      setShakeKey((k) => k + 1);
    }
  };

  const autofillDemo = (email) => {
    setSelectedDemo(email);
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'VialRelay@2026!', { shouldValidate: true });
    setServerError('');
  };

  return (
    <div className="login-split">
      <section className="login-left">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" className="serif" style={{ fontSize: '1.65rem', letterSpacing: '-0.02em' }}>
            VialRelay
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="eyebrow">Clearinghouse Access</span>
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: 30, padding: 0 }}
              onClick={toggleTheme}
              aria-label="Toggle day or night shift theme"
            >
              {isNight ? <Sun size={13} /> : <Moon size={13} />}
            </button>
          </div>
        </div>

        <div className="login-form-wrap vr-enter">
          <span className="eyebrow">Authorized Personnel Only</span>
          <h1 className="login-title">Sign in to the ledger</h1>
          <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>
            Access is strictly scoped to your assigned hospital pharmacy or regulatory authority
            role.
          </p>

          <form
            key={shakeKey}
            className={`login-form ${serverError ? 'form-shake' : ''}`}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            {serverError && (
              <div className="login-error-banner" role="alert">
                {serverError}
              </div>
            )}

            <div className="field">
              <label htmlFor="login-email" className="field-label">
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="pharma.mayo@vialrelay.org"
                className={`input ${errors.email ? 'input-error' : ''}`}
                {...register('email')}
              />
              {errors.email && <span className="field-error">{errors.email.message}</span>}
            </div>

            <div className="field">
              <label htmlFor="login-password" className="field-label">
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  className={`input ${errors.password ? 'input-error' : ''}`}
                  style={{ paddingRight: 38 }}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--graphite)',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'inline-flex',
                  }}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password.message}</span>}
            </div>

            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Verifying credentials…' : 'Sign in'}
              <ArrowRight size={15} className="btn-arrow" />
            </button>
          </form>

          <div className="demo-accounts">
            <span className="eyebrow">Quick Demo Autofill (Seeded Accounts)</span>
            <div className="demo-chips">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  className={`chip ${selectedDemo === acct.email ? 'chip-cobalt-active' : ''}`}
                  onClick={() => autofillDemo(acct.email)}
                >
                  {acct.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="eyebrow">
          <ShieldCheck size={14} /> bcrypt cost-12 · HttpOnly Refresh Rotation · Rate Limited
        </div>
      </section>

      <aside className="login-right" aria-hidden="true">
        <div>
          <span className="eyebrow">Live Relay Topology</span>
          <h2 className="serif" style={{ fontSize: '2.2rem', margin: '6px 0 0', lineHeight: 1.05 }}>
            Six tertiary hospitals linked on one real-time custody ledger.
          </h2>
        </div>

        <div className="network-visual-box">
          <svg viewBox="0 0 500 380" width="100%" style={{ maxWidth: 540 }}>
            <defs>
              <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path
                  d="M 36 0 L 0 0 0 36"
                  fill="none"
                  stroke="var(--hairline)"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>
            <rect width="500" height="380" fill="url(#grid)" opacity="0.7" />

            {/* Relay arcs */}
            <path
              id="arc-isb"
              d="M 350 192 Q 290 120 255 92"
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="1.4"
              className="relay-arc"
            />
            <path
              id="arc-fsd"
              d="M 350 192 Q 295 215 235 205"
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="1.2"
              className="relay-arc"
            />
            <path
              id="arc-mux"
              d="M 350 192 Q 250 245 155 292"
              fill="none"
              stroke="var(--vermilion)"
              strokeWidth="1.4"
              className="relay-arc"
            />
            <path d="M 255 92 L 266 120" fill="none" stroke="var(--sage)" strokeWidth="1.2" />

            {/* Animated travelling packet dots */}
            <circle r="3" fill="var(--cobalt)">
              <animateMotion
                dur="3.8s"
                repeatCount="indefinite"
                path="M 350 192 Q 290 120 255 92"
              />
            </circle>
            <circle r="3" fill="var(--vermilion)">
              <animateMotion
                dur="4.2s"
                repeatCount="indefinite"
                path="M 350 192 Q 250 245 155 292"
              />
            </circle>

            {/* Expanding search radius rings around Lahore hub */}
            <circle
              cx="350"
              cy="192"
              r="36"
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="0.9"
              className="ring-pulse"
            />
            <circle
              cx="350"
              cy="192"
              r="68"
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="0.7"
              strokeDasharray="3 4"
              opacity="0.32"
            />

            {/* Hospital nodes */}
            {MAP_NODES.map((node) => (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.hub ? 6.5 : 5.5}
                  fill={
                    node.hub ? 'var(--cobalt)' : node.urgent ? 'var(--vermilion)' : 'var(--ink)'
                  }
                />
                <circle cx={node.x} cy={node.y} r="2.2" fill="var(--paper)" />
                <text
                  x={node.urgent ? node.x : node.id === 'FSD' ? node.x - 95 : node.x + 12}
                  y={node.urgent ? node.y + 18 : node.y + 4}
                  fontFamily="Geist Mono, monospace"
                  fontSize="10"
                  fill={node.urgent ? 'var(--vermilion)' : 'var(--graphite)'}
                >
                  {node.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          className="eyebrow"
        >
          <span>Active Region · Punjab &amp; ICT</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span className="pulse-dot" style={{ background: 'var(--sage)' }} /> Synchronized · UTC
          </span>
        </div>
      </aside>
    </div>
  );
}

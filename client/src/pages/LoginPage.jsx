import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { extractApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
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
  { id: 'LHR', label: 'Mayo / Services · LHR', x: 350, y: 192 },
  { id: 'MUX', label: 'Nishtar · Multan', x: 155, y: 292 },
];

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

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
    }
  };

  const autofillDemo = (email) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'VialRelay@2026!', { shouldValidate: true });
    setServerError('');
  };

  return (
    <div className="login-split">
      <section className="login-left">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Link to="/" className="serif" style={{ fontSize: '1.65rem', letterSpacing: '-0.02em' }}>
            VialRelay
          </Link>
          <span className="eyebrow">Clearinghouse Access</span>
        </div>

        <div className="login-form-wrap">
          <span className="eyebrow">Authorized Personnel Only</span>
          <h1 className="login-title">Sign in to the ledger</h1>
          <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>
            Access is scoped to your assigned hospital facility or regional regulator role.
          </p>

          <form className="login-form" onSubmit={handleSubmit(onSubmit)} noValidate>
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
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••••••"
                className={`input ${errors.password ? 'input-error' : ''}`}
                {...register('password')}
              />
              {errors.password && <span className="field-error">{errors.password.message}</span>}
            </div>

            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Verifying credentials…' : 'Sign in'}
              <ArrowRight size={15} />
            </button>
          </form>

          <div className="demo-accounts">
            <span className="eyebrow">Quick Demo Autofill (Seeded Accounts)</span>
            <div className="demo-chips">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  className="chip"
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
          <h2 className="serif" style={{ fontSize: '2.1rem', margin: '6px 0 0', lineHeight: 1.05 }}>
            Six tertiary hospitals linked on one real-time custody ledger.
          </h2>
        </div>

        <div className="network-visual-box">
          <svg viewBox="0 0 480 380" width="100%" style={{ maxWidth: 520 }}>
            <defs>
              <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke="var(--hairline)"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>
            <rect width="480" height="380" fill="url(#grid)" opacity="0.65" />

            {/* Relay arcs */}
            <path
              d="M 350 192 Q 290 120 255 92"
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="1.4"
              className="relay-arc"
            />
            <path
              d="M 350 192 Q 295 215 235 205"
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="1.2"
              className="relay-arc"
            />
            <path
              d="M 235 205 Q 190 250 155 292"
              fill="none"
              stroke="var(--vermilion)"
              strokeWidth="1.3"
              className="relay-arc"
            />
            <path d="M 255 92 L 266 120" fill="none" stroke="var(--sage)" strokeWidth="1.2" />

            {/* Expanding search radius around Lahore */}
            <circle
              cx="350"
              cy="192"
              r="36"
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="0.9"
              opacity="0.45"
            />
            <circle
              cx="350"
              cy="192"
              r="68"
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="0.7"
              strokeDasharray="3 4"
              opacity="0.3"
            />

            {/* Hospital nodes */}
            {MAP_NODES.map((node) => (
              <g key={node.id}>
                <circle cx={node.x} cy={node.y} r="5.5" fill="var(--ink)" />
                <circle cx={node.x} cy={node.y} r="2.2" fill="var(--paper)" />
                <text
                  x={node.x + 11}
                  y={node.y + 4}
                  fontFamily="Geist Mono, monospace"
                  fontSize="10"
                  fill="var(--graphite)"
                >
                  {node.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between' }} className="eyebrow">
          <span>Active Region · Punjab &amp; ICT</span>
          <span>Synchronized · UTC</span>
        </div>
      </aside>
    </div>
  );
}

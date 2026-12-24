import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { EmptyState } from '../ui/StateViews.jsx';

export function ProtectedRoute({ roles, children }) {
  const { isAuthenticated, isLoading, role } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div style={{ padding: '80px 32px', maxWidth: 960, margin: '0 auto' }}>
        <span className="eyebrow">Verifying session…</span>
        <div className="skeleton-line" style={{ width: 280, marginTop: 14, height: 22 }} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(role)) {
    return (
      <EmptyState
        eyebrow="403 · Restricted"
        title="Network Regulator clearance required"
        description="This ledger screen is limited to NETWORK_ADMIN accounts. Unauthorized requests are also blocked by the server API."
        action={
          <Link to="/dashboard" className="btn btn-primary btn-sm">
            Return to dashboard
          </Link>
        }
      />
    );
  }

  return children;
}

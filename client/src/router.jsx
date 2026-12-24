import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { AdminAuditPage } from './pages/AdminAuditPage.jsx';
import { AdminHospitalsPage } from './pages/AdminHospitalsPage.jsx';
import { AdminUsersPage } from './pages/AdminUsersPage.jsx';
import { BatchDetailPage } from './pages/BatchDetailPage.jsx';
import { BatchFormPage } from './pages/BatchFormPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { InventoryPage } from './pages/InventoryPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoanDetailPage } from './pages/LoanDetailPage.jsx';
import { LoansPage } from './pages/LoansPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NetworkSearchPage } from './pages/NetworkSearchPage.jsx';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      {
        path: '/dashboard',
        element: <DashboardPage />,
      },
      {
        path: '/network',
        element: <NetworkSearchPage />,
      },
      {
        path: '/inventory',
        element: <InventoryPage />,
      },
      {
        path: '/inventory/new',
        element: <BatchFormPage />,
      },
      {
        path: '/inventory/:id',
        element: <BatchDetailPage />,
      },
      {
        path: '/inventory/:id/edit',
        element: <BatchFormPage />,
      },
      {
        path: '/loans',
        element: <LoansPage />,
      },
      {
        path: '/loans/:id',
        element: <LoanDetailPage />,
      },
      {
        path: '/admin/audit',
        element: (
          <ProtectedRoute roles={['NETWORK_ADMIN']}>
            <AdminAuditPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/admin/hospitals',
        element: (
          <ProtectedRoute roles={['NETWORK_ADMIN']}>
            <AdminHospitalsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/admin/users',
        element: (
          <ProtectedRoute roles={['NETWORK_ADMIN']}>
            <AdminUsersPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

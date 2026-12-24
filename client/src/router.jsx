import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { ModulePlaceholderPage } from './pages/ModulePlaceholderPage.jsx';

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <div style={{ maxWidth: 1120, margin: '0 auto', padding: '48px 24px' }}>
        <ModulePlaceholderPage
          eyebrow="VialRelay · Apothecary Ledger Design System"
          title="Inter-hospital emergency biologic custody & replacement ledger."
          description="M9 foundations are active: React Router v6, AuthContext with silent refresh, ThemeContext (Day/Night Shift), Axios single-flight interceptor, 4 custom hooks, Command Palette (Ctrl+K), and Swiss ledger UI primitives."
          nextModule="M10"
        />
      </div>
    ),
  },
  {
    path: '/login',
    element: (
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '64px 24px' }}>
        <ModulePlaceholderPage
          eyebrow="Access"
          title="Sign in to the clearinghouse"
          description="Split-screen login with animated hospital network map arrives in Module M10."
          nextModule="M10"
        />
      </div>
    ),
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
        element: (
          <ModulePlaceholderPage
            eyebrow="Operations"
            title="Network Dashboard"
            description="KPI row, expiry heat strip, and Needs Your Action queue arrive in Module M11."
            nextModule="M11"
          />
        ),
      },
      {
        path: '/network',
        element: (
          <ModulePlaceholderPage
            eyebrow="Emergency Lookup"
            title="Regional Biologic Search"
            description="Haversine-ranked lender search, grayscale map, and one-tap request arrive in Module M11."
            nextModule="M11"
          />
        ),
      },
      {
        path: '/inventory',
        element: (
          <ModulePlaceholderPage
            eyebrow="Inventory"
            title="Biologic Batches"
            description="Dense server-paginated ledger table with expiry ribbons arrives in Module M10."
            nextModule="M10"
          />
        ),
      },
      {
        path: '/inventory/new',
        element: (
          <ModulePlaceholderPage
            eyebrow="Inventory"
            title="Log New Biologic Batch"
            description="Zod-validated controlled batch form arrives in Module M10."
            nextModule="M10"
          />
        ),
      },
      {
        path: '/inventory/:id',
        element: (
          <ModulePlaceholderPage
            eyebrow="Inventory"
            title="Batch Label Card"
            description="Swiss pharmaceutical vial label card and lot barcode arrive in Module M10."
            nextModule="M10"
          />
        ),
      },
      {
        path: '/inventory/:id/edit',
        element: (
          <ModulePlaceholderPage
            eyebrow="Inventory"
            title="Edit Biologic Batch"
            description="Server-synced batch edit form arrives in Module M10."
            nextModule="M10"
          />
        ),
      },
      {
        path: '/loans',
        element: (
          <ModulePlaceholderPage
            eyebrow="Workflow"
            title="Emergency Loans & IOUs"
            description="Lifecycle Kanban board and table arrive in Module M11."
            nextModule="M11"
          />
        ),
      },
      {
        path: '/loans/:id',
        element: (
          <ModulePlaceholderPage
            eyebrow="Workflow"
            title="Perforated IOU Ticket"
            description="Tear-off settlement stub and vertical custody timeline arrive in Module M11."
            nextModule="M11"
          />
        ),
      },
      {
        path: '/admin/audit',
        element: (
          <ProtectedRoute roles={['NETWORK_ADMIN']}>
            <ModulePlaceholderPage
              eyebrow="Regulatory Admin"
              title="Chain-of-Custody Audit Ledger"
              description="Filterable audit log viewer with expandable before/after diffs arrives in Module M11."
              nextModule="M11"
            />
          </ProtectedRoute>
        ),
      },
      {
        path: '/admin/hospitals',
        element: (
          <ProtectedRoute roles={['NETWORK_ADMIN']}>
            <ModulePlaceholderPage
              eyebrow="Regulatory Admin"
              title="Partner Hospitals Directory"
              description="Admin facility CRUD arrives in Module M11."
              nextModule="M11"
            />
          </ProtectedRoute>
        ),
      },
      {
        path: '/admin/users',
        element: (
          <ProtectedRoute roles={['NETWORK_ADMIN']}>
            <ModulePlaceholderPage
              eyebrow="Regulatory Admin"
              title="Accounts & Roles"
              description="Admin user provisioning arrives in Module M11."
              nextModule="M11"
            />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

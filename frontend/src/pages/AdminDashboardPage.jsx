import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import PropertyAdminView from '../components/admin/PropertyAdminView';
import PropertyStaffView from '../components/admin/PropertyStaffView';
import PlatformAdminView from '../components/admin/PlatformAdminView';

export default function AdminDashboardPage() {
  const { role, user } = useAuth();

  return (
    <div style={{ padding: '1.5rem 1rem 3rem', maxWidth: '1140px', margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.7rem', color: '#0f172a' }}>{role} Console</h1>
      <p style={{ margin: '0 0 1.5rem', color: '#64748b', fontSize: '0.92rem' }}>
        Signed in as <strong>{user?.name}</strong>
        {user?.propertyName ? ` · ${user.propertyName}` : ''}
      </p>

      {role === ROLES.PROPERTY_ADMIN && <PropertyAdminView propertyId={user?.propertyId} />}
      {role === ROLES.PROPERTY_STAFF && <PropertyStaffView propertyId={user?.propertyId} />}
      {role === ROLES.PLATFORM_ADMIN && <PlatformAdminView />}
      {role === ROLES.CUSTOMER && (
        <p style={{ color: '#64748b' }}>
          Switch your role in the top-right navbar to <strong>Property Admin</strong>, <strong>Property Staff</strong>, or <strong>Platform Admin</strong> to access this console.
        </p>
      )}
    </div>
  );
}

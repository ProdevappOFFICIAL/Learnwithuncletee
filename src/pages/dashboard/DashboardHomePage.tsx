import { useAuth } from '@/context/AuthContext';
import { AdminDashboardPage } from './admin/AdminDashboardPage';
import { MemberDashboardPage } from './member/MemberDashboardPage';

/** `/dashboard/admin` home switches to the status-driven member view for MEMBER accounts. */
export const DashboardHomePage = () => {
  const { user } = useAuth();
  return user?.role === 'MEMBER' ? <MemberDashboardPage /> : <AdminDashboardPage />;
};

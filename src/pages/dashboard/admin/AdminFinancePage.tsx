import { NavLink, Outlet } from 'react-router-dom';
import { BellRing, BarChart3, HandCoins, ReceiptText, Settings2 } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/DashboardUI';
import { ROUTES } from '@/routes/paths';
import { useAuth } from '@/context/AuthContext';

const tabs = [
  { to: ROUTES.adminFinance, label: 'Payments', icon: ReceiptText, end: true },
  { to: ROUTES.adminFinanceExpenditures, label: 'Expenditures', icon: HandCoins },
  { to: ROUTES.adminFinanceReports, label: 'Reports', icon: BarChart3 },
  { to: ROUTES.adminFinanceSettings, label: 'Settings', icon: Settings2, adminOnly: true },
  { to: ROUTES.adminFeeNotices, label: 'Fee Notices', icon: BellRing, adminOnly: true },
];

export const AdminFinancePage = () => {
  const { user } = useAuth();
  const canSettings = user?.role === 'ADMIN' || user?.role === 'OWNER';
  // Bursar (MEMBER) accounts only get the Payments & Transactions page.
  // Expenditures, Reports and Settings stay admin/owner-only.
  const visibleTabs = canSettings ? tabs : tabs.filter((tab) => tab.to === ROUTES.adminFinance);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="Payments & Transactions"
        text={
          canSettings
            ? 'Student ledgers, receipts, expenditures and financial reports for the school.'
            : 'Record payments for students and track your bursary submissions. Payments count once an administrator approves them.'
        }
      />
      <nav className="flex flex-wrap gap-2 rounded border border-line bg-white p-2" aria-label="Finance sections">
        {visibleTabs
          .map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center rounded px-4 text-sm font-bold transition ${
                    isActive ? 'bg-brand-900 text-white' : 'text-muted hover:bg-brand-50 hover:text-brand-800'
                  }`
                }
              >
                <Icon size={16} className="mr-2" /> {tab.label}
              </NavLink>
            );
          })}
      </nav>
      <Outlet />
    </div>
  );
};

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { name: 'Reports Hub',    href: '/erp/reports',         icon: 'analytics',       exact: true },
  { name: 'Financial',      href: '/erp/reports/finance', icon: 'account_balance', exact: false },
  // These routes can be added later if needed
  // { name: 'Inventory',      href: '/erp/reports/inventory', icon: 'inventory_2', exact: false },
  // { name: 'HR & Payroll',   href: '/erp/reports/hr',        icon: 'groups', exact: false },
  // { name: 'CRM & Sales',    href: '/erp/reports/crm',       icon: 'trending_up', exact: false },
];

/**
 * ERP Reports Module Layout
 * Wraps the dedicated Reports section with a sidebar.
 */
export default function ReportsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Top Navigation Wrapper */}
      <div style={{ padding: '16px 24px 0 24px', flexShrink: 0, background: 'var(--surface-bg)' }}>
        {/* Floating Nav */}
        <header style={{
          background: 'var(--surface-card)',
          borderRadius: '20px',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
          border: '1px solid var(--border-main)',
          padding: '8px 16px 8px 8px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}>
          {/* Left Side Badge (Title) */}
          <div style={{ 
            flexShrink: 0,
            background: 'rgba(16, 185, 129, 0.12)', 
            color: '#10b981', 
            border: '1px solid rgba(16, 185, 129, 0.25)',
            padding: '7px 16px', 
            borderRadius: '14px',
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            fontWeight: 700,
            fontSize: '13.5px'
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>monitoring</span>
            Enterprise Reports
          </div>
          
          {/* Nav Links */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {navigation.map((item) => {
              const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  style={{
                    fontSize: '13px',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? '#ffffff' : 'var(--text-secondary)',
                    background: isActive ? 'linear-gradient(135deg, #10b981, #059669)' : 'transparent',
                    boxShadow: isActive ? '0 4px 12px rgba(16, 185, 129, 0.3)' : 'none',
                    padding: '7px 16px',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    transition: 'all 0.18s ease',
                  }}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </header>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px', background: 'var(--surface-bg)' }}>
        {children}
      </div>
    </div>
  );
}

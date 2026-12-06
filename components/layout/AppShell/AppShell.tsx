"use client";

import React from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { useUI } from '@/lib/contexts/UIContext';
import styles from './AppShell.module.css';
import { Sidebar } from '../Sidebar/Sidebar';
import { Topbar } from '../Topbar/Topbar';

interface AppShellProps {
  children: React.ReactNode;
  businessType?: string;
  companyName?: string;
  logoUrl?: string | null;
  defaultPreset?: string;
}

export function AppShell({ children, businessType = 'Product + Service', companyName = 'Shohoj Ledger', logoUrl = null, defaultPreset }: AppShellProps) {
  const { sidebarOpen, isMobile, setSidebarOpen } = useUI();
  const pathname = usePathname();

  return (
    <div className={styles.appShell}>
      {/* Sidebar Overlay for Mobile */}
      {isMobile && sidebarOpen && (
        <div 
          className={styles.overlay} 
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <Sidebar businessType={businessType} companyName={companyName} logoUrl={logoUrl} defaultPreset={defaultPreset} />

      {/* Main Content Area */}
      <div 
        className={`${styles.mainWrapper} ${!sidebarOpen && !isMobile ? styles.mainWrapperExpanded : ''}`}
      >
        <Topbar />
        
        <main className={styles.mainContent}>
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{ height: '100%' }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Global Roots for Modals, Toasts, etc. */}
      <div id="toast-root" />
      <div id="modal-root" />
      <div id="drawer-root" />
    </div>
  );
}

"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { useUI } from '@/lib/contexts/UIContext';
import styles from './Sidebar.module.css';
import { 
  Home, 
  Users, 
  DollarSign, 
  Box, 
  Briefcase, 
  Folder, 
  BarChart2, 
  Settings,
  Megaphone,
  ShoppingCart,
  MessageSquare,
  Shield,
  Headphones,
  User,
  LogOut,
  ChevronsUpDown,
  Moon,
  GraduationCap,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { OfficeOffModal } from '@/components/hr/OfficeOffModal';

interface SidebarProps {
  businessType?: string;
  companyName?: string;
  logoUrl?: string | null;
  defaultPreset?: string;
}

export function Sidebar({ businessType = 'Product + Service', companyName = 'Shohoj Ledger', logoUrl = null, defaultPreset }: SidebarProps) {
  const { sidebarOpen, isMobile, toggleSidebar } = useUI();
  const [hoveredTooltip, setHoveredTooltip] = useState<{ label: string; top: number; left: number } | null>(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isOfficeOffModalOpen, setIsOfficeOffModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentPreset, setCurrentPreset] = useState<string>(defaultPreset || '');
  const pathname = usePathname() || '';
  const router = useRouter();
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const isExpanded = sidebarOpen;

  const showTooltip = (label: string, e: React.MouseEvent<HTMLElement>) => {
    if (isExpanded || isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 14,
    });
  };

  const hideTooltip = () => setHoveredTooltip(null);

  useEffect(() => {
    if (defaultPreset) {
      setCurrentPreset(defaultPreset);
    }
    const fetchUserData = async () => {
      try {
        const [meRes, presetRes] = await Promise.all([
          fetch('/api/auth/me').catch(() => null),
          fetch('/api/settings/project-presets').catch(() => null)
        ]);
        if (meRes && meRes.ok) {
          const data = await meRes.json();
          setCurrentUser(data.user);
        }
        if (presetRes && presetRes.ok) {
          const pData = await presetRes.json();
          if (pData.success && pData.defaultPreset) {
            setCurrentPreset(pData.defaultPreset);
          }
        }
      } catch (e) {
        // ignore
      }
    };
    fetchUserData();
  }, [defaultPreset]);

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close profile menu on pathname change
  useEffect(() => {
    setIsProfileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } catch (e) {
      console.error('Logout error', e);
      router.push('/login');
    }
  };

  const isEducationPreset = Boolean(
    currentPreset.toLowerCase().includes('education') ||
    currentPreset.toLowerCase().includes('academic') ||
    businessType.toLowerCase().includes('education') ||
    businessType.toLowerCase().includes('academic')
  );

  const navItems = [
    { name: 'Dashboard', icon: Home, href: '/erp' },
    { name: 'Projects', icon: Folder, href: '/erp/projects' },
    { name: 'Student & Teacher', icon: GraduationCap, href: '/erp/education' },
    { name: 'Community', icon: MessageSquare, href: '/erp/community' },
    { name: 'CRM', icon: Users, href: '/erp/crm' },
    { name: 'Orders', icon: ShoppingCart, href: '/erp/orders' },
    { name: 'Finance', icon: DollarSign, href: '/erp/finance' },
    { name: 'Inventory', icon: Box, href: '/erp/inventory' },
    { name: 'HR & Payroll', icon: Briefcase, href: '/erp/hr' },
    { name: 'Marketing', icon: Megaphone, href: '/erp/marketing' },
    { name: 'Reports', icon: BarChart2, href: '/erp/reports' },
  ].filter(item => {
    const type = businessType.toUpperCase();
    if (item.name === 'Inventory' && type === 'SERVICE') return false;
    if (item.name === 'Projects' && type === 'PRODUCT') return false;
    if (item.name === 'Orders' && type === 'SERVICE') return false;
    if (item.name === 'Student & Teacher' && !isEducationPreset) return false;
    return true;
  });

  const adminItems = [
    { name: 'Settings', icon: Settings, href: '/erp/settings' },
  ];

  const isActive = (path: string) => {
    if (path === '/erp' && pathname === '/erp') return true;
    if (path === '/erp/orders') {
      return pathname.startsWith('/erp/orders');
    }
    if (path !== '/erp' && pathname.startsWith(path)) return true;
    return false;
  };

  const sidebarClass = `${styles.sidebar} ${isExpanded ? styles.open : styles.collapsed} ${isMobile ? styles.mobile : ''}`;

  return (
    <aside 
      className={sidebarClass} 
      aria-label="Main Navigation"
    >
      <div className={styles.railHeader}>
        <Link href="/erp" className={styles.railLogoLink} title={companyName}>
          <div className={styles.railLogoBadge}>
            {logoUrl ? (
              <img src={logoUrl} alt={companyName} className={styles.railLogoImg} />
            ) : (
              <span>🦉</span>
            )}
          </div>
          {isExpanded && (
            <motion.span
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.18 }}
              className={styles.railBrandTitle}
            >
              {companyName}
            </motion.span>
          )}
        </Link>
        {!isMobile && (
          <button
            type="button"
            onClick={() => {
              hideTooltip();
              toggleSidebar();
            }}
            className={styles.railToggleBtn}
            title={isExpanded ? 'Collapse to icon rail' : 'Expand sidebar'}
            aria-label={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {isExpanded ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
          </button>
        )}
      </div>

      <div className={styles.navContainer}>
        <nav className={styles.navGroup}>
          {isExpanded && <div className={styles.sectionHeader}>Main</div>}
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${active ? styles.active : ''}`}
                onMouseEnter={(e) => showTooltip(item.name, e)}
                onMouseLeave={hideTooltip}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    className={styles.activePill}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className={styles.navIconWrap}>
                  <item.icon size={19} className={styles.navIcon} />
                </span>
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.span
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -6 }}
                      transition={{ duration: 0.15 }}
                      className={styles.navText}
                    >
                      {item.name}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            );
          })}
        </nav>

        <nav className={styles.navGroup}>
          {isExpanded && <div className={styles.sectionHeader}>System</div>}
          {adminItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${active ? styles.active : ''}`}
                onMouseEnter={(e) => showTooltip(item.name, e)}
                onMouseLeave={hideTooltip}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    className={styles.activePill}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className={styles.navIconWrap}>
                  <item.icon size={19} className={styles.navIcon} />
                </span>
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.span
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -6 }}
                      transition={{ duration: 0.15 }}
                      className={styles.navText}
                    >
                      {item.name}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Animated Floating Tooltip for Fixed Icon Rail */}
      <AnimatePresence>
        {hoveredTooltip && !isExpanded && !isMobile && (
          <motion.div
            key={hoveredTooltip.label}
            initial={{ opacity: 0, x: -8, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={styles.floatingTooltip}
            style={{
              top: hoveredTooltip.top,
              left: hoveredTooltip.left,
            }}
            role="tooltip"
          >
            {hoveredTooltip.label}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Title / Profile Trigger Under Settings */}
      <div className={styles.sidebarFooter} ref={profileMenuRef}>
        {/* Flyout Popover Menu */}
        {isProfileMenuOpen && (
          <div className={`${styles.profileFlyout} ${!isExpanded ? styles.flyoutCollapsed : ''}`} role="menu">
            {/* Header info */}
            <div className={styles.flyoutHeader}>
              <div className={styles.flyoutAvatar}>
                {logoUrl ? (
                  <img src={logoUrl} alt="Avatar" className={styles.avatarImg} />
                ) : (
                  <span>{currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : '🦉'}</span>
                )}
              </div>
              <div className={styles.flyoutUserInfo}>
                <div className={styles.flyoutUserName}>{currentUser?.name || companyName}</div>
                <div className={styles.flyoutUserEmail}>{currentUser?.email || companyName}</div>
                {currentUser?.platformRole && (
                  <span className={styles.flyoutRoleBadge}>
                    {currentUser.platformRole.replace('_', ' ')}
                  </span>
                )}
              </div>
            </div>

            <div className={styles.flyoutDivider} />

            {/* Menu options */}
            <div className={styles.flyoutItems}>
              {currentUser?.platformRole === 'SUPER_ADMIN' && (
                <Link
                  href="/super-admin"
                  className={styles.flyoutItem}
                  onClick={() => setIsProfileMenuOpen(false)}
                >
                  <Shield size={16} className={styles.flyoutItemIcon} />
                  <span>Super Admin Portal</span>
                </Link>
              )}

              <Link
                href={currentUser?.platformRole === 'SUPER_ADMIN' ? '/super-admin/support' : '/erp/support'}
                className={styles.flyoutItem}
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <Headphones size={16} className={styles.flyoutItemIcon} />
                <span>Customer Support</span>
              </Link>

              <Link
                href="/erp/settings/profile"
                className={styles.flyoutItem}
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <User size={16} className={styles.flyoutItemIcon} />
                <span>My Profile</span>
              </Link>

              <Link
                href="/erp/settings"
                className={styles.flyoutItem}
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <Settings size={16} className={styles.flyoutItemIcon} />
                <span>Account Settings</span>
              </Link>

              <div className={styles.flyoutDivider} />

              <button
                type="button"
                className={`${styles.flyoutItem} ${styles.officeOffItem}`}
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  setIsOfficeOffModalOpen(true);
                }}
              >
                <Moon size={16} className={styles.flyoutItemIcon} />
                <span>Office Off (Close Day)</span>
              </button>

              <button
                type="button"
                className={`${styles.flyoutItem} ${styles.dangerItem}`}
                onClick={handleLogout}
              >
                <LogOut size={16} className={styles.flyoutItemIcon} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Bottom Title Card Button */}
        <button
          type="button"
          className={`${styles.bottomBrandButton} ${isProfileMenuOpen ? styles.bottomBrandActive : ''}`}
          onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
          title={!isExpanded ? `${companyName} - Profile Menu` : undefined}
          aria-haspopup="true"
          aria-expanded={isProfileMenuOpen}
        >
          <div className={styles.logoMark} style={{ backgroundColor: 'transparent', boxShadow: 'none', overflow: 'hidden' }}>
            {logoUrl ? (
              <img src={logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : (
              <span style={{ fontSize: '22px', color: '#ffffff' }}>🦉</span>
            )}
          </div>
          {isExpanded && (
            <div className={styles.brandInfo}>
              <span className={styles.brandName}>{companyName}</span>
              <span className={styles.brandSubtitle}>{currentUser?.name || currentUser?.email || 'Workspace'}</span>
            </div>
          )}
          {isExpanded && (
            <ChevronsUpDown size={16} className={styles.brandChevron} />
          )}
        </button>
      </div>

      <OfficeOffModal
        isOpen={isOfficeOffModalOpen}
        onClose={() => setIsOfficeOffModalOpen(false)}
      />
    </aside>
  );
}

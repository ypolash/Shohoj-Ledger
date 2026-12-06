"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  name: string;
  href: string;
  icon: string;
  exact?: boolean;
  matchAlso?: string;
}

const navigation: NavItem[] = [
  { name: "Dashboard", href: "/erp/crm", icon: "dashboard", exact: true },
  { name: "Customers", href: "/erp/crm/customers", icon: "person_search", exact: false },
  { name: "Follow Ups", href: "/erp/crm/follow-ups", icon: "event_upcoming", exact: false },
  { name: "Leads", href: "/erp/crm/leads", icon: "view_kanban", exact: false },
  { name: "Opportunities", href: "/erp/crm/opportunities", icon: "trending_up", exact: false },
  { name: "Quotations", href: "/erp/crm/quotations", icon: "request_quote", exact: false },
];

export default function CRMLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";

  const isItemActive = (item: NavItem) => {
    if (item.exact) {
      return pathname === item.href;
    }
    if (pathname.startsWith(item.href)) {
      return true;
    }
    if (item.matchAlso && pathname.startsWith(item.matchAlso)) {
      return true;
    }
    return false;
  };

  const currentActiveItem = navigation.find(isItemActive);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {/* Top Floating Pill Navigation */}
      <div style={{ padding: "20px 24px 0 24px", flexShrink: 0, background: "var(--surface-bg)" }}>
        <header
          style={{
            background: "var(--surface-card)",
            borderRadius: "20px",
            boxShadow: "0 4px 16px rgba(15, 23, 42, 0.05)",
            border: "1px solid var(--border-main)",
            padding: "8px 12px 8px 8px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            overflowX: "auto",
          }}
        >
          {/* Left Side Section Badge */}
          <div
            style={{
              flexShrink: 0,
              background: "rgba(16, 185, 129, 0.12)",
              color: "#10b981",
              border: "1px solid rgba(16, 185, 129, 0.25)",
              padding: "7px 16px",
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: 700,
              fontSize: "13.5px",
              whiteSpace: "nowrap",
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              {currentActiveItem?.icon || "groups"}
            </span>
            <span>
              {currentActiveItem && currentActiveItem.name !== "Dashboard"
                ? `CRM · ${currentActiveItem.name}`
                : "CRM & Sales"}
            </span>
          </div>

          {/* Navigation Links */}
          <nav
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              flex: 1,
              flexWrap: "nowrap",
              overflowX: "auto",
            }}
          >
            {navigation.map((item) => {
              const active = isItemActive(item);

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  style={{
                    fontSize: "13px",
                    fontWeight: active ? 600 : 500,
                    color: active ? "#ffffff" : "var(--text-secondary)",
                    textDecoration: "none",
                    transition: "all 0.15s ease",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "7px 14px",
                    borderRadius: "12px",
                    background: active
                      ? "linear-gradient(135deg, #10b981, #059669)"
                      : "transparent",
                    boxShadow: active ? "0 4px 12px rgba(16, 185, 129, 0.3)" : "none",
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{
                      fontSize: "17px",
                      color: active ? "#ffffff" : "var(--text-muted)",
                    }}
                  >
                    {item.icon}
                  </span>
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </header>
      </div>

      {/* Main CRM Content Area */}
      <div style={{ flex: 1, overflowY: "auto", padding: "24px", background: "var(--surface-bg)" }}>
        {children}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

interface NavTab {
  name: string;
  href: string;
  icon: string;
}

const ACADEMY_TABS: NavTab[] = [
  { name: "Students", href: "/erp/education/students", icon: "school" },
  { name: "Teachers", href: "/erp/education/teachers", icon: "group" },
  { name: "Subjects", href: "/erp/education/subjects", icon: "menu_book" },
  { name: "Departments", href: "/erp/education/departments", icon: "corporate_fare" },
  { name: "Classes", href: "/erp/education/classes", icon: "calendar_month" },
  { name: "Finance", href: "/erp/education/finance", icon: "payments" },
];

export default function EducationLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/settings/project-presets")
      .then((r) => r.json())
      .then((d) => {
        if (!isMounted) return;
        if (d.success) {
          const isEdu = Boolean(
            d.defaultPreset?.toLowerCase().includes("education") ||
            d.defaultPreset?.toLowerCase().includes("academic")
          );
          if (!isEdu) {
            router.replace("/erp");
            return;
          }
          setIsAuthorized(true);
        } else {
          setIsAuthorized(true);
        }
      })
      .catch(() => {
        if (isMounted) setIsAuthorized(true);
      });

    return () => {
      isMounted = false;
    };
  }, [router]);

  const isItemActive = (item: NavTab) => {
    return pathname.startsWith(item.href);
  };

  const currentActiveItem = ACADEMY_TABS.find(isItemActive);

  if (isAuthorized === false) {
    return null;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {/* Top Floating Navigation */}
      <div style={{ padding: "16px 24px 0 24px", flexShrink: 0, background: "var(--surface-bg)" }}>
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
            scrollbarWidth: "none",
            msOverflowStyle: "none",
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
              {currentActiveItem?.icon || "school"}
            </span>
            <span>
              {currentActiveItem
                ? `Education · ${currentActiveItem.name}`
                : "Student & Teacher Academy"}
            </span>
          </div>

          {/* Navigation Links (0px radius) */}
          <nav
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              flex: 1,
              flexWrap: "nowrap",
              overflowX: "auto",
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {ACADEMY_TABS.map((item) => {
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
                    padding: "7px 16px",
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
                      fontSize: "16px",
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

      {/* Main Workspace Content Area */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "20px 24px",
          background: "var(--surface-bg)",
          minHeight: 0,
        }}
      >
        {children}
      </div>
    </div>
  );
}

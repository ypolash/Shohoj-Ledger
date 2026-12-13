"use client";

import React from "react";
import { 
  Building2, 
  User, 
  Terminal, 
  Layers, 
  ShieldCheck, 
  Rocket, 
  ArrowLeft, 
  Check, 
  Sparkles,
  Server,
  Database,
  Cpu
} from "lucide-react";

interface Step4Props {
  formData: {
    companyName: string;
    companyEmail: string;
    phone: string;
    logoUrl: string;
    businessType: string;
    industryTemplate: string;
    selectedModules: string[];
    ownerName: string;
    ownerEmail: string;
  };
  isLoading: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

const MODULE_LABELS: Record<string, string> = {
  finance: "Finance & Accounts",
  hr: "HR & Attendance",
  payroll: "Payroll Processing",
  crm: "CRM & Sales Orders",
  inventory: "Inventory & Warehouses",
  procurement: "Procurement & Suppliers"
};

const TEMPLATE_LABELS: Record<string, string> = {
  // Product Presets
  goods_consumer: "Goods & Consumer",
  goods: "Goods & Consumer",
  hotel_restaurant: "Hotel & Resturant",
  hotel: "Hotel & Resturant",
  pharmacy: "Pharmecy",
  electronic_gadget: "Electronic & Gadget",
  electronics: "Electronic & Gadget",
  beauty_cosmetics: "Beuty & Cosmetics",
  cosmetics: "Beuty & Cosmetics",

  // Service Presets
  it: "IT & Software Agency",
  media: "Video & Media Agency",
  retail: "Retail & E-Commerce",
  manufacturing: "Manufacturing & Plant",
  wholesale: "Wholesale & Logistics",
  healthcare: "Healthcare & Pharma",
  consulting: "Consulting & Professional",
  education: "Education & Academy"
};

export function Step4ReviewLaunch({ formData, isLoading, onBack, onSubmit }: Step4Props) {
  return (
    <div style={cardContainerStyle}>
      {/* Top indigo glow line */}
      <div style={topGlowLine} />

      {/* Review Card */}
      <div style={reviewCardBox}>
        {/* Brand Banner */}
        <div style={brandBannerStyle}>
          <div style={logoWrapper}>
            {formData.logoUrl ? (
              <img src={formData.logoUrl} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <Building2 size={18} color="#1d64e8" />
            )}
          </div>
          <div>
            <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: "6px" }}>
              {formData.companyName || "Your Enterprise"}
              <Sparkles size={14} color="#1d64e8" />
            </div>
            <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "1px" }}>
              <span style={{ color: "#1d64e8", fontWeight: 600 }}>{formData.businessType} Based</span> · {formData.companyEmail}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          <div style={summaryTileStyle}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#94a3b8", marginBottom: "2px" }}>
              <Terminal size={12} color="#1d64e8" />
              <span style={summaryLabelStyle}>Industry Architecture</span>
            </div>
            <div style={summaryValueStyle}>
              {TEMPLATE_LABELS[formData.industryTemplate] || formData.industryTemplate}
            </div>
          </div>

          <div style={summaryTileStyle}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#94a3b8", marginBottom: "2px" }}>
              <User size={12} color="#1d64e8" />
              <span style={summaryLabelStyle}>Root Workspace Owner</span>
            </div>
            <div style={summaryValueStyle}>
              {formData.ownerName} <span style={{ color: "#64748b", fontWeight: 400, fontSize: "0.76rem" }}>({formData.ownerEmail})</span>
            </div>
          </div>
        </div>

        {/* Active Modules */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "6px" }}>
            <Layers size={13} color="#1d64e8" />
            <span style={summaryLabelStyle}>Active ERP Modules ({formData.selectedModules.length})</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {formData.selectedModules.map((mId) => (
              <span key={mId} style={moduleChipStyle}>
                <Check size={10} color="#1d64e8" />
                {MODULE_LABELS[mId] || mId}
              </span>
            ))}
          </div>
        </div>

        {/* Infrastructure Guarantee Banner */}
        <div style={infraBannerStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Database size={16} color="#1d64e8" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0f172a" }}>
                Multi-Tenant Sharding & Role-Based Access Control Ready
              </div>
              <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "1px" }}>
                Instant schema migration, AES-256 encrypted storage, and verification dispatch.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Footer */}
      <div style={footerStyle}>
        <button
          type="button"
          onClick={onBack}
          disabled={isLoading}
          style={secondaryButtonStyle}
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={isLoading}
          style={launchButtonStyle}
        >
          <Rocket size={16} />
          <span>{isLoading ? "Provisioning..." : "Launch Enterprise Workspace"}</span>
        </button>
      </div>
    </div>
  );
}

/* Styles */
const cardContainerStyle: React.CSSProperties = {
  position: "relative",
  background: "#ffffff",
  border: "1px solid rgba(21, 87, 208, 0.1)",
  borderRadius: "20px",
  padding: "18px 24px",
  width: "100%",
  maxWidth: "100%",
  margin: "0",
  boxShadow: "0 20px 50px -15px rgba(15, 45, 100, 0.14)",
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  color: "#0f172a",
  overflow: "hidden",
  transform: "translateZ(0)"
};

const topGlowLine: React.CSSProperties = {
  position: "absolute",
  top: 0,
  left: "10%",
  right: "10%",
  height: "2px",
  background: "linear-gradient(90deg, transparent, #2575fc, #1557d0, transparent)",
  opacity: 0.7
};

const reviewCardBox: React.CSSProperties = {
  background: "#f8fafc",
  borderRadius: "14px",
  padding: "14px 16px",
  border: "1px solid #e2e8f0",
  display: "flex",
  flexDirection: "column",
  gap: "12px"
};

const brandBannerStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  borderBottom: "1px solid #e2e8f0",
  paddingBottom: "10px"
};

const logoWrapper: React.CSSProperties = {
  width: "38px",
  height: "38px",
  borderRadius: "10px",
  background: "rgba(37, 117, 252, 0.1)",
  border: "1px solid rgba(37, 117, 252, 0.25)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
  flexShrink: 0
};

const summaryTileStyle: React.CSSProperties = {
  background: "#ffffff",
  padding: "9px 12px",
  borderRadius: "10px",
  border: "1px solid #e2e8f0"
};

const summaryLabelStyle: React.CSSProperties = {
  fontSize: "0.68rem",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "#64748b"
};

const summaryValueStyle: React.CSSProperties = {
  fontSize: "0.84rem",
  fontWeight: 700,
  color: "#0f172a"
};

const moduleChipStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
  padding: "4px 10px",
  borderRadius: "16px",
  background: "rgba(37, 117, 252, 0.08)",
  color: "#1557d0",
  fontSize: "0.72rem",
  fontWeight: 600,
  border: "1px solid rgba(37, 117, 252, 0.22)"
};

const infraBannerStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: "10px",
  background: "rgba(37, 117, 252, 0.06)",
  border: "1px solid rgba(37, 117, 252, 0.2)"
};

const footerStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  paddingTop: "10px",
  borderTop: "1px solid #f1f5f9"
};

const secondaryButtonStyle: React.CSSProperties = {
  background: "#f8fafc",
  color: "#334155",
  border: "1px solid #e2e8f0",
  padding: "9px 18px",
  borderRadius: "10px",
  fontSize: "0.86rem",
  fontWeight: 600,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: "6px",
  transition: "all 0.2s ease"
};

const launchButtonStyle: React.CSSProperties = {
  background: "linear-gradient(135deg, #2575fc 0%, #1557d0 100%)",
  color: "#ffffff",
  border: "none",
  padding: "10px 24px",
  borderRadius: "10px",
  fontSize: "0.92rem",
  fontWeight: 700,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  boxShadow: "0 10px 24px -6px rgba(21, 87, 208, 0.5)",
  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)"
};

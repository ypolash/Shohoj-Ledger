"use client";

import React from "react";
import { 
  ShoppingBag,
  UtensilsCrossed,
  Pill,
  Smartphone,
  Sparkles,
  Terminal, 
  Store, 
  Factory, 
  Truck, 
  HeartPulse, 
  Building2, 
  Layers, 
  ArrowRight, 
  ArrowLeft, 
  Check, 
  Wallet, 
  Users, 
  CreditCard, 
  Package, 
  ShoppingCart, 
  Handshake,
  Video,
  ChevronRight,
  GraduationCap
} from "lucide-react";
import { 
  mapIndustryToProjectPreset 
} from "@/lib/projects/projectPresets";

export interface IndustryTemplateItem {
  id: string;
  name: string;
  desc: string;
  icon: React.ReactNode;
}

interface Step2Props {
  formData: {
    businessType?: string;
    industryTemplate: string;
    projectPreset?: string;
    selectedModules: string[];
  };
  errors: Record<string, string>;
  updateForm: (field: string, value: any) => void;
  onBack: () => void;
  onNext: () => void;
}

const MODULES = [
  { id: "finance", label: "Finance & Accounts", icon: <Wallet size={18} /> },
  { id: "hr", label: "HR & Attendance", icon: <Users size={18} /> },
  { id: "payroll", label: "Payroll Processing", icon: <CreditCard size={18} /> },
  { id: "crm", label: "CRM & Sales Orders", icon: <Handshake size={18} /> },
  { id: "inventory", label: "Inventory & Warehouses", icon: <Package size={18} /> },
  { id: "procurement", label: "Procurement & Suppliers", icon: <ShoppingCart size={18} /> }
];

// Product-Based Presets
export const PRODUCT_INDUSTRY_TEMPLATES: IndustryTemplateItem[] = [
  {
    id: "goods_consumer",
    name: "Goods & Consumer",
    desc: "FMCG, Groceries, Packaging & Fast Retail",
    icon: <ShoppingBag size={20} />
  },
  {
    id: "hotel_restaurant",
    name: "Hotel & Resturant",
    desc: "Dining, Hospitality, POS & Kitchen Orders",
    icon: <UtensilsCrossed size={20} />
  },
  {
    id: "pharmacy",
    name: "Pharmecy",
    desc: "Medicine, Prescriptions & Batch Expiry",
    icon: <Pill size={20} />
  },
  {
    id: "electronic_gadget",
    name: "Electronic & Gadget",
    desc: "Devices, Serial Tracking & Tech Specs",
    icon: <Smartphone size={20} />
  },
  {
    id: "beauty_cosmetics",
    name: "Beuty & Cosmetics",
    desc: "Skincare, Personal Care & Makeup Bundles",
    icon: <Sparkles size={20} />
  }
];

// Service-Based Presets
export const SERVICE_INDUSTRY_TEMPLATES: IndustryTemplateItem[] = [
  { id: "it", name: "IT & Software Agency", desc: "Sprints, Milestones & Engineering", icon: <Terminal size={20} /> },
  { id: "media", name: "Video & Media Agency", desc: "Shoots, Talent & Multi-Cut Edits", icon: <Video size={20} /> },
  { id: "retail", name: "Retail & E-Commerce", desc: "POS, Cart Orders & Fast Dispatch", icon: <Store size={20} /> },
  { id: "manufacturing", name: "Manufacturing & Plant", desc: "BOM, Assembly & Batch Control", icon: <Factory size={20} /> },
  { id: "wholesale", name: "Wholesale & Logistics", desc: "Warehouses, Fleet & Distributions", icon: <Truck size={20} /> },
  { id: "healthcare", name: "Healthcare & Pharma", desc: "Clinical Ledgers & Inventory Safety", icon: <HeartPulse size={20} /> },
  { id: "consulting", name: "Consulting & Professional", desc: "Retainers, Billable Hours & Audits", icon: <Building2 size={20} /> },
  { id: "education", name: "Education & Academy", desc: "Curriculum, Cohorts & Certifications", icon: <GraduationCap size={20} /> }
];

export function Step2IndustryModules({ formData, errors, updateForm, onBack, onNext }: Step2Props) {
  const isProduct = !formData.businessType || formData.businessType.toLowerCase().includes("product");
  const activeTemplates = isProduct ? PRODUCT_INDUSTRY_TEMPLATES : SERVICE_INDUSTRY_TEMPLATES;

  const handleIndustrySelect = (tmplId: string) => {
    updateForm("industryTemplate", tmplId);
    const recommendedPreset = mapIndustryToProjectPreset(tmplId);
    updateForm("projectPreset", recommendedPreset);
  };

  // Automatically select the first template if current selection is invalid for this business type
  React.useEffect(() => {
    const isCurrentValid = activeTemplates.some((t) => t.id === formData.industryTemplate);
    if (!isCurrentValid && activeTemplates.length > 0) {
      handleIndustrySelect(activeTemplates[0].id);
    }
  }, [formData.businessType, activeTemplates]);

  const handleModuleToggle = (modId: string) => {
    const current = formData.selectedModules;
    if (current.includes(modId)) {
      updateForm("selectedModules", current.filter((id) => id !== modId));
    } else {
      updateForm("selectedModules", [...current, modId]);
    }
  };

  return (
    <div style={cardContainerStyle}>
      {/* Top emerald glow line */}
      <div style={topGlowLine} />

      {/* 1. Industry Presets Grid */}
      <div>
        <label style={labelStyle}>
          1. Industry Template Preset <span style={{ color: "#1d64e8", textTransform: "none", fontWeight: 500 }}>· Provisions Chart of Accounts &amp; Roles</span>
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "8px" }}>
          {activeTemplates.map((tmpl, index) => {
            const isSelected = formData.industryTemplate === tmpl.id;
            // For 5 items: first 3 span 2 cols, last 2 span 3 cols (perfect 3 + 2 layout across 6 cols)
            // For 8 items: first 6 span 2 cols, last 2 span 3 cols
            const isSpan3 = activeTemplates.length === 5 
              ? index >= 3 
              : (activeTemplates.length === 8 ? index >= 6 : false);

            return (
              <div
                key={tmpl.id}
                onClick={() => handleIndustrySelect(tmpl.id)}
                style={{
                  ...templateCardStyle,
                  gridColumn: isSpan3 ? "span 3" : "span 2",
                  borderColor: isSelected ? "#2563eb" : "#e2e8f0",
                  background: isSelected ? "rgba(37, 117, 252, 0.08)" : "#f8fafc",
                  boxShadow: isSelected ? "0 4px 14px -2px rgba(37, 117, 252, 0.2)" : "none",
                  transform: isSelected ? "translateY(-1px)" : "none"
                }}
              >
                <div style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "7px",
                  background: isSelected ? "rgba(37, 117, 252, 0.16)" : "#e2e8f0",
                  color: isSelected ? "#1557d0" : "#64748b",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0
                }}>
                  {tmpl.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: "0.8rem", color: isSelected ? "#1557d0" : "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {tmpl.name}
                  </div>
                  <div style={{ fontSize: "0.68rem", color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {tmpl.desc}
                  </div>
                </div>
                {isSelected && (
                  <div style={checkBadgeStyle}>
                    <Check size={10} color="#ffffff" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Enabled Modules Selection */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
          <label style={{ ...labelStyle, marginBottom: 0 }}>
            2. Active ERP Modules ({formData.selectedModules.length} selected)
          </label>
          {errors.selectedModules && <span style={{ fontSize: "0.74rem", color: "#f87171", fontWeight: 600 }}>{errors.selectedModules}</span>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
          {MODULES.map((mod) => {
            const isChecked = formData.selectedModules.includes(mod.id);
            return (
              <div
                key={mod.id}
                onClick={() => handleModuleToggle(mod.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 14px",
                  borderRadius: "12px",
                  cursor: "pointer",
                  background: isChecked ? "rgba(37, 117, 252, 0.08)" : "#f8fafc",
                  border: isChecked ? "1.5px solid #2563eb" : "1px solid #e2e8f0",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  color: isChecked ? "#1557d0" : "#0f172a",
                  userSelect: "none",
                  transition: "all 0.15s ease"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ color: isChecked ? "#1d64e8" : "#64748b" }}>
                    {mod.icon}
                  </div>
                  <span>{mod.label}</span>
                </div>
                <div style={{
                  width: "16px",
                  height: "16px",
                  borderRadius: "5px",
                  border: isChecked ? "none" : "1.5px solid #cbd5e1",
                  background: isChecked ? "#2563eb" : "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.15s"
                }}>
                  {isChecked && <Check size={11} color="#ffffff" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Footer */}
      <div style={footerStyle}>
        <button
          type="button"
          onClick={onBack}
          style={secondaryButtonStyle}
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          style={primaryButtonStyle}
        >
          <span>Continue to Security</span>
          <ArrowRight size={15} />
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

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.72rem",
  fontWeight: 700,
  color: "#334155",
  marginBottom: "6px",
  textTransform: "uppercase",
  letterSpacing: "0.08em"
};

const templateCardStyle: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: "10px",
  cursor: "pointer",
  border: "1.5px solid #e2e8f0",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
  userSelect: "none"
};

const checkBadgeStyle: React.CSSProperties = {
  width: "16px",
  height: "16px",
  borderRadius: "50%",
  background: "#2563eb",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0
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

const primaryButtonStyle: React.CSSProperties = {
  background: "linear-gradient(135deg, #2575fc 0%, #1557d0 100%)",
  color: "#ffffff",
  border: "none",
  padding: "10px 22px",
  borderRadius: "10px",
  fontSize: "0.88rem",
  fontWeight: 600,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: "6px",
  boxShadow: "0 10px 22px -8px rgba(21, 87, 208, 0.5)",
  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)"
};

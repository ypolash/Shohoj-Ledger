"use client";

import React, { useState } from "react";
import { 
  User, 
  Mail, 
  Lock, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Check, 
  ArrowRight, 
  ArrowLeft,
  KeyRound,
  CheckCircle2
} from "lucide-react";

interface Step3Props {
  formData: {
    ownerName: string;
    ownerEmail: string;
    ownerPassword: string;
    confirmPassword: string;
    agreeToRules: boolean;
  };
  errors: Record<string, string>;
  updateForm: (field: string, value: any) => void;
  onBack: () => void;
  onNext: () => void;
}

export function Step3AdminSecurity({ formData, errors, updateForm, onBack, onNext }: Step3Props) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Live Password Checklist
  const hasLength = formData.ownerPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(formData.ownerPassword);
  const hasLower = /[a-z]/.test(formData.ownerPassword);
  const hasNumber = /\d/.test(formData.ownerPassword);

  const strengthScore = [hasLength, hasUpper, hasLower, hasNumber].filter(Boolean).length;

  // Live Password Match Check
  const hasConfirmText = formData.confirmPassword.length > 0;
  const passwordsMatch = hasConfirmText && formData.ownerPassword === formData.confirmPassword;
  const passwordsMismatch = hasConfirmText && formData.ownerPassword !== formData.confirmPassword;

  return (
    <div style={cardContainerStyle}>
      {/* Top coral/rose glow line */}
      <div style={topGlowLine} />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        <div>
          <label style={labelStyle}>Root Administrator Full Name *</label>
          <div style={inputWrapperStyle}>
            <User size={16} color="#94a3b8" style={inputIconStyle} />
            <input
              type="text"
              value={formData.ownerName}
              onChange={(e) => updateForm("ownerName", e.target.value)}
              placeholder="e.g. Sarah Chowdhury"
              style={{
                ...inputStyle,
                borderColor: errors.ownerName ? "#dc2626" : "#e2e8f0"
              }}
            />
          </div>
          {errors.ownerName && <span style={errorTextStyle}>{errors.ownerName}</span>}
        </div>

        <div>
          <label style={labelStyle}>Root Administrator Login Email *</label>
          <div style={inputWrapperStyle}>
            <Mail size={16} color="#94a3b8" style={inputIconStyle} />
            <input
              type="email"
              value={formData.ownerEmail}
              onChange={(e) => updateForm("ownerEmail", e.target.value)}
              placeholder="sarah@apexindustrial.com"
              style={{
                ...inputStyle,
                borderColor: errors.ownerEmail ? "#dc2626" : "#e2e8f0"
              }}
            />
          </div>
          {errors.ownerEmail && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "6px", marginTop: "3px" }}>
              <span style={errorTextStyle}>{errors.ownerEmail}</span>
              {errors.ownerEmail.toLowerCase().includes("already registered") && (
                <a
                  href="/login"
                  style={{
                    fontSize: "0.74rem",
                    color: "#1d64e8",
                    fontWeight: 700,
                    textDecoration: "underline"
                  }}
                >
                  Sign in instead →
                </a>
              )}
            </div>
          )}
        </div>

        <div>
          <label style={labelStyle}>Master Password *</label>
          <div style={inputWrapperStyle}>
            <Lock size={16} color="#94a3b8" style={inputIconStyle} />
            <input
              type={showPassword ? "text" : "password"}
              value={formData.ownerPassword}
              onChange={(e) => updateForm("ownerPassword", e.target.value)}
              placeholder="••••••••••••"
              style={{
                ...inputStyle,
                paddingRight: "40px",
                borderColor: errors.ownerPassword ? "#dc2626" : "#e2e8f0"
              }}
            />
            <button
              type="button"
              id="toggle-owner-password"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              style={eyeBtnStyle}
            >
              {showPassword ? <EyeOff size={16} color="#64748b" /> : <Eye size={16} color="#64748b" />}
            </button>
          </div>
          {errors.ownerPassword && <span style={errorTextStyle}>{errors.ownerPassword}</span>}
        </div>

        <div>
          <label style={labelStyle}>Confirm Master Password *</label>
          <div style={inputWrapperStyle}>
            <KeyRound size={16} color="#94a3b8" style={inputIconStyle} />
            <input
              type={showConfirmPassword ? "text" : "password"}
              value={formData.confirmPassword}
              onChange={(e) => updateForm("confirmPassword", e.target.value)}
              placeholder="••••••••••••"
              style={{
                ...inputStyle,
                paddingRight: "40px",
                borderColor: passwordsMismatch
                  ? "#dc2626"
                  : passwordsMatch
                  ? "#10b981"
                  : errors.confirmPassword
                  ? "#dc2626"
                  : "#e2e8f0"
              }}
            />
            <button
              type="button"
              id="toggle-confirm-password"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              style={eyeBtnStyle}
            >
              {showConfirmPassword ? <EyeOff size={16} color="#64748b" /> : <Eye size={16} color="#64748b" />}
            </button>
          </div>
          {passwordsMismatch ? (
            <span style={errorTextStyle}>Passwords do not match</span>
          ) : passwordsMatch ? (
            <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.74rem", color: "#34d399", marginTop: "3px", fontWeight: 600 }}>
              <CheckCircle2 size={12} /> Passwords match
            </span>
          ) : errors.confirmPassword ? (
            <span style={errorTextStyle}>{errors.confirmPassword}</span>
          ) : null}
        </div>
      </div>

      {/* Real-time Password Strength & Rule Badges */}
      <div style={ruleBoxStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Cryptographic Security Strength
          </span>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: strengthScore === 4 ? "#059669" : strengthScore >= 2 ? "#d97706" : "#64748b" }}>
            {strengthScore === 4 ? "EXCELLENT" : strengthScore >= 2 ? "MODERATE" : "MINIMAL"}
          </span>
        </div>

        {/* Strength Progress Segments */}
        <div style={{ display: "flex", gap: "5px", marginBottom: "8px" }}>
          {[1, 2, 3, 4].map((level) => {
            const isFilled = strengthScore >= level;
            const barColor = strengthScore === 4 ? "#10b981" : strengthScore >= 2 ? "#f59e0b" : "#f43f5e";
            return (
              <div
                key={level}
                style={{
                  flex: 1,
                  height: "3px",
                  borderRadius: "2px",
                  background: isFilled ? barColor : "#e2e8f0",
                  boxShadow: "none",
                  transition: "all 0.3s ease"
                }}
              />
            );
          })}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
          {[
            { label: "8+ Chars", valid: hasLength },
            { label: "Uppercase", valid: hasUpper },
            { label: "Lowercase", valid: hasLower },
            { label: "Number (0-9)", valid: hasNumber }
          ].map((r, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "0.74rem", color: r.valid ? "#059669" : "#64748b" }}>
              <div style={{
                width: "14px",
                height: "14px",
                borderRadius: "50%",
                background: r.valid ? "rgba(16, 185, 129, 0.14)" : "#ffffff",
                border: r.valid ? "1px solid #10b981" : "1px solid #cbd5e1",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}>
                {r.valid ? <Check size={9} color="#059669" /> : <span style={{ fontSize: "7px", color: "#94a3b8" }}>•</span>}
              </div>
              <span style={{ fontWeight: r.valid ? 600 : 400, whiteSpace: "nowrap" }}>{r.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Rules & Policy Checkbox */}
      <div>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            cursor: "pointer",
            fontSize: "0.8rem",
            color: "#475569",
            lineHeight: 1.3
          }}
        >
          <input
            type="checkbox"
            checked={formData.agreeToRules}
            onChange={(e) => updateForm("agreeToRules", e.target.checked)}
            style={{ width: "16px", height: "16px", accentColor: "#2563eb" }}
          />
          <span>
            I agree to the <strong style={{ color: "#0f172a" }}>Enterprise Tenant Isolation Policy</strong>, Data Sovereignty Standards, and Service Terms.
          </span>
        </label>
        {errors.agreeToRules && <span style={errorTextStyle}>{errors.agreeToRules}</span>}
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
          <span>Review & Launch</span>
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
  padding: "20px 26px",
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

const inputWrapperStyle: React.CSSProperties = {
  position: "relative",
  width: "100%"
};

const inputIconStyle: React.CSSProperties = {
  position: "absolute",
  left: "12px",
  top: "50%",
  transform: "translateY(-50%)",
  pointerEvents: "none"
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 14px 10px 36px",
  borderRadius: "10px",
  border: "1px solid #e2e8f0",
  background: "#f8fafc",
  color: "#0f172a",
  fontSize: "0.88rem",
  boxSizing: "border-box",
  outline: "none",
  transition: "all 0.2s ease"
};

const eyeBtnStyle: React.CSSProperties = {
  position: "absolute",
  right: "12px",
  top: "50%",
  transform: "translateY(-50%)",
  background: "transparent",
  border: "none",
  padding: "4px",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "6px",
  outline: "none"
};

const errorTextStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.74rem",
  color: "#dc2626",
  marginTop: "4px",
  fontWeight: 600
};

const ruleBoxStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: "12px",
  background: "#f8fafc",
  border: "1px solid #e2e8f0"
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

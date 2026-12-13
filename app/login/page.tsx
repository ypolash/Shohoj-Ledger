"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Zap,
} from "lucide-react";
import styles from "./login.module.css";
import { WaveCurtain, type WaveDirection } from "./WaveCurtain";

type AuthMode = "signin" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [waveDirection, setWaveDirection] = useState<WaveDirection | null>(null);

  // Sign In state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Create Account starter state
  const [companyName, setCompanyName] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");

  const router = useRouter();
  const isAnimating = waveDirection !== null;

  const triggerSwitch = (target: AuthMode) => {
    if (isAnimating || mode === target) return;
    setError("");
    setWaveDirection(target === "signup" ? "toSignup" : "toSignin");
  };

  const handleMidpoint = useCallback(() => {
    setMode((prev) => (prev === "signin" ? "signup" : "signin"));
  }, []);

  const handleWaveComplete = useCallback(() => {
    setWaveDirection(null);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        if (data?.requiresVerification) {
          router.push(
            `/verify-email?email=${encodeURIComponent(data.email || email.trim())}`
          );
          return;
        }
        setError(data?.message || "Invalid credentials. Please try again.");
        setIsLoading(false);
        return;
      }

      // Hard redirect to ensure session cookie is sent and all server components re-render cleanly
      window.location.href = "/erp";
    } catch (err: unknown) {
      console.error("Login failure:", err);
      setError("An unexpected error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleStartSignup = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (companyName.trim()) params.set("companyName", companyName.trim());
    if (companyEmail.trim()) params.set("companyEmail", companyEmail.trim());
    const qs = params.toString();
    router.push(qs ? `/signup?${qs}` : "/signup");
  };

  return (
    <div className={styles.container}>
      <div className={styles.ambientGlowLeft} />
      <div className={styles.ambientGlowRight} />

      <div
        className={`${styles.authWrapper} ${
          mode === "signup" ? styles.authWrapperFlipped : ""
        }`}
      >
        {/* Liquid Wave Sweep Overlay */}
        <WaveCurtain
          direction={waveDirection}
          onMidpoint={handleMidpoint}
          onComplete={handleWaveComplete}
        />

        {/* Blue Brand Panel */}
        <div className={styles.brandSection}>
          <div className={styles.sphereSmallTop} />
          <div className={styles.sphereLarge} />

          <div className={styles.brandContent}>
            <div className={styles.brandHeader}>
              <div className={styles.logoBadge}>
                <div className={styles.logoIcon} />
              </div>
              <span className={styles.brandName}>Shohoj Ledger</span>
            </div>

            {mode === "signin" ? (
              <>
                <h1 className={styles.brandHeadline}>Welcome Back</h1>
                <p className={styles.brandTagline}>
                  Your ledger &amp; team, in one place
                </p>
                <p className={styles.brandDescription}>
                  Sign in to access financial ledgers, corporate reserves, HR
                  operations, and real-time enterprise governance.
                </p>
              </>
            ) : (
              <>
                <h1 className={styles.brandHeadline}>Hello, Friend</h1>
                <p className={styles.brandTagline}>
                  Start your enterprise workspace
                </p>
                <p className={styles.brandDescription}>
                  Launch a multi-tenant Shohoj Ledger organization in minutes
                  with tailored ERP modules and role-based security.
                </p>
              </>
            )}

            <div className={styles.featureList}>
              <div className={styles.featureItem}>
                <div className={styles.featureIconWrap}>
                  <ShieldCheck size={16} />
                </div>
                <span>Multi-Tenant Security &amp; Audit Trails</span>
              </div>
              <div className={styles.featureItem}>
                <div className={styles.featureIconWrap}>
                  <Zap size={16} />
                </div>
                <span>Real-Time Ledger Settlement</span>
              </div>
              <div className={styles.featureItem}>
                <div className={styles.featureIconWrap}>
                  <BarChart3 size={16} />
                </div>
                <span>Autonomous Payroll, CRM &amp; Stock</span>
              </div>
            </div>
          </div>

          <div className={styles.brandFooter}>
            <span className={styles.statusDot} />
            <span>Operational · v3.0.0 Enterprise</span>
          </div>
        </div>

        {/* White Form Panel */}
        <div className={styles.formSection}>
          <div className={styles.sphereCorner} />

          <div className={styles.formCard}>
            {mode === "signin" ? (
              <>
                <h2 className={styles.title}>Sign in</h2>
                <p className={styles.subtitle}>
                  Enter your credentials to access your workspace
                </p>

                <form
                  onSubmit={handleLogin}
                  className={styles.form}
                  suppressHydrationWarning
                >
                  <div className={styles.formGroup} suppressHydrationWarning>
                    <label htmlFor="email" className={styles.label}>
                      Email or Employee ID
                    </label>
                    <div className={styles.inputWrapper}>
                      <Mail size={16} className={styles.inputIcon} />
                      <input
                        id="email"
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={styles.input}
                        placeholder="user@shohojsolution.com or EMP-101"
                        required
                        autoComplete="username"
                        suppressHydrationWarning
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup} suppressHydrationWarning>
                    <div className={styles.passwordLabelRow}>
                      <label htmlFor="password" className={styles.label}>
                        Password
                      </label>
                      <Link
                        href="/forgot-password"
                        className={styles.forgotPasswordLink}
                        id="link-forgot-password"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className={styles.passwordWrapper} suppressHydrationWarning>
                      <Lock size={16} className={styles.inputIcon} />
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={styles.passwordInput}
                        placeholder="••••••••"
                        required
                        autoComplete="current-password"
                        suppressHydrationWarning
                      />
                      <button
                        type="button"
                        id="toggle-password-visibility"
                        onClick={() => setShowPassword(!showPassword)}
                        className={styles.eyeButton}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        title={showPassword ? "Hide password" : "Show password"}
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && <div className={styles.error}>{error}</div>}

                  <button
                    type="submit"
                    id="btn-login-submit"
                    className={styles.button}
                    disabled={isLoading || isAnimating}
                  >
                    {isLoading ? "Signing In..." : "Sign in"}
                  </button>
                </form>

                <div className={styles.switchPrompt}>
                  Don&apos;t have an account?
                  <button
                    type="button"
                    className={styles.switchButton}
                    onClick={() => triggerSwitch("signup")}
                    disabled={isAnimating}
                  >
                    Create account
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className={styles.title}>Create account</h2>
                <p className={styles.subtitle}>
                  Set up your company workspace in our 4-step onboarding wizard
                </p>

                <form onSubmit={handleStartSignup} className={styles.form}>
                  <div className={styles.formGroup}>
                    <label htmlFor="companyName" className={styles.label}>
                      Organization Name
                    </label>
                    <div className={styles.inputWrapper}>
                      <Building2 size={16} className={styles.inputIcon} />
                      <input
                        id="companyName"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className={styles.input}
                        placeholder="e.g. Acme Trading Ltd."
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="companyEmail" className={styles.label}>
                      Work Email
                    </label>
                    <div className={styles.inputWrapper}>
                      <Mail size={16} className={styles.inputIcon} />
                      <input
                        id="companyEmail"
                        type="email"
                        value={companyEmail}
                        onChange={(e) => setCompanyEmail(e.target.value)}
                        className={styles.input}
                        placeholder="you@company.com"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className={styles.button}
                    disabled={isAnimating}
                  >
                    <span>Continue to Setup</span>
                    <ArrowRight size={17} />
                  </button>
                </form>

                <div className={styles.switchPrompt}>
                  Already have an account?
                  <button
                    type="button"
                    className={styles.switchButton}
                    onClick={() => triggerSwitch("signin")}
                    disabled={isAnimating}
                  >
                    Sign in
                  </button>
                </div>
              </>
            )}

            <div className={styles.footer}>
              Return to{" "}
              <Link href="/" className={styles.link}>
                Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

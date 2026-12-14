import { useState, FormEvent } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import Button from "../components/Button";
import "./Login.css";

export default function Login() {
  const { loginAsDemo } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"client" | "professional">("client");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "signup") {
        // Pass role in user metadata — the database trigger
        // (handle_new_user) reads this to create the profiles row
        // server-side, bypassing RLS.
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { role },
          },
        });
        if (signUpError) throw signUpError;

        // Don't navigate — user needs to confirm their email first
        setSignupSuccess(true);
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        const redirectTo = searchParams.get("redirect") || "/app";
        navigate(redirectTo);
      }
    } catch (err: any) {
      const msg = err?.message || err?.error_description || JSON.stringify(err);
      setError(msg || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  // ── Email confirmation success screen ──────────────────────
  if (signupSuccess) {
    return (
      <div className="login-page">
        <div className="login-hero">
          <div className="login-hero__eyebrow">AI-powered nutrition tracking for every cuisine</div>
          <h1 className="login-hero__title">
            Generic apps guess your food.<br />
            We <em>measure</em> it properly.
          </h1>
          <p className="login-hero__subtitle">
            A photo-based meal tracker that understands regional cuisines
            worldwide — portion-aware, culturally accurate.
          </p>
          <div className="login-hero__grid">
            <div className="login-hero__cell">
              <div className="login-hero__cell-label">For you</div>
              <div className="login-hero__cell-text">
                One dashboard, every client's daily log, flagged deviations.
              </div>
            </div>
            <div className="login-hero__cell">
              <div className="login-hero__cell-label">For clients</div>
              <div className="login-hero__cell-text">
                Snap a photo, answer two quick questions, done.
              </div>
            </div>
            <div className="login-hero__cell">
              <div className="login-hero__cell-stat login-hero__cell-stat--gold">±15%</div>
              <div className="login-hero__cell-label">Honest confidence shown</div>
            </div>
            <div className="login-hero__cell">
              <div className="login-hero__cell-stat login-hero__cell-stat--green">3</div>
              <div className="login-hero__cell-label">Questions max per meal</div>
            </div>
          </div>
        </div>

        <div className="login-form-side">
          <div className="login-form-container">
            <div className="login-form__header">
              <div className="login-form__brand">
                <span className="login-form__brand-mark" />
                <span className="login-form__brand-name">Healthric</span>
              </div>
            </div>

            <div className="login-success">
              <div className="login-success__icon">✉️</div>
              <h2 className="login-success__title">Check your email</h2>
              <p className="login-success__text">
                We've sent a confirmation link to
              </p>
              <p className="login-success__email">{email}</p>
              <p className="login-success__hint">
                Click the link in the email to activate your account,
                then come back and sign in.
              </p>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setSignupSuccess(false);
                  setMode("login");
                  setPassword("");
                  setError(null);
                }}
              >
                Back to sign in
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Normal login / signup form ─────────────────────────────
  return (
    <div className="login-page">
      {/* ── Hero Side ─────────────────────────────────────── */}
      <div className="login-hero">
        <div className="login-hero__eyebrow">AI-powered nutrition tracking for every cuisine</div>
        <h1 className="login-hero__title">
          Generic apps guess your food.<br />
          We <em>measure</em> it properly.
        </h1>
        <p className="login-hero__subtitle">
          A photo-based meal tracker that understands regional cuisines
          worldwide — portion-aware, culturally accurate.
        </p>

        <div className="login-hero__grid">
          <div className="login-hero__cell">
            <div className="login-hero__cell-label">For you</div>
            <div className="login-hero__cell-text">
              One dashboard, every client's daily log, flagged deviations.
            </div>
          </div>
          <div className="login-hero__cell">
            <div className="login-hero__cell-label">For clients</div>
            <div className="login-hero__cell-text">
              Snap a photo, answer two quick questions, done.
            </div>
          </div>
          <div className="login-hero__cell">
            <div className="login-hero__cell-stat login-hero__cell-stat--gold">±15%</div>
            <div className="login-hero__cell-label">Honest confidence shown</div>
          </div>
          <div className="login-hero__cell">
            <div className="login-hero__cell-stat login-hero__cell-stat--green">3</div>
            <div className="login-hero__cell-label">Questions max per meal</div>
          </div>
        </div>
      </div>

      {/* ── Form Side ─────────────────────────────────────── */}
      <div className="login-form-side">
        <div className="login-form-container">
          <div className="login-form__header">
            <div className="login-form__brand">
              <span className="login-form__brand-mark" />
              <span className="login-form__brand-name">Healthric</span>
            </div>
            <h2 className="login-form__title">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="login-form__subtitle">
              {mode === "login"
                ? "Sign in to continue tracking"
                : "Start tracking your clients' nutrition"}
            </p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-input-group">
              <label className="login-input-group__label" htmlFor="login-email">
                Email
              </label>
              <input
                className="login-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                id="login-email"
              />
            </div>

            <div className="login-input-group">
              <label className="login-input-group__label" htmlFor="login-password">
                Password
              </label>
              <input
                className="login-input"
                type="password"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                id="login-password"
              />
            </div>

            {mode === "signup" && (
              <div>
                <div className="login-input-group__label" style={{ marginBottom: 8 }}>
                  I am a
                </div>
                <div className="login-role-selector">
                  <label className="login-role-option">
                    <input
                      type="radio"
                      name="role"
                      checked={role === "client"}
                      onChange={() => setRole("client")}
                    />
                    <div className="login-role-card">
                      <span className="login-role-card__icon">🍽️</span>
                      <span className="login-role-card__title">Personal</span>
                      <span className="login-role-card__desc">Track my meals</span>
                    </div>
                  </label>
                  <label className="login-role-option">
                    <input
                      type="radio"
                      name="role"
                      checked={role === "professional"}
                      onChange={() => setRole("professional")}
                    />
                    <div className="login-role-card">
                      <span className="login-role-card__icon">👨‍⚕️</span>
                      <span className="login-role-card__title">Professional</span>
                      <span className="login-role-card__desc">Dietitian / Trainer</span>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {error && (
              <div className="login-error">
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" loading={submitting} fullWidth size="lg">
              {mode === "login" ? "Sign in" : "Create account"}
            </Button>

            {mode === "login" && (
              <div style={{ textAlign: "center", marginTop: 12 }}>
                <Link to="/reset-password" className="login-toggle__link" style={{ fontSize: "0.875rem" }}>
                  Forgot your password?
                </Link>
              </div>
            )}
          </form>

          <div className="login-toggle">
            <span className="login-toggle__text">
              {mode === "login" ? "No account? " : "Already registered? "}
            </span>
            <button
              className="login-toggle__link"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError(null);
              }}
            >
              {mode === "login" ? "Sign up" : "Sign in"}
            </button>
          </div>

          {(import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO === "true") && (
            <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px dashed rgba(255,255,255,0.12)", textAlign: "center" }}>
              <p style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--color-text-muted)", marginBottom: "0.75rem" }}>
                ⚡ Instant Explore / Test Mode
              </p>
              <button
                type="button"
                id="demo-login-btn"
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  background: "linear-gradient(135deg, rgba(76, 107, 79, 0.25) 0%, rgba(30, 41, 59, 0.7) 100%)",
                  border: "1px solid rgba(76, 107, 79, 0.4)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--color-primary-light, #85b089)",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  transition: "all 0.2s ease",
                }}
                onClick={() => {
                  loginAsDemo("client");
                  navigate("/app/scan");
                }}
              >
                <span>🚀</span> Explore Instant Demo (Meal Scanner)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

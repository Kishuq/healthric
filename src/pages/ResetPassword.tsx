import { useState, FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import Button from "../components/Button";
import "./Login.css";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/update-password`,
      });
      if (resetError) throw resetError;
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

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
      </div>

      {/* ── Form Side ─────────────────────────────────────── */}
      <div className="login-form-side">
        <div className="login-form-container">
          <div className="login-form__header">
            <div className="login-form__brand">
              <span className="login-form__brand-mark" />
              <span className="login-form__brand-name">Healthric</span>
            </div>

            {submitted ? (
              <>
                <div className="login-success">
                  <div className="login-success__icon">✉️</div>
                  <h2 className="login-success__title">Check your email</h2>
                  <p className="login-success__text">
                    We've sent a password reset link to
                  </p>
                  <p className="login-success__email">{email}</p>
                  <p className="login-success__hint">
                    Click the link in the email to set a new password. 
                    The link expires in 1 hour.
                  </p>
                  <Link to="/login">
                    <Button variant="secondary" fullWidth>
                      Back to sign in
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              <>
                <h2 className="login-form__title">Reset your password</h2>
                <p className="login-form__subtitle">
                  Enter your email and we'll send you a reset link
                </p>

                <form className="login-form" onSubmit={handleSubmit}>
                  <div className="login-input-group">
                    <label className="login-input-group__label" htmlFor="reset-email">
                      Email
                    </label>
                    <input
                      className="login-input"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      id="reset-email"
                    />
                  </div>

                  {error && (
                    <div className="login-error">
                      <span>{error}</span>
                    </div>
                  )}

                  <Button type="submit" loading={loading} fullWidth size="lg">
                    Send reset link
                  </Button>
                </form>

                <div className="login-toggle">
                  <span className="login-toggle__text">Remember your password? </span>
                  <Link to="/login" className="login-toggle__link">
                    Sign in
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

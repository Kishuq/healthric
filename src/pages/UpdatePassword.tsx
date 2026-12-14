import { useState, useEffect, FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import Button from "../components/Button";
import "./Login.css";

export default function UpdatePassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  // Supabase automatically picks up the recovery token from the URL hash
  // when using PKCE flow. We wait for the auth state change event.
  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setSessionReady(true);
      }
    });

    // Also check if we already have a session (e.g. page refreshed after token pickup)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setSessionReady(true);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) throw updateError;
      setSuccess(true);
      setTimeout(() => navigate("/app"), 2000);
    } catch (err: any) {
      setError(err?.message || "Failed to update password");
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

            {success ? (
              <div className="login-success">
                <div className="login-success__icon">✅</div>
                <h2 className="login-success__title">Password updated!</h2>
                <p className="login-success__text">
                  Redirecting you to the dashboard...
                </p>
              </div>
            ) : !sessionReady ? (
              <div className="login-success">
                <div className="login-success__icon">⏳</div>
                <h2 className="login-success__title">Verifying reset link...</h2>
                <p className="login-success__text">
                  If this takes too long, the link may have expired.
                  <br />
                  <Link to="/reset-password" style={{ color: "var(--gold)", marginTop: 8, display: "inline-block" }}>
                    Request a new reset link
                  </Link>
                </p>
              </div>
            ) : (
              <>
                <h2 className="login-form__title">Set new password</h2>
                <p className="login-form__subtitle">
                  Choose a strong password for your account
                </p>

                <form className="login-form" onSubmit={handleSubmit}>
                  <div className="login-input-group">
                    <label className="login-input-group__label" htmlFor="new-password">
                      New password
                    </label>
                    <input
                      className="login-input"
                      type="password"
                      placeholder="Min 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      id="new-password"
                    />
                  </div>

                  <div className="login-input-group">
                    <label className="login-input-group__label" htmlFor="confirm-password">
                      Confirm password
                    </label>
                    <input
                      className="login-input"
                      type="password"
                      placeholder="Repeat your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      id="confirm-password"
                    />
                  </div>

                  {error && (
                    <div className="login-error">
                      <span>{error}</span>
                    </div>
                  )}

                  <Button type="submit" loading={loading} fullWidth size="lg">
                    Update password
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

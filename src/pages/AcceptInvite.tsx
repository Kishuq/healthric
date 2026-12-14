import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import Button from "../components/Button";
import LoadingSpinner from "../components/LoadingSpinner";
import "./Login.css";

type InviteState = "loading" | "ready" | "accepting" | "success" | "error" | "login_required";

export default function AcceptInvite() {
  const { token } = useParams<{ token: string }>();
  const { session, profile } = useAuth();
  const navigate = useNavigate();

  const [state, setState] = useState<InviteState>("loading");
  const [professionalName, setProfessionalName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setState("error");
      setErrorMsg("Invalid invite link.");
      return;
    }

    // If not logged in, redirect to login with return URL
    if (!session) {
      setState("login_required");
      return;
    }

    // If logged in, validate the token
    validateToken();
  }, [token, session]);

  async function validateToken() {
    try {
      const { data, error } = await supabase
        .from("invite_tokens")
        .select("*, profiles!invite_tokens_professional_id_fkey(full_name, business_name)")
        .eq("token", token!)
        .single();

      if (error || !data) {
        setState("error");
        setErrorMsg("This invite link is invalid or doesn't exist.");
        return;
      }

      if (data.used_by) {
        setState("error");
        setErrorMsg("This invite link has already been used.");
        return;
      }

      if (new Date(data.expires_at) < new Date()) {
        setState("error");
        setErrorMsg("This invite link has expired. Ask your professional for a new one.");
        return;
      }

      // Check if user is a professional (only clients can accept)
      if (profile?.role === "professional") {
        setState("error");
        setErrorMsg("Professional accounts cannot accept client invites.");
        return;
      }

      // Check if already linked to this professional
      const { data: existing } = await supabase
        .from("client_professional_links")
        .select("id")
        .eq("client_id", session!.user.id)
        .eq("professional_id", data.professional_id)
        .eq("status", "active")
        .single();

      if (existing) {
        setState("error");
        setErrorMsg("You're already linked to this professional.");
        return;
      }

      const proProfile = (data as any).profiles;
      setProfessionalName(proProfile?.business_name || proProfile?.full_name || "Your professional");
      setState("ready");
    } catch (err) {
      setState("error");
      setErrorMsg("Something went wrong. Please try again.");
    }
  }

  async function acceptInvite() {
    if (!session || !token) return;
    setState("accepting");

    try {
      // Get the token to find professional_id
      const { data: tokenData, error: tokenError } = await supabase
        .from("invite_tokens")
        .select("professional_id")
        .eq("token", token)
        .single();

      if (tokenError || !tokenData) throw new Error("Invalid token");

      // Create the link
      const { error: linkError } = await supabase
        .from("client_professional_links")
        .insert({
          client_id: session.user.id,
          professional_id: tokenData.professional_id,
        });

      if (linkError) throw linkError;

      // Mark token as used
      await supabase
        .from("invite_tokens")
        .update({ used_by: session.user.id })
        .eq("token", token);

      setState("success");
    } catch (err) {
      setState("error");
      setErrorMsg(err instanceof Error ? err.message : "Failed to accept invite.");
    }
  }

  // ── Login required state ─────────────────────────────────
  if (state === "login_required") {
    return (
      <div className="login-page">
        <div className="login-hero">
          <div className="login-hero__eyebrow">AI-powered nutrition tracking for every cuisine</div>
          <h1 className="login-hero__title">
            You've been invited!
          </h1>
          <p className="login-hero__subtitle">
            A nutrition professional wants to help you track your meals.
            Sign in or create an account to accept the invite.
          </p>
        </div>

        <div className="login-form-side">
          <div className="login-form-container">
            <div className="login-form__header">
              <div className="login-form__brand">
                <span className="login-form__brand-mark" />
                <span className="login-form__brand-name">Healthric</span>
              </div>
              <h2 className="login-form__title">Sign in to continue</h2>
              <p className="login-form__subtitle">
                You need an account to accept this invite
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Link to={`/login?redirect=/invite/${token}`}>
                <Button fullWidth size="lg">
                  Sign in
                </Button>
              </Link>
              <Link to={`/login?redirect=/invite/${token}`}>
                <Button variant="secondary" fullWidth>
                  Create an account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Main states ──────────────────────────────────────────
  return (
    <div className="login-page">
      <div className="login-hero">
        <div className="login-hero__eyebrow">AI-powered nutrition tracking for every cuisine</div>
        <h1 className="login-hero__title">
          {state === "success" ? "You're connected!" : "Professional Invite"}
        </h1>
        <p className="login-hero__subtitle">
          {state === "success"
            ? `${professionalName} can now view your nutrition data to help guide your journey.`
            : "Accept this invite to link your account with a nutrition professional."}
        </p>
      </div>

      <div className="login-form-side">
        <div className="login-form-container">
          <div className="login-form__header">
            <div className="login-form__brand">
              <span className="login-form__brand-mark" />
              <span className="login-form__brand-name">Healthric</span>
            </div>
          </div>

          {state === "loading" && (
            <div className="login-success">
              <LoadingSpinner text="Validating invite..." />
            </div>
          )}

          {state === "ready" && (
            <div className="login-success">
              <div className="login-success__icon">👨‍⚕️</div>
              <h2 className="login-success__title">{professionalName}</h2>
              <p className="login-success__text">
                wants to monitor your nutrition journey. By accepting, they'll be
                able to view your meal logs and daily intake.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}>
                <Button onClick={acceptInvite} fullWidth size="lg">
                  ✅ Accept invite
                </Button>
                <Button variant="secondary" onClick={() => navigate("/app")} fullWidth>
                  Decline
                </Button>
              </div>
            </div>
          )}

          {state === "accepting" && (
            <div className="login-success">
              <LoadingSpinner text="Linking your account..." />
            </div>
          )}

          {state === "success" && (
            <div className="login-success">
              <div className="login-success__icon">🎉</div>
              <h2 className="login-success__title">Connected!</h2>
              <p className="login-success__text">
                You're now linked with {professionalName}. They can view your meal logs
                to help guide your nutrition.
              </p>
              <Button onClick={() => navigate("/app")} fullWidth style={{ marginTop: 16 }}>
                Go to Dashboard
              </Button>
            </div>
          )}

          {state === "error" && (
            <div className="login-success">
              <div className="login-success__icon">❌</div>
              <h2 className="login-success__title">Invalid Invite</h2>
              <p className="login-success__text">{errorMsg}</p>
              <Button variant="secondary" onClick={() => navigate("/app")} fullWidth style={{ marginTop: 16 }}>
                Go to Dashboard
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

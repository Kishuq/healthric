import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import Button from "../components/Button";
import "./InviteClients.css";

type InviteToken = {
  id: string;
  token: string;
  expires_at: string;
  used_by: string | null;
  created_at: string;
};

export default function InviteClients() {
  const { session, profile } = useAuth();
  const navigate = useNavigate();
  const [tokens, setTokens] = useState<InviteToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  // Redirect non-professionals
  useEffect(() => {
    if (profile && profile.role !== "professional") {
      navigate("/app", { replace: true });
    }
  }, [profile, navigate]);

  useEffect(() => {
    if (session) loadTokens();
  }, [session]);

  async function loadTokens() {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("invite_tokens")
        .select("*")
        .eq("professional_id", session!.user.id)
        .order("created_at", { ascending: false });

      setTokens(data ?? []);
    } catch (err) {
      console.error("Failed to load tokens:", err);
    } finally {
      setLoading(false);
    }
  }

  async function generateToken() {
    if (!session) return;
    setGenerating(true);
    try {
      const { data, error } = await supabase
        .from("invite_tokens")
        .insert({ professional_id: session.user.id })
        .select()
        .single();

      if (error) throw error;
      setTokens((prev) => [data, ...prev]);
    } catch (err) {
      console.error("Failed to generate token:", err);
    } finally {
      setGenerating(false);
    }
  }

  function getInviteUrl(token: string) {
    return `${window.location.origin}/invite/${token}`;
  }

  async function copyToClipboard(token: string) {
    try {
      await navigator.clipboard.writeText(getInviteUrl(token));
      setCopied(token);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // Fallback for older browsers
      const input = document.createElement("input");
      input.value = getInviteUrl(token);
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(token);
      setTimeout(() => setCopied(null), 2000);
    }
  }

  function getTokenStatus(t: InviteToken): "used" | "expired" | "active" {
    if (t.used_by) return "used";
    if (new Date(t.expires_at) < new Date()) return "expired";
    return "active";
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function timeUntilExpiry(iso: string) {
    const diff = new Date(iso).getTime() - Date.now();
    if (diff <= 0) return "Expired";
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days > 0) return `${days}d ${hours}h left`;
    return `${hours}h left`;
  }

  return (
    <div className="invite">
      <div className="invite__header">
        <div>
          <h1 className="invite__title">Invite Clients</h1>
          <p className="invite__subtitle">
            Share an invite link with your clients to start monitoring their nutrition
          </p>
        </div>
        <Button onClick={generateToken} loading={generating}>
          ✉️ Generate invite link
        </Button>
      </div>

      {/* ── Token list ───────────────────────────────────────── */}
      {loading ? (
        <div className="invite__loading">
          <p>Loading invites...</p>
        </div>
      ) : tokens.length === 0 ? (
        <div className="invite__empty">
          <div className="invite__empty-icon">👥</div>
          <h3 className="invite__empty-title">No invites yet</h3>
          <p className="invite__empty-text">
            Generate an invite link and share it with your clients.
            When they click the link and sign in, they'll be linked to your account.
          </p>
          <Button onClick={generateToken} loading={generating}>
            Generate your first invite
          </Button>
        </div>
      ) : (
        <div className="invite__list">
          {tokens.map((t) => {
            const status = getTokenStatus(t);
            return (
              <div key={t.id} className={`invite__token-card invite__token-card--${status}`}>
                <div className="invite__token-info">
                  <div className="invite__token-top">
                    <span className="invite__token-code">
                      {t.token.slice(0, 8)}…{t.token.slice(-4)}
                    </span>
                    <span className={`invite__token-status invite__token-status--${status}`}>
                      {status === "active" ? "🟢 Active" : status === "used" ? "✅ Used" : "⏰ Expired"}
                    </span>
                  </div>
                  <div className="invite__token-meta">
                    <span>Created {formatDate(t.created_at)}</span>
                    {status === "active" && <span>• {timeUntilExpiry(t.expires_at)}</span>}
                  </div>
                </div>
                {status === "active" && (
                  <button
                    className={`invite__copy-btn ${copied === t.token ? "invite__copy-btn--copied" : ""}`}
                    onClick={() => copyToClipboard(t.token)}
                  >
                    {copied === t.token ? "✓ Copied!" : "📋 Copy link"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

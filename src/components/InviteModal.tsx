import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  getUserReferralCode,
  applyReferralCode,
  getScanAllowance,
  REFERRAL_BONUS_INVITER,
  REFERRAL_BONUS_FRIEND,
} from "../lib/referralEngine";
import Button from "./Button";
import "./InviteModal.css";

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardUpdated?: () => void;
}

export default function InviteModal({ isOpen, onClose, onRewardUpdated }: InviteModalProps) {
  const { session } = useAuth();
  const userId = session?.user?.id || "guest";

  const [refCode, setRefCode] = useState<string>("");
  const [bonusBalance, setBonusBalance] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [inputCode, setInputCode] = useState<string>("");
  const [applying, setApplying] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (isOpen && session?.user?.id) {
      loadData();
    }
  }, [isOpen, session]);

  async function loadData() {
    try {
      const [code, allowance] = await Promise.all([
        getUserReferralCode(userId),
        getScanAllowance(userId),
      ]);
      setRefCode(code);
      setBonusBalance(allowance.bonusScans);
    } catch (err) {
      console.error("Error loading invite modal data:", err);
    }
  }

  if (!isOpen) return null;

  const inviteUrl = `${window.location.origin}/login?ref=${refCode}`;
  const shareText = `🔥 Track your food & calories with crazy accuracy on Healthric! Use my invite link to get 5 free AI camera scans: ${inviteUrl}`;

  function handleCopy() {
    try {
      navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFeedback({ text: `Copy code: ${refCode}`, isError: false });
    }
  }

  function handleWhatsAppShare() {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank");
  }

  async function handleApplyCode(e: React.FormEvent) {
    e.preventDefault();
    if (!inputCode.trim()) return;

    setApplying(true);
    setFeedback(null);

    const res = await applyReferralCode(userId, inputCode);
    setApplying(false);

    setFeedback({ text: res.message, isError: !res.success });
    if (res.success) {
      setInputCode("");
      await loadData();
      onRewardUpdated?.();
    }
  }

  return (
    <div className="invite-modal-backdrop" onClick={onClose}>
      <div className="invite-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="invite-modal-drag-handle" />
        <button className="invite-modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <div className="invite-modal-header">
          <div className="invite-modal-badge">🎁 Referral Rewards</div>
          <h2>Invite Friends & Earn Free Scans</h2>
          <p className="invite-subtitle">
            Give a friend <strong>5 free scans</strong>, and receive{" "}
            <strong>+{REFERRAL_BONUS_INVITER} bonus scans</strong> as soon as they sign up!
          </p>
        </div>

        <div className="invite-stats-strip">
          <div className="invite-stat-item">
            <span className="stat-num">+{REFERRAL_BONUS_INVITER}</span>
            <span className="stat-label">Scans Per Invite</span>
          </div>
          <div className="invite-stat-divider" />
          <div className="invite-stat-item">
            <span className="stat-num">{bonusBalance}</span>
            <span className="stat-label">Your Bonus Bank</span>
          </div>
        </div>

        <div className="invite-code-section">
          <label className="invite-section-label">Your Exclusive Invite Code</label>
          <div className="invite-code-box">
            <span className="invite-code-text">{refCode || "HLTH-GUEST"}</span>
            <button className="btn-copy-code" onClick={handleCopy}>
              {copied ? "✓ Copied!" : "Copy Link"}
            </button>
          </div>
        </div>

        <div className="invite-action-buttons">
          <Button variant="primary" onClick={handleWhatsAppShare} className="btn-whatsapp">
            <span>💬 Share via WhatsApp</span>
          </Button>
          <Button variant="secondary" onClick={handleCopy}>
            <span>📋 {copied ? "Link Copied!" : "Copy Invite Link"}</span>
          </Button>
        </div>

        <div className="invite-redeem-section">
          <label className="invite-section-label">Have a friend's invite code?</label>
          <form className="invite-redeem-form" onSubmit={handleApplyCode}>
            <input
              type="text"
              placeholder="e.g. HLTH-8K4M"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              className="invite-redeem-input"
            />
            <Button variant="secondary" type="submit" disabled={applying || !inputCode.trim()}>
              {applying ? "Applying..." : "Redeem"}
            </Button>
          </form>

          {feedback && (
            <div className={`invite-feedback-pill ${feedback.isError ? "error" : "success"}`}>
              {feedback.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

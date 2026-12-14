import { Link } from "react-router-dom";

export type LegalDocType = "privacy" | "terms";

const LEGAL_CONTENT: Record<
  LegalDocType,
  { title: string; updated: string; sections: { heading: string; body: string }[] }
> = {
  privacy: {
    title: "Privacy Policy",
    updated: "December 2026",
    sections: [
      {
        heading: "1. Information We Collect",
        body: "We collect your account email, optional profile name, nutrition goals, water intake, and meal logs you choose to save. Meal photos submitted for AI analysis are processed to estimate food items and macronutrients.",
      },
      {
        heading: "2. How We Use Your Data & Aggregated Insights",
        body: "Your data is used to provide nutrition tracking, daily calorie/macro analytics, and optional client-professional sharing. We never sell your personal identity, email, or meal photos. Only if you explicitly opt in, de-identified nutrition metrics may be combined with at least 50+ other users into aggregated trend reports.",
      },
      {
        heading: "3. Cookies & Local Storage",
        body: "We use essential cookies and browser storage to keep you signed in and remember your preferences. Optional analytics/insights consent can be managed at any time in Settings or via the cookie banner.",
      },
      {
        heading: "4. Third-Party Services",
        body: "Authentication and database storage are powered by Supabase, and AI meal analysis is processed via Anthropic's API.",
      },
      {
        heading: "5. Opt-Out, Data Deletion & Contact",
        body: "You can withdraw analytics consent anytime in Settings, or request deletion of your account and meal logs by contacting hello@healthric.app.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    updated: "December 2026",
    sections: [
      {
        heading: "1. Informational Use Only",
        body: "Healthric provides AI-assisted calorie and macronutrient estimates for general wellness and informational purposes. It is not medical advice, diagnosis, or treatment.",
      },
      {
        heading: "2. Accounts & Fair Use",
        body: "Free accounts include 5 AI meal scans per day, plus optional bonus scans from rewarded ads and referrals. Automated scraping or abuse of scan endpoints is prohibited.",
      },
      {
        heading: "3. Free & Ad-Supported Access",
        body: "Healthric is free to use and supported by advertisements. No paid subscriptions are required.",
      },
      {
        heading: "4. Contact",
        body: "Questions about these terms can be sent to hello@healthric.app.",
      },
    ],
  },
};

export default function LegalPage({ type }: { type: LegalDocType }) {
  const doc = LEGAL_CONTENT[type];

  return (
    <div style={{ minHeight: "100vh", background: "#0E1117", color: "#F2EFE9", padding: "48px 20px" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
          <Link to="/" style={{ color: "#E5A93C", textDecoration: "none", fontWeight: 600 }}>
            ← Back to Healthric
          </Link>
          <span style={{ fontSize: "0.85rem", color: "#9CA3AF" }}>Updated {doc.updated}</span>
        </div>

        <h1 style={{ fontSize: "2rem", marginBottom: 24 }}>{doc.title}</h1>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {doc.sections.map((section) => (
            <section
              key={section.heading}
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 12,
                padding: "18px 20px",
              }}
            >
              <h2 style={{ fontSize: "1.05rem", marginBottom: 8, color: "#E5A93C" }}>{section.heading}</h2>
              <p style={{ margin: 0, lineHeight: 1.65, color: "#D1D5DB", fontSize: "0.95rem" }}>{section.body}</p>
            </section>
          ))}
        </div>

        <div style={{ marginTop: 32, display: "flex", gap: 16, fontSize: "0.9rem" }}>
          <Link to="/privacy" style={{ color: "#9CA3AF" }}>Privacy Policy</Link>
          <Link to="/terms" style={{ color: "#9CA3AF" }}>Terms of Service</Link>
        </div>
      </div>
    </div>
  );
}

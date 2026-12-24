import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import "./Sidebar.css";

const NAV_ITEMS = [
  { to: "/app", icon: "📊", label: "Dashboard", end: true },
  { to: "/app/scan", icon: "📷", label: "Scan Meal", end: false },
  { to: "/app/solver", icon: "🎯", label: "Meal Solver", end: false },
  { to: "/app/planner", icon: "🗓️", label: "Meal Planner", end: false },
  { to: "/app/assistant", icon: "🤖", label: "AI Coach", end: false },
  { to: "/app/fridge", icon: "🧊", label: "Fridge Plan", end: false },
  { to: "/app/menu-scan", icon: "📜", label: "Menu Scan", end: false },
  { to: "/app/compare", icon: "⚖️", label: "Compare", end: false },
  { to: "/app/battles", icon: "⚔️", label: "Battles", end: false },
  { to: "/app/quiz", icon: "🧠", label: "Food Quiz", end: false },
  { to: "/app/recipes", icon: "🍲", label: "Recipes", end: false },
  { to: "/app/history", icon: "📅", label: "History", end: false },
  { to: "/app/goals", icon: "🏆", label: "Goals", end: false },
  { to: "/app/settings", icon: "⚙️", label: "Settings", end: false },
];

const PRO_NAV_ITEMS = [
  { to: "/app/invite", icon: "👥", label: "Invite Clients", end: false },
];

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);

  const initials = profile?.full_name
    ? profile.full_name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  // Build nav items based on role
  const allNavItems = profile?.role === "professional"
    ? [...NAV_ITEMS.slice(0, 10), ...PRO_NAV_ITEMS, ...NAV_ITEMS.slice(10)]
    : NAV_ITEMS;

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={`sidebar ${collapsed ? "sidebar--collapsed" : ""}`}>
        <div className="sidebar__top">
          <div className="sidebar__brand">
            <span className="sidebar__brand-mark">⊕</span>
            {!collapsed && <span className="sidebar__brand-name">Healthric</span>}
          </div>
          <button
            className="sidebar__toggle"
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? "→" : "←"}
          </button>
        </div>

        <nav className="sidebar__nav">
          {allNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `sidebar__link ${isActive ? "sidebar__link--active" : ""}`
              }
            >
              <span className="sidebar__link-icon">{item.icon}</span>
              {!collapsed && <span className="sidebar__link-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__bottom">
          <div className="sidebar__user">
            <div className="sidebar__avatar">{initials}</div>
            {!collapsed && (
              <div className="sidebar__user-info">
                <span className="sidebar__user-name">
                  {profile?.full_name || "User"}
                </span>
                <span className="sidebar__user-role">
                  {profile?.role === "professional" ? "Professional" : "Personal"}
                </span>
              </div>
            )}
          </div>
          <button
            className="sidebar__sign-out"
            onClick={toggleTheme}
            title="Toggle theme"
            style={{ marginBottom: 6 }}
          >
            {collapsed ? (theme === "dark" ? "☀️" : "🌙") : theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode"}
          </button>
          <button
            className="sidebar__sign-out"
            onClick={signOut}
            title="Sign out"
          >
            {collapsed ? "🚪" : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Mobile bottom tabs */}
      <nav className="bottom-tabs">
        {NAV_ITEMS.slice(0, 4).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `bottom-tab ${isActive ? "bottom-tab--active" : ""}`
            }
          >
            <span className="bottom-tab__icon">{item.icon}</span>
            <span className="bottom-tab__label">{item.label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={`bottom-tab bottom-tab--btn ${moreOpen ? "bottom-tab--active" : ""}`}
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          aria-label="More navigation options"
        >
          <span className="bottom-tab__icon">☰</span>
          <span className="bottom-tab__label">More</span>
        </button>
      </nav>

      {/* Mobile "More" slide-up sheet */}
      {moreOpen && (
        <div className="mobile-more-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="mobile-more-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-more-sheet__header">
              <span>All Features</span>
              <button
                type="button"
                className="mobile-more-sheet__close"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>
            <div className="mobile-more-sheet__grid">
              {allNavItems.slice(4).map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    `mobile-more-item ${isActive ? "mobile-more-item--active" : ""}`
                  }
                >
                  <span className="mobile-more-item__icon">{item.icon}</span>
                  <span className="mobile-more-item__label">{item.label}</span>
                </NavLink>
              ))}
            </div>
            <button
              type="button"
              className="mobile-more-sheet__signout"
              style={{ background: "var(--surface-2)", color: "var(--ink)" }}
              onClick={toggleTheme}
            >
              {theme === "dark" ? "☀️ Switch to Light Mode" : "🌙 Switch to Dark Mode"}
            </button>
            <button
              type="button"
              className="mobile-more-sheet__signout"
              onClick={() => {
                setMoreOpen(false);
                signOut();
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </>
  );
}

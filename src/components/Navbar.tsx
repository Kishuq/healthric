import { useAuth } from "../contexts/AuthContext";
import "./Navbar.css";

export default function Navbar() {
  const { profile, signOut } = useAuth();

  return (
    <nav className="navbar">
      <div className="navbar__brand">
        <span className="navbar__brand-mark" />
        <span className="navbar__title">Healthric</span>
      </div>

      <div className="navbar__right">
        {profile?.full_name && (
          <span className="navbar__greeting">
            <strong>{profile.full_name}</strong>
          </span>
        )}
        <button className="navbar__signout" onClick={signOut}>
          Sign out
        </button>
      </div>
    </nav>
  );
}

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabaseClient";

type Profile = {
  id: string;
  role: "client" | "professional";
  full_name: string | null;
  business_name: string | null;
};

type Subscription = {
  plan: "free" | "ad_free";
  status: "active" | "cancelled" | "expired";
};

type AuthContextValue = {
  session: Session | null;
  profile: Profile | null;
  subscription: Subscription | null;
  loading: boolean;
  signOut: () => Promise<void>;
  loginAsDemo: (role?: "client" | "professional") => void;
  refreshSubscription: () => Promise<void>;
};

const DEFAULT_SUBSCRIPTION: Subscription = { plan: "free", status: "active" };

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  function loginAsDemo(role: "client" | "professional" = "client") {
    const demoSession = {
      access_token: "demo-mock-access-token",
      token_type: "bearer",
      expires_in: 86400,
      refresh_token: "demo-mock-refresh-token",
      user: {
        id: role === "professional" ? "demo-pro-id" : "demo-client-id",
        email: role === "professional" ? "pro@demo.healthric.app" : "alex@demo.healthric.app",
        user_metadata: { role },
        app_metadata: {},
        aud: "authenticated",
        created_at: new Date().toISOString(),
      },
    } as unknown as Session;

    const demoProfile: Profile = {
      id: demoSession.user.id,
      role,
      full_name: role === "professional" ? "Dr. Priya Sharma" : "Alex Rivera",
      business_name: role === "professional" ? "Sharma Nutrition Clinic" : null,
    };

    const demoSub: Subscription = {
      plan: "free",
      status: "active",
    };

    localStorage.setItem(
      "healthric_demo_session",
      JSON.stringify({ session: demoSession, profile: demoProfile, subscription: demoSub })
    );
    setSession(demoSession);
    setProfile(demoProfile);
    setSubscription(demoSub);
    setLoading(false);
  }

  useEffect(() => {
    // Check if demo session is stored
    const storedDemo = localStorage.getItem("healthric_demo_session");
    if (storedDemo) {
      try {
        const parsed = JSON.parse(storedDemo);
        setSession(parsed.session);
        setProfile(parsed.profile);
        setSubscription(parsed.subscription);
        setLoading(false);
        return;
      } catch {
        localStorage.removeItem("healthric_demo_session");
      }
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserData(session.user.id);
      else setLoading(false);
    });

    // Listen for auth changes (login, logout, token refresh)
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchUserData(session.user.id);
      else {
        setProfile(null);
        setSubscription(null);
        setLoading(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function fetchUserData(userId: string) {
    // Fetch profile and subscription in parallel
    const [profileResult, subResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, role, full_name, business_name")
        .eq("id", userId)
        .single(),
      supabase
        .from("subscriptions")
        .select("plan, status")
        .eq("user_id", userId)
        .single(),
    ]);

    if (profileResult.error) {
      console.error("Failed to fetch profile:", profileResult.error.message);
    } else {
      setProfile(profileResult.data);
    }

    if (subResult.data && !subResult.error) {
      setSubscription(subResult.data as Subscription);
    } else {
      // Fallback to free if no subscription row exists yet
      setSubscription(DEFAULT_SUBSCRIPTION);
    }

    setLoading(false);
  }

  async function refreshSubscription() {
    if (!session) return;
    const { data } = await supabase
      .from("subscriptions")
      .select("plan, status")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (data) {
      setSubscription(data as Subscription);
    }
  }

  async function signOut() {
    localStorage.removeItem("healthric_demo_session");
    setSession(null);
    setProfile(null);
    setSubscription(null);
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        subscription,
        loading,
        signOut,
        loginAsDemo,
        refreshSubscription,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

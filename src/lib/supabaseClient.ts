import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "⚠️ Missing Supabase env vars. Copy .env.example to .env and fill in your project's URL and anon key. The app will show the Login UI but auth won't work."
  );
}

// This client only ever holds the PUBLIC anon key. All real access
// control happens via the RLS policies in schema_and_rls.sql — this
// key alone grants nothing without a valid user session.
export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-key"
);

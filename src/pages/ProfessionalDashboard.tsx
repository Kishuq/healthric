import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import LoadingSpinner from "../components/LoadingSpinner";
import Button from "../components/Button";
import "./ProfessionalDashboard.css";

type ClientSummary = {
  client_id: string;
  full_name: string | null;
  today_calories: number | null;
  today_protein: number | null;
};

export default function ProfessionalDashboard() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadClients();
  }, []);

  async function loadClients() {
    setLoading(true);
    setError(null);
    try {
      // RLS policy "professional reads own client links" ensures this
      // only returns links where the caller IS the professional_id
      const { data: links, error: linksError } = await supabase
        .from("client_professional_links")
        .select("client_id, profiles!client_professional_links_client_id_fkey(full_name)")
        .eq("status", "active");

      if (linksError) throw linksError;

      const summaries: ClientSummary[] = [];
      for (const link of links ?? []) {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const { data: logs } = await supabase
          .from("meal_logs")
          .select("calories, protein_g")
          .eq("client_id", link.client_id)
          .gte("logged_at", startOfDay.toISOString());

        const totals = (logs ?? []).reduce(
          (acc, l) => ({
            calories: acc.calories + (l.calories ?? 0),
            protein: acc.protein + (l.protein_g ?? 0),
          }),
          { calories: 0, protein: 0 }
        );

        summaries.push({
          client_id: link.client_id,
          full_name: (link as any).profiles?.full_name ?? "Unnamed client",
          today_calories: totals.calories,
          today_protein: totals.protein,
        });
      }

      setClients(summaries);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clients");
    } finally {
      setLoading(false);
    }
  }

  function getInitials(name: string | null): string {
    if (!name) return "?";
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }

  const totalClients = clients.length;
  const avgCalories =
    totalClients > 0
      ? Math.round(clients.reduce((sum, c) => sum + (c.today_calories ?? 0), 0) / totalClients)
      : 0;
  const avgProtein =
    totalClients > 0
      ? Math.round(clients.reduce((sum, c) => sum + (c.today_protein ?? 0), 0) / totalClients)
      : 0;

  if (loading) {
    return (
      <div className="dashboard__loading">
        <LoadingSpinner size="lg" text="Loading clients..." />
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard__header">
        <div>
          <h1 className="dashboard__title">Your clients</h1>
          <p className="dashboard__subtitle">
            Today's nutrition data for every linked client
          </p>
        </div>
        <Button onClick={() => navigate("/app/invite")}>
          ✉️ Invite clients
        </Button>
      </div>

      {error && (
        <div className="scan-error" style={{ marginBottom: 24 }}>
          <span>{error}</span>
        </div>
      )}

      {clients.length === 0 ? (
        <div className="dashboard__empty">
          <div className="dashboard__empty-icon">👥</div>
          <h3 className="dashboard__empty-title">No clients yet</h3>
          <p className="dashboard__empty-text">
            Share your invite link with clients to start monitoring their
            nutrition journey.
          </p>
          <Button onClick={() => navigate("/app/invite")}>
            ✉️ Generate invite link
          </Button>
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="dashboard__stats">
            <div className="dashboard__stat-card">
              <p className="dashboard__stat-label">Active clients</p>
              <p className="dashboard__stat-value">{totalClients}</p>
            </div>
            <div className="dashboard__stat-card">
              <p className="dashboard__stat-label">Avg daily calories</p>
              <p className="dashboard__stat-value dashboard__stat-value--gold">
                {avgCalories}
                <span className="dashboard__stat-unit"> kcal</span>
              </p>
            </div>
            <div className="dashboard__stat-card">
              <p className="dashboard__stat-label">Avg daily protein</p>
              <p className="dashboard__stat-value">
                {avgProtein}
                <span className="dashboard__stat-unit"> g</span>
              </p>
            </div>
          </div>

          {/* Client List */}
          <div className="dashboard__clients-header">
            <h2 className="dashboard__clients-title">Client overview</h2>
            <span className="dashboard__clients-count">
              {totalClients} client{totalClients !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="dashboard__clients-grid">
            {clients.map((c) => (
              <div key={c.client_id} className="client-card">
                <div className="client-card__avatar">
                  {getInitials(c.full_name)}
                </div>
                <div className="client-card__info">
                  <p className="client-card__name">{c.full_name}</p>
                  <p className="client-card__label">Today's intake</p>
                </div>
                <div className="client-card__metrics">
                  <div className="client-card__metric">
                    <p className="client-card__metric-value client-card__metric-value--cal">
                      {c.today_calories ?? 0}
                    </p>
                    <p className="client-card__metric-label">kcal</p>
                  </div>
                  <div className="client-card__metric">
                    <p className="client-card__metric-value client-card__metric-value--protein">
                      {c.today_protein ?? 0}
                    </p>
                    <p className="client-card__metric-label">protein g</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

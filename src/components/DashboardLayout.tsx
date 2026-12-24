import { useState, Suspense } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import LoadingSpinner from "./LoadingSpinner";
import { AdProvider } from "../contexts/AdContext";
import AdBanner from "./AdBanner";
import AdInterstitial from "./AdInterstitial";
import OnboardingModal from "./OnboardingModal";
import "./DashboardLayout.css";

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <AdProvider>
      <div
        className={`dashboard-layout ${
          sidebarCollapsed ? "dashboard-layout--collapsed" : ""
        }`}
      >
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((c) => !c)}
        />
        <main className="dashboard-main">
          <AdBanner slotId="global-top" position="top" size="standard" />
          <Suspense fallback={<LoadingSpinner fullPage text="Loading..." />}>
            <Outlet />
          </Suspense>
          <AdBanner slotId="global-bottom" position="bottom" size="small" />
        </main>

        {/* Interstitial overlay — triggered from any page via useAds() */}
        <AdInterstitial />
        <OnboardingModal />
      </div>
    </AdProvider>
  );
}

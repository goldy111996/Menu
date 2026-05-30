import React, { useState } from "react";
import Header from "@/components/Header";
import MetricCards from "@/components/MetricCards";
import MenuMatrix from "@/components/MenuMatrix";
import ActionTriggers from "@/components/ActionTriggers";
import ItemDetailPanel from "@/components/ItemDetailPanel";
import FulfillmentHub from "@/components/procurement/FulfillmentHub";
import { DASHBOARD, PROCUREMENT } from "@/constants/testIds";
import { BarChart3, Truck } from "lucide-react";

function ViewTabs({ view, setView }) {
  const tabs = [
    { id: "matrix", label: "Menu Matrix", icon: BarChart3, testId: PROCUREMENT.tabMatrix },
    { id: "hub", label: "Fulfillment Hub", icon: Truck, testId: PROCUREMENT.tabHub },
  ];
  return (
    <div className="inline-flex items-center gap-1 bg-white border border-stone-200 rounded-xl p-1 shadow-sm">
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = view === t.id;
        return (
          <button
            key={t.id}
            data-testid={t.testId}
            onClick={() => setView(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              active
                ? "bg-stone-900 text-white shadow"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Icon className="w-4 h-4" />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export default function DashboardPage({
  dashboardData,
  aiTriggers,
  loadingTriggers,
  onRefreshTriggers,
  onBack,
  apiBase,
}) {
  const [selectedItem, setSelectedItem] = useState(null);
  const [view, setView] = useState("matrix");

  if (!dashboardData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F9F8]">
        <p className="text-stone-500">
          No data loaded.{" "}
          <button onClick={onBack} className="text-orange-600 underline">
            Go back
          </button>
        </p>
      </div>
    );
  }

  const { items, metrics, thresholds } = dashboardData;

  return (
    <div data-testid={DASHBOARD.page} className="min-h-screen bg-[#F9F9F8]">
      <Header onBack={onBack} onRefresh={onRefreshTriggers} loadingTriggers={loadingTriggers} />

      <main className="max-w-screen-2xl mx-auto px-4 md:px-6 lg:px-8 pb-12 pt-4">
        {/* Metric cards always visible */}
        <MetricCards metrics={metrics} />

        {/* View switcher */}
        <div className="mt-6 mb-5">
          <ViewTabs view={view} setView={setView} />
        </div>

        {/* Matrix view */}
        {view === "matrix" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
            <div className="lg:col-span-8">
              <MenuMatrix items={items} thresholds={thresholds} onItemClick={setSelectedItem} />
            </div>
            <div className="lg:col-span-4">
              <ActionTriggers triggers={aiTriggers} loading={loadingTriggers} apiBase={apiBase} />
            </div>
          </div>
        )}

        {/* Fulfillment Hub view */}
        {view === "hub" && <FulfillmentHub items={items} apiBase={apiBase} />}
      </main>

      {/* Item Detail Side Panel */}
      <ItemDetailPanel item={selectedItem} onClose={() => setSelectedItem(null)} thresholds={thresholds} />
    </div>
  );
}

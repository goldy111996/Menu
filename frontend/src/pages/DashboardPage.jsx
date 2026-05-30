import React, { useState } from "react";
import Header from "@/components/Header";
import MetricCards from "@/components/MetricCards";
import MenuMatrix from "@/components/MenuMatrix";
import ActionTriggers from "@/components/ActionTriggers";
import ItemDetailPanel from "@/components/ItemDetailPanel";
import { DASHBOARD } from "@/constants/testIds";

export default function DashboardPage({
  dashboardData,
  aiTriggers,
  loadingTriggers,
  onRefreshTriggers,
  onBack,
  apiBase,
}) {
  const [selectedItem, setSelectedItem] = useState(null);

  if (!dashboardData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F9F8]">
        <p className="text-stone-500">No data loaded. <button onClick={onBack} className="text-orange-600 underline">Go back</button></p>
      </div>
    );
  }

  const { items, metrics, thresholds } = dashboardData;

  return (
    <div data-testid={DASHBOARD.page} className="min-h-screen bg-[#F9F9F8]">
      <Header onBack={onBack} onRefresh={onRefreshTriggers} loadingTriggers={loadingTriggers} />

      <main className="max-w-screen-2xl mx-auto px-4 md:px-6 lg:px-8 pb-12 pt-4">
        {/* Metric cards */}
        <MetricCards metrics={metrics} />

        {/* Matrix + Triggers */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Menu Matrix — 8 cols */}
          <div className="lg:col-span-8">
            <MenuMatrix
              items={items}
              thresholds={thresholds}
              onItemClick={setSelectedItem}
            />
          </div>

          {/* Action Triggers — 4 cols */}
          <div className="lg:col-span-4">
            <ActionTriggers
              triggers={aiTriggers}
              loading={loadingTriggers}
              apiBase={apiBase}
            />
          </div>
        </div>
      </main>

      {/* Item Detail Side Panel */}
      <ItemDetailPanel
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        thresholds={thresholds}
      />
    </div>
  );
}

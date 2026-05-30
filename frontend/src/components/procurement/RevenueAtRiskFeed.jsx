import React, { useState } from "react";
import { ChevronDown, ChevronRight, AlertTriangle, TrendingDown, IndianRupee } from "lucide-react";
import { PROCUREMENT } from "@/constants/testIds";
import VendorComparisonGrid from "./VendorComparisonGrid";

const STATUS = {
  critical: {
    label: "CRITICAL REVENUE RISK",
    badge: "bg-red-600 text-white",
    border: "border-red-300",
    bg: "bg-red-50/70",
    barFill: "bg-red-500",
    pulse: "pulse-critical",
    icon: AlertTriangle,
    iconClass: "text-red-600",
  },
  warning: {
    label: "Reorder Recommended",
    badge: "bg-amber-500 text-white",
    border: "border-amber-200",
    bg: "bg-amber-50/60",
    barFill: "bg-amber-500",
    pulse: "",
    icon: TrendingDown,
    iconClass: "text-amber-600",
  },
};

function ProgressBar({ value, max, fill }) {
  const pct = Math.max(2, Math.min(100, (value / Math.max(max, 0.0001)) * 100));
  return (
    <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
      <div className={`h-full ${fill} transition-all duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function RiskRow({ entry, idx }) {
  const [open, setOpen] = useState(idx === 0 && entry.status === "critical");
  const cfg = STATUS[entry.status];
  const ChevronIcon = open ? ChevronDown : ChevronRight;

  const stars = entry.dependent_items.filter((d) => d.quadrant === "star").slice(0, 2);
  const plowhorses = entry.dependent_items.filter((d) => d.quadrant === "plowhorse").slice(0, 2);
  const impactList = [...stars, ...plowhorses].slice(0, 3);

  return (
    <div
      data-testid={`${PROCUREMENT.riskRow}-${entry.ingredient.replace(/\s+/g, "-").toLowerCase()}`}
      className={`rounded-xl border ${cfg.border} ${cfg.bg} overflow-hidden ${entry.status === "critical" ? cfg.pulse : ""} animate-fade-up`}
      style={{ animationDelay: `${idx * 60}ms` }}
    >
      <button
        onClick={() => setOpen(!open)}
        data-testid={`${PROCUREMENT.expandVendorBtn}-${entry.ingredient.replace(/\s+/g, "-").toLowerCase()}`}
        className="w-full text-left px-4 py-3.5 flex items-start gap-3 hover:bg-white/40 transition-colors"
      >
        <div className={`mt-0.5 ${cfg.iconClass}`}>
          <cfg.icon className="w-5 h-5" strokeWidth={2} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`text-[10px] font-bold tracking-wider rounded-full px-2 py-0.5 ${cfg.badge}`}>
              {cfg.label}
            </span>
            <h3 className="text-base font-semibold text-stone-900 truncate" style={{ fontFamily: "'Outfit', sans-serif" }}>
              {entry.ingredient}
            </h3>
          </div>

          {/* Stock-out runway */}
          <div className="mb-2">
            <div className="flex items-center justify-between text-xs text-stone-600 mb-1">
              <span>
                Estimated Time to Stock-Out:{" "}
                <span className="font-bold text-stone-900">{entry.hours_to_stockout.toFixed(1)} Hours</span>
              </span>
              <span className="text-stone-400">
                {entry.current_stock.toFixed(2)} {entry.stock_unit} left
              </span>
            </div>
            <ProgressBar value={entry.hours_to_stockout} max={48} fill={cfg.barFill} />
          </div>

          {/* Impacted items + financial toll */}
          <p className="text-xs text-stone-600 leading-relaxed">
            <span className="font-semibold text-stone-700">Impacted Items:</span>{" "}
            {impactList.map((d, i) => (
              <span key={d.name}>
                <span className="font-semibold text-stone-900">{d.name}</span>
                <span className={`ml-1 text-[10px] uppercase tracking-wide ${d.quadrant === "star" ? "text-emerald-600" : "text-orange-600"}`}>
                  ({d.quadrant})
                </span>
                {i < impactList.length - 1 ? ", " : ""}
              </span>
            ))}
          </p>

          <p className="mt-1.5 text-xs">
            <span className="font-semibold text-red-700">Projected Revenue Loss:</span>{" "}
            <span className="font-bold text-stone-900 inline-flex items-center">
              <IndianRupee className="w-3 h-3" />
              {Math.round(entry.projected_revenue_loss_per_day).toLocaleString("en-IN")}
            </span>{" "}
            /day if unfulfilled by tonight.
          </p>
        </div>

        <ChevronIcon className="w-5 h-5 text-stone-400 mt-1 shrink-0" />
      </button>

      {open && entry.vendor_options && entry.vendor_options.length > 0 && (
        <div className="border-t border-stone-200 bg-white px-4 py-3">
          <VendorComparisonGrid
            ingredient={entry.ingredient}
            options={entry.vendor_options}
            suggestedUnits={entry.suggested_order_units}
          />
        </div>
      )}
    </div>
  );
}

export default function RevenueAtRiskFeed({ inventory, summary }) {
  const flagged = inventory.filter((i) => i.status !== "healthy");

  if (flagged.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center">
        <div className="text-3xl mb-2">✓</div>
        <p className="text-sm text-stone-600">All ingredients are healthy. No reorder needed right now.</p>
      </div>
    );
  }

  return (
    <div data-testid={PROCUREMENT.riskFeed} className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-stone-100 bg-gradient-to-r from-red-50/40 to-amber-50/30">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-stone-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Revenue-at-Risk · Live Feed
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Ingredients prioritised by financial threat. Click any row to see vendor options.
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-widest text-stone-400 font-semibold">Total at risk / day</div>
            <div className="text-xl font-bold text-red-700 inline-flex items-center">
              <IndianRupee className="w-4 h-4" />
              {Math.round(summary?.total_revenue_at_risk || 0).toLocaleString("en-IN")}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-3 text-[11px]">
          <span className="rounded-full px-2 py-0.5 bg-red-100 text-red-700 font-semibold">
            {summary?.critical_count || 0} Critical
          </span>
          <span className="rounded-full px-2 py-0.5 bg-amber-100 text-amber-700 font-semibold">
            {summary?.warning_count || 0} Warning
          </span>
          <span className="rounded-full px-2 py-0.5 bg-emerald-100 text-emerald-700 font-semibold">
            {summary?.healthy_count || 0} Healthy
          </span>
        </div>
      </div>

      <div className="p-4 space-y-3 max-h-[640px] overflow-y-auto">
        {flagged.map((entry, idx) => (
          <RiskRow key={entry.ingredient} entry={entry} idx={idx} />
        ))}
      </div>
    </div>
  );
}

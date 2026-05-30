import React from "react";
import { TrendingUp, DollarSign, Users, AlertTriangle } from "lucide-react";
import { DASHBOARD } from "@/constants/testIds";

function formatCurrency(amount) {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount}`;
}

function MetricCard({ testId, icon: Icon, iconBg, iconColor, label, mainValue, badge, badgeColor, sub, delay }) {
  return (
    <div
      data-testid={testId}
      className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 animate-fade-up"
      style={{ animationDelay: delay }}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className={`p-2.5 rounded-xl ${iconBg}`}>
          <Icon className={`w-5 h-5 ${iconColor}`} strokeWidth={1.5} />
        </div>
        {badge && (
          <span className={`text-xs font-semibold rounded-full px-2.5 py-1 border ${badgeColor}`}>
            {badge}
          </span>
        )}
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-stone-400 mb-1">{label}</p>
      <p className="text-2xl font-semibold text-stone-900 tabular-nums" style={{ fontFamily: "'Outfit', sans-serif" }}>
        {mainValue}
      </p>
      <p className="text-xs text-stone-500 mt-1">{sub}</p>
    </div>
  );
}

export default function MetricCards({ metrics }) {
  const {
    currentAov, projectedAov, aovLiftPercent, aovLiftMethod,
    totalGmv, recoverableLeakage,
    repeatCustomerRate,
    stockRiskAlerts, stockRiskIngredients,
  } = metrics;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        testId={DASHBOARD.aovCard}
        icon={TrendingUp}
        iconBg="bg-emerald-50"
        iconColor="text-emerald-600"
        label="Current AOV"
        mainValue={`₹${currentAov}`}
        badge={`+${aovLiftPercent}% via ${aovLiftMethod}`}
        badgeColor="bg-emerald-50 text-emerald-700 border-emerald-200"
        sub={`Projected: ₹${projectedAov}/order`}
        delay="100ms"
      />
      <MetricCard
        testId={DASHBOARD.gmvCard}
        icon={DollarSign}
        iconBg="bg-amber-50"
        iconColor="text-amber-600"
        label="Total GMV"
        mainValue={formatCurrency(totalGmv)}
        badge={`${formatCurrency(recoverableLeakage)} leakage`}
        badgeColor="bg-amber-50 text-amber-700 border-amber-200"
        sub="Leakage from low-margin items"
        delay="200ms"
      />
      <MetricCard
        testId={DASHBOARD.retentionCard}
        icon={Users}
        iconBg="bg-blue-50"
        iconColor="text-blue-600"
        label="Repeat Customer Rate"
        mainValue={`${repeatCustomerRate}%`}
        badge={repeatCustomerRate > 60 ? "Healthy" : "Needs Attention"}
        badgeColor={repeatCustomerRate > 60 ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-amber-50 text-amber-700 border-amber-200"}
        sub="High-retention item penetration"
        delay="300ms"
      />
      <MetricCard
        testId={DASHBOARD.stockCard}
        icon={AlertTriangle}
        iconBg="bg-red-50"
        iconColor="text-red-500"
        label="Stock Risk Alerts"
        mainValue={`${stockRiskAlerts} Alert${stockRiskAlerts !== 1 ? "s" : ""}`}
        badge={stockRiskAlerts > 0 ? "Action Needed" : "All Clear"}
        badgeColor={stockRiskAlerts > 0 ? "bg-red-50 text-red-700 border-red-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}
        sub={
          stockRiskIngredients?.length > 0
            ? stockRiskIngredients.slice(0, 2).join(", ") + (stockRiskIngredients.length > 2 ? "…" : "")
            : "Monitoring ingredients"
        }
        delay="400ms"
      />
    </div>
  );
}

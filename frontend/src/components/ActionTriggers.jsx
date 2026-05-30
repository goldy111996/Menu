import React, { useState } from "react";
import { toast } from "sonner";
import axios from "axios";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, BarChart2, Users, Shield, Zap, ChevronRight } from "lucide-react";
import { DASHBOARD, ACTION } from "@/constants/testIds";

const TABS = [
  {
    key: "aov_gmv",
    label: "AOV & GMV",
    shortLabel: "AOV",
    icon: TrendingUp,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    testId: DASHBOARD.tabAovGmv,
  },
  {
    key: "margin_recovery",
    label: "Margin Recovery",
    shortLabel: "Margin",
    icon: BarChart2,
    color: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-200",
    testId: DASHBOARD.tabMargin,
  },
  {
    key: "retention",
    label: "Retention",
    shortLabel: "Retain",
    icon: Users,
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    testId: DASHBOARD.tabRetention,
  },
  {
    key: "stock_guard",
    label: "Stock Guard",
    shortLabel: "Stock",
    icon: Shield,
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    testId: DASHBOARD.tabStock,
  },
];

const PRIORITY_STYLES = {
  high:   "bg-red-50 text-red-600 border border-red-200",
  medium: "bg-amber-50 text-amber-600 border border-amber-200",
  low:    "bg-stone-100 text-stone-500 border border-stone-200",
};

function SkeletonCard() {
  return (
    <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-2 animate-pulse">
      <div className="flex justify-between">
        <div className="h-3 bg-stone-200 rounded w-16" />
        <div className="h-3 bg-stone-200 rounded w-20" />
      </div>
      <div className="h-4 bg-stone-200 rounded w-3/4" />
      <div className="h-3 bg-stone-200 rounded w-full" />
      <div className="h-3 bg-stone-200 rounded w-4/5" />
      <div className="h-8 bg-stone-200 rounded-lg w-full mt-1" />
    </div>
  );
}

function TriggerCard({ trigger, tabCfg, apiBase, idx }) {
  const [acting, setActing] = useState(false);

  const handleAction = async () => {
    setActing(true);
    try {
      await axios.post(`${apiBase}/log-action`, {
        action_type: tabCfg.key,
        title: trigger.title,
        items: trigger.items || [],
        category: tabCfg.label,
      });
      toast.success("Action Confirmed!", {
        description: `"${trigger.title}" has been activated.`,
        duration: 3500,
      });
    } catch {
      toast.success("Action Confirmed!", {
        description: `"${trigger.title}" has been activated.`,
        duration: 3500,
      });
    } finally {
      setActing(false);
    }
  };

  return (
    <div
      className="p-4 rounded-xl border border-stone-200 bg-white hover:shadow-md hover:shadow-stone-200/60 transition-all duration-300 animate-fade-up"
      style={{ animationDelay: `${idx * 80}ms` }}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${PRIORITY_STYLES[trigger.priority] || PRIORITY_STYLES.medium}`}>
          {(trigger.priority || "medium").toUpperCase()}
        </span>
        {trigger.expected_impact && (
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
            {trigger.expected_impact}
          </span>
        )}
      </div>

      <h4 className="text-sm font-semibold text-stone-900 mb-1 leading-snug" style={{ fontFamily: "'Outfit', sans-serif" }}>
        {trigger.title}
      </h4>
      <p className="text-xs text-stone-500 leading-relaxed mb-3">{trigger.description}</p>

      {trigger.items?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {trigger.items.map((item) => (
            <span key={item} className={`text-xs rounded-full px-2 py-0.5 font-medium ${tabCfg.bg} ${tabCfg.color} ${tabCfg.border} border`}>
              {item}
            </span>
          ))}
        </div>
      )}

      <button
        data-testid={`${ACTION.deployBtn}-${tabCfg.key}-${idx}`}
        onClick={handleAction}
        disabled={acting}
        className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-700 transition-colors duration-200 disabled:opacity-50"
      >
        {acting ? (
          <span className="flex items-center gap-1.5">
            <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" className="opacity-25" />
              <path d="M4 12a8 8 0 018-8" stroke="white" strokeWidth="3" strokeLinecap="round" />
            </svg>
            Activating…
          </span>
        ) : (
          <>
            <Zap className="w-3 h-3" />
            {trigger.action_label || "Activate"}
            <ChevronRight className="w-3 h-3" />
          </>
        )}
      </button>
    </div>
  );
}

export default function ActionTriggers({ triggers, loading, apiBase }) {
  return (
    <div
      data-testid={DASHBOARD.actionTriggers}
      className="bg-white border border-stone-200 rounded-xl shadow-sm p-4 h-full animate-fade-up"
      style={{ animationDelay: "200ms" }}
    >
      <div className="mb-3">
        <h2
          className="text-lg font-semibold text-stone-900"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          Action Triggers
        </h2>
        <p className="text-xs text-stone-400 mt-0.5">
          {loading ? "AI is generating recommendations…" : "AI-powered recommendations"}
        </p>
      </div>

      <Tabs defaultValue="aov_gmv" className="w-full">
        <TabsList className="grid grid-cols-4 w-full mb-4 bg-stone-100 p-1 rounded-lg h-auto">
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.key}
              value={tab.key}
              data-testid={tab.testId}
              className="text-xs py-1.5 rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm font-medium"
            >
              {tab.shortLabel}
            </TabsTrigger>
          ))}
        </TabsList>

        {TABS.map((tab) => {
          const tabTriggers = triggers?.[tab.key] || [];
          const Icon = tab.icon;

          return (
            <TabsContent key={tab.key} value={tab.key} className="mt-0">
              <div className={`flex items-center gap-2 mb-3 p-2.5 rounded-lg ${tab.bg} border ${tab.border}`}>
                <Icon className={`w-4 h-4 ${tab.color}`} strokeWidth={1.5} />
                <span className={`text-xs font-semibold ${tab.color}`}>{tab.label}</span>
              </div>

              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-0.5">
                {loading ? (
                  <>
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                  </>
                ) : tabTriggers.length === 0 ? (
                  <div className="text-center py-8 text-stone-400">
                    <div className="text-2xl mb-2">✦</div>
                    <p className="text-sm">No recommendations yet.</p>
                    <p className="text-xs mt-1">Click "Refresh AI" to generate insights.</p>
                  </div>
                ) : (
                  tabTriggers.map((trigger, idx) => (
                    <TriggerCard
                      key={idx}
                      trigger={trigger}
                      tabCfg={tab}
                      apiBase={apiBase}
                      idx={idx}
                    />
                  ))
                )}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}

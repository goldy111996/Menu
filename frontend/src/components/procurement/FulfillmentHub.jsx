import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { Truck, Loader2 } from "lucide-react";
import RevenueAtRiskFeed from "./RevenueAtRiskFeed";
import WhatsAppDraftQueue from "./WhatsAppDraftQueue";
import ExecutionModeToggle from "./ExecutionModeToggle";
import ActivityLedger from "./ActivityLedger";
import NegotiationAssistant from "./NegotiationAssistant";
import { PROCUREMENT } from "@/constants/testIds";

export default function FulfillmentHub({ items, apiBase }) {
  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState([]);
  const [summary, setSummary] = useState({});
  const [drafts, setDrafts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [mode, setMode] = useState("copilot");

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${apiBase}/procurement/inventory`, { items });
      setInventory(res.data.inventory || []);
      setSummary(res.data.summary || {});
      setDrafts(res.data.draft_queue || []);
    } catch (e) {
      console.error("Procurement inventory error:", e);
    } finally {
      setLoading(false);
    }
  }, [apiBase, items]);

  const fetchLogs = useCallback(async () => {
    try {
      const res = await axios.get(`${apiBase}/procurement/activity-log`);
      setLogs(res.data.logs || []);
    } catch (e) {
      console.error("Activity log error:", e);
    }
  }, [apiBase]);

  useEffect(() => {
    fetchInventory();
    fetchLogs();
  }, [fetchInventory, fetchLogs]);

  const handleDispatched = useCallback(
    (record) => {
      setLogs((prev) => [record, ...prev]);
    },
    []
  );

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-12 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 text-orange-600 animate-spin" />
        <p className="text-sm text-stone-500">Computing burn rates and routing vendors…</p>
      </div>
    );
  }

  return (
    <div data-testid={PROCUREMENT.page} className="space-y-6 animate-fade-up">
      {/* Hero strip */}
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 text-white px-6 py-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-orange-500/20 text-orange-300">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Autonomous Supply Chain & WhatsApp Fulfillment Hub
            </h2>
            <p className="text-xs text-stone-300 mt-0.5">
              Live burn-rate monitoring · Least-cost vendor routing · Automated WhatsApp dispatch
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-stone-400 font-semibold">Vendors</div>
            <div className="text-lg font-bold">10 connected</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-stone-400 font-semibold">Drafts queued</div>
            <div className="text-lg font-bold text-amber-300">{drafts.length}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-stone-400 font-semibold">Critical</div>
            <div className="text-lg font-bold text-red-300">{summary.critical_count || 0}</div>
          </div>
        </div>
      </div>

      {/* Execution mode + scheduler */}
      <ExecutionModeToggle mode={mode} setMode={setMode} apiBase={apiBase} />

      {/* Two-column: risk feed (left, wider) + drafts (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <RevenueAtRiskFeed inventory={inventory} summary={summary} />
        </div>
        <div className="xl:col-span-5">
          <WhatsAppDraftQueue drafts={drafts} mode={mode} apiBase={apiBase} onDispatched={handleDispatched} />
        </div>
      </div>

      {/* Negotiation Assistant */}
      <NegotiationAssistant items={items} apiBase={apiBase} onDispatched={handleDispatched} />

      {/* Activity ledger */}
      <ActivityLedger logs={logs} />
    </div>
  );
}

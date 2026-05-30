import React from "react";
import { Check, IndianRupee, MessageCircle } from "lucide-react";
import { PROCUREMENT } from "@/constants/testIds";

function fmtTime(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "short",
    });
  } catch {
    return iso;
  }
}

export default function ActivityLedger({ logs }) {
  return (
    <div data-testid={PROCUREMENT.activityLedger} className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-stone-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
            Activity Ledger
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">Past WhatsApp dispatches & autonomous fires.</p>
        </div>
        <span className="text-[11px] text-stone-400 font-semibold uppercase tracking-widest">
          {logs?.length || 0} events
        </span>
      </div>

      <div className="max-h-[300px] overflow-y-auto">
        {(!logs || logs.length === 0) ? (
          <div className="px-5 py-10 text-center">
            <MessageCircle className="w-7 h-7 text-stone-300 mx-auto mb-2" />
            <p className="text-sm text-stone-500">No dispatches yet.</p>
            <p className="text-[11px] text-stone-400 mt-1">
              Approve a draft from the queue above to see the activity here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-stone-100">
            {logs.map((log) => {
              const isNegotiation = log.kind === "negotiation";
              return (
                <li
                  key={log.id}
                  data-testid={`${PROCUREMENT.activityRow}-${log.id}`}
                  className="px-5 py-3 flex items-start gap-3"
                >
                  <div className={`mt-0.5 p-1 rounded-full ${isNegotiation ? "bg-orange-100 text-orange-700" : "bg-emerald-100 text-emerald-700"}`}>
                    <Check className="w-3 h-3" strokeWidth={3} />
                  </div>
                  <div className="flex-1 min-w-0">
                    {isNegotiation ? (
                      <p className="text-xs text-stone-700">
                        <span className="font-semibold">{fmtTime(log.timestamp)}:</span>{" "}
                        Sent <span className="font-semibold text-orange-700">negotiation</span> to{" "}
                        <span className="font-semibold text-stone-900">{log.vendor_name}</span> on{" "}
                        <span className="font-semibold text-stone-900">{log.ingredient}</span> ({log.drift_percent}% drift).{" "}
                        {log.potential_savings > 0 && (
                          <span className="inline-flex items-center text-emerald-700 font-semibold">
                            Potential save <IndianRupee className="w-3 h-3 mx-0.5" />
                            {Math.round(log.potential_savings).toLocaleString("en-IN")}.
                          </span>
                        )}
                      </p>
                    ) : (
                      <p className="text-xs text-stone-700">
                        <span className="font-semibold">{fmtTime(log.timestamp)}:</span>{" "}
                        Dispatched{" "}
                        <span className="font-semibold text-stone-900">
                          {log.mode === "autonomous" ? "autonomous" : "Co-Pilot"}
                        </span>{" "}
                        WhatsApp PO to{" "}
                        <span className="font-semibold text-stone-900">{log.vendor_name}</span>{" "}
                        for {log.items_summary}.
                        {log.savings > 0 && (
                          <>
                            {" "}
                            <span className="inline-flex items-center text-emerald-700 font-semibold">
                              Saved <IndianRupee className="w-3 h-3 mx-0.5" />
                              {Math.round(log.savings).toLocaleString("en-IN")} vs alt.
                            </span>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                  {!isNegotiation && (
                    <span className="text-[11px] font-bold text-stone-500 inline-flex items-center shrink-0">
                      <IndianRupee className="w-3 h-3" />
                      {Math.round(log.total_cost).toLocaleString("en-IN")}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

import React, { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Send, Check, Clock, IndianRupee, Sparkles } from "lucide-react";
import { PROCUREMENT } from "@/constants/testIds";

function DraftCard({ draft, idx, mode, apiBase, onDispatched }) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSend = async () => {
    setSending(true);
    try {
      const res = await axios.post(`${apiBase}/procurement/dispatch`, { draft, mode });
      setSent(true);
      toast.success("Message Dispatched!", {
        description: `WhatsApp PO sent to ${draft.vendor_name}. Saved ₹${draft.total_savings.toLocaleString("en-IN")}.`,
        duration: 3500,
      });
      onDispatched?.(res.data.record);
    } catch (e) {
      toast.error("Dispatch failed. Please retry.");
    } finally {
      setSending(false);
    }
  };

  const priorityPill =
    draft.highest_priority === "critical"
      ? "bg-red-100 text-red-700 border-red-200"
      : "bg-amber-100 text-amber-700 border-amber-200";

  return (
    <div
      data-testid={`${PROCUREMENT.draftCard}-${draft.vendor_id}`}
      className="rounded-2xl border border-stone-200 bg-white overflow-hidden animate-slide-right"
      style={{ animationDelay: `${idx * 100}ms` }}
    >
      {/* Vendor header */}
      <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[10px] font-bold uppercase tracking-wider rounded-full px-2 py-0.5 border ${priorityPill}`}>
              {draft.highest_priority}
            </span>
            <h4 className="text-sm font-semibold text-stone-900 truncate" style={{ fontFamily: "'Outfit', sans-serif" }}>
              {draft.vendor_name}
            </h4>
          </div>
          <p className="text-[11px] text-stone-400 mt-0.5">{draft.whatsapp}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] uppercase tracking-widest text-stone-400 font-semibold">Order Total</div>
          <div className="text-base font-bold text-stone-900 inline-flex items-center">
            <IndianRupee className="w-3.5 h-3.5" />
            {draft.total_cost.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* WhatsApp-style chat bubble */}
      <div className="bg-[#ECE5DD] px-4 py-4">
        <div className="bg-[#DCF8C6] text-stone-800 rounded-lg rounded-tl-none px-3.5 py-2.5 shadow-sm text-[12.5px] leading-relaxed whitespace-pre-wrap font-medium">
          {draft.message}
        </div>
        <div className="flex items-center justify-end gap-1 mt-1.5 text-[10px] text-stone-500">
          <Clock className="w-3 h-3" />
          {sent ? "Delivered" : "Draft · ready to send"}
          {sent && <Check className="w-3 h-3 text-blue-500" strokeWidth={3} />}
        </div>
      </div>

      {/* Meta + savings */}
      <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-[11px]">
        <div className="text-stone-500">
          ETA: <span className="font-semibold text-stone-700">~{draft.max_lead_time_hours}h</span>
          <span className="mx-2 text-stone-300">·</span>
          {draft.lines.length} {draft.lines.length === 1 ? "line item" : "line items"}
        </div>
        <div className="text-emerald-700 font-semibold inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          Saves ₹{draft.total_savings.toLocaleString("en-IN")} vs alt
        </div>
      </div>

      {/* Action button — only in Co-Pilot mode */}
      {mode === "copilot" && (
        <div className="px-4 py-3 bg-white border-t border-stone-100">
          {sent ? (
            <div className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
              <Check className="w-3.5 h-3.5" /> Dispatched · Message Sent
            </div>
          ) : (
            <button
              data-testid={`${PROCUREMENT.approveBtn}-${draft.vendor_id}`}
              onClick={handleSend}
              disabled={sending}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-[#25D366] text-white text-xs font-bold hover:bg-[#1eb955] transition-colors disabled:opacity-50"
            >
              {sending ? (
                <>
                  <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8" stroke="white" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Sending…
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Approve & Send via WhatsApp
                </>
              )}
            </button>
          )}
        </div>
      )}

      {mode === "autonomous" && !sent && (
        <div className="px-4 py-3 bg-stone-900 text-white border-t border-stone-100 text-xs font-semibold flex items-center justify-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          Queued for autonomous dispatch
        </div>
      )}
    </div>
  );
}

export default function WhatsAppDraftQueue({ drafts, mode, apiBase, onDispatched }) {
  if (!drafts || drafts.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center">
        <div className="text-3xl mb-2">✓</div>
        <p className="text-sm text-stone-600">No drafts in queue. Inventory is healthy.</p>
      </div>
    );
  }

  return (
    <div data-testid={PROCUREMENT.draftQueue} className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-stone-100">
        <h2 className="text-lg font-semibold text-stone-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
          The Draft Queue
        </h2>
        <p className="text-xs text-stone-500 mt-0.5">
          {drafts.length} pre-compiled order{drafts.length === 1 ? "" : "s"} routed to the cheapest compliant vendor.
        </p>
      </div>

      <div className="p-4 space-y-4 max-h-[720px] overflow-y-auto">
        {drafts.map((d, idx) => (
          <DraftCard key={d.draft_id} draft={d} idx={idx} mode={mode} apiBase={apiBase} onDispatched={onDispatched} />
        ))}
      </div>
    </div>
  );
}

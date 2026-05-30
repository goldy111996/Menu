import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  Handshake,
  Sparkles,
  IndianRupee,
  TrendingUp,
  Send,
  Check,
  Loader2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { PROCUREMENT } from "@/constants/testIds";

function DriftBadge({ percent }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200">
      <TrendingUp className="w-3 h-3" />
      +{percent.toFixed(1)}% drift
    </span>
  );
}

function NegotiationCard({ candidate, idx, apiBase, onDispatched }) {
  const [open, setOpen] = useState(idx === 0);
  const [drafting, setDrafting] = useState(false);
  const [message, setMessage] = useState("");
  const [source, setSource] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleDraft = useCallback(async () => {
    setDrafting(true);
    try {
      const res = await axios.post(`${apiBase}/procurement/draft-negotiation`, { candidate });
      setMessage(res.data.message);
      setSource(res.data.source);
      setOpen(true);
    } catch {
      toast.error("Could not draft negotiation. Please retry.");
    } finally {
      setDrafting(false);
    }
  }, [apiBase, candidate]);

  const handleSend = useCallback(async () => {
    if (!message) return;
    setSending(true);
    try {
      const res = await axios.post(`${apiBase}/procurement/dispatch-negotiation`, {
        candidate,
        message,
        mode: "copilot",
      });
      setSent(true);
      toast.success("Negotiation Dispatched!", {
        description: `WhatsApp counter-offer sent to ${candidate.vendor_name}. Potential save ₹${Math.round(candidate.potential_savings).toLocaleString("en-IN")}.`,
        duration: 3800,
      });
      onDispatched?.(res.data.record);
    } catch {
      toast.error("Dispatch failed.");
    } finally {
      setSending(false);
    }
  }, [apiBase, candidate, message, onDispatched]);

  const ChevronIcon = open ? ChevronDown : ChevronRight;

  return (
    <div
      data-testid={`${PROCUREMENT.negotiationCard}-${candidate.vendor_id}-${candidate.ingredient.replace(/\s+/g, "-").toLowerCase()}`}
      className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50/60 to-amber-50/30 overflow-hidden animate-fade-up"
      style={{ animationDelay: `${idx * 80}ms` }}
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full text-left px-4 py-3.5 flex items-start gap-3 hover:bg-white/40 transition-colors"
      >
        <div className="mt-0.5 p-2 rounded-lg bg-orange-100 text-orange-700">
          <Handshake className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <DriftBadge percent={candidate.drift_percent} />
            <h4 className="text-sm font-semibold text-stone-900 truncate" style={{ fontFamily: "'Outfit', sans-serif" }}>
              {candidate.vendor_name}
            </h4>
            <span className="text-[11px] text-stone-500">· {candidate.ingredient}</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-stone-600 mt-0.5 flex-wrap">
            <span>
              Baseline:{" "}
              <span className="font-bold text-stone-900 inline-flex items-center">
                <IndianRupee className="w-3 h-3" />
                {candidate.baseline_unit_price}
              </span>
              /{candidate.unit}
            </span>
            <span className="text-stone-300">→</span>
            <span>
              Today:{" "}
              <span className="font-bold text-red-700 inline-flex items-center">
                <IndianRupee className="w-3 h-3" />
                {candidate.current_unit_price}
              </span>
              /{candidate.unit}
            </span>
            <span className="rounded-full px-2 py-0.5 bg-emerald-100 text-emerald-700 font-semibold inline-flex items-center">
              Save ₹{Math.round(candidate.potential_savings).toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        <ChevronIcon className="w-5 h-5 text-stone-400 mt-1 shrink-0" />
      </button>

      {open && (
        <div className="border-t border-orange-200 px-4 py-3 bg-white">
          {!message ? (
            <button
              data-testid={`${PROCUREMENT.draftNegotiationBtn}-${candidate.vendor_id}`}
              onClick={handleDraft}
              disabled={drafting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-stone-900 text-white text-xs font-bold hover:bg-stone-700 transition-colors disabled:opacity-60"
            >
              {drafting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  GPT-5.2 drafting counter-offer…
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Draft Negotiation with GPT-5.2
                </>
              )}
            </button>
          ) : (
            <>
              <div className="bg-[#ECE5DD] rounded-xl px-3 py-3">
                <div className="bg-[#DCF8C6] text-stone-800 rounded-lg rounded-tl-none px-3.5 py-2.5 shadow-sm text-[12.5px] leading-relaxed whitespace-pre-wrap font-medium">
                  {message}
                </div>
                <div className="flex items-center justify-between mt-1.5 text-[10px] text-stone-500">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    {source === "gpt-5.2" ? "Drafted by GPT-5.2" : "Drafted (fallback)"}
                  </span>
                  <span>{sent ? "Delivered" : "Draft"}{sent && <Check className="inline w-3 h-3 ml-1 text-blue-500" strokeWidth={3} />}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={handleDraft}
                  disabled={drafting || sent}
                  className="px-3 py-2 rounded-lg border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50 disabled:opacity-50"
                >
                  Regenerate
                </button>
                {sent ? (
                  <div className="flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">
                    <Check className="w-3.5 h-3.5" /> Counter-offer Sent
                  </div>
                ) : (
                  <button
                    data-testid={`${PROCUREMENT.sendNegotiationBtn}-${candidate.vendor_id}`}
                    onClick={handleSend}
                    disabled={sending}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-[#25D366] text-white text-xs font-bold hover:bg-[#1eb955] transition-colors disabled:opacity-50"
                  >
                    {sending ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Sending…
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Send Counter-Offer
                      </>
                    )}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function NegotiationAssistant({ items, apiBase, onDispatched }) {
  const [loading, setLoading] = useState(true);
  const [candidates, setCandidates] = useState([]);
  const [totalSavings, setTotalSavings] = useState(0);

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${apiBase}/procurement/negotiation-candidates`, { items });
      setCandidates(res.data.candidates || []);
      setTotalSavings(res.data.total_potential_savings || 0);
    } catch (e) {
      console.error("Negotiation candidates error:", e);
    } finally {
      setLoading(false);
    }
  }, [apiBase, items]);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  return (
    <div
      data-testid={PROCUREMENT.negotiationPanel}
      className="bg-white rounded-2xl border border-stone-200 overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3 bg-gradient-to-r from-amber-50/40 to-orange-50/30">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-orange-100 text-orange-700">
            <Handshake className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-stone-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Negotiation Assistant
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Vendors quoting <span className="font-semibold">&gt;7% above</span> their 30-day baseline.
              GPT-5.2 will draft a polite counter-offer.
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[10px] uppercase tracking-widest text-stone-400 font-semibold">Potential savings</div>
          <div className="text-xl font-bold text-emerald-700 inline-flex items-center">
            <IndianRupee className="w-4 h-4" />
            {Math.round(totalSavings).toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="py-10 flex flex-col items-center gap-2">
            <Loader2 className="w-5 h-5 text-orange-500 animate-spin" />
            <p className="text-sm text-stone-500">Scanning vendor quotes against 30-day baselines…</p>
          </div>
        ) : candidates.length === 0 ? (
          <div className="py-8 text-center">
            <div className="text-2xl mb-2">✓</div>
            <p className="text-sm text-stone-600">No price drift detected. All vendors quoting within 7% of baseline.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {candidates.map((c, idx) => (
              <NegotiationCard
                key={`${c.vendor_id}-${c.ingredient}`}
                candidate={c}
                idx={idx}
                apiBase={apiBase}
                onDispatched={onDispatched}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

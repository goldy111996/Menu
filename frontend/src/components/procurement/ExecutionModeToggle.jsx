import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Plane, Zap, Clock } from "lucide-react";
import { PROCUREMENT } from "@/constants/testIds";

export default function ExecutionModeToggle({ mode, setMode, apiBase }) {
  const [enabled, setEnabled] = useState(false);
  const [cutoff, setCutoff] = useState("23:00");
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    axios
      .get(`${apiBase}/procurement/schedule`)
      .then((res) => {
        if (!alive) return;
        setEnabled(!!res.data.enabled);
        setCutoff(res.data.cutoff_time || "23:00");
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    return () => {
      alive = false;
    };
  }, [apiBase]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.post(`${apiBase}/procurement/schedule`, { enabled, cutoff_time: cutoff });
      toast.success("Scheduler updated", {
        description: enabled
          ? `Autonomous dispatch armed for ${cutoff} daily.`
          : "Autonomous dispatch disarmed.",
      });
    } catch {
      toast.error("Failed to save schedule.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-stone-100">
        <h2 className="text-lg font-semibold text-stone-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
          Execution Mode
        </h2>
        <p className="text-xs text-stone-500 mt-0.5">Choose how the procurement agent dispatches orders.</p>
      </div>

      <div data-testid={PROCUREMENT.modeToggle} className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          data-testid={PROCUREMENT.copilotMode}
          onClick={() => setMode("copilot")}
          className={`text-left rounded-xl border p-3.5 transition-all ${
            mode === "copilot"
              ? "border-stone-900 bg-stone-900 text-white shadow-md"
              : "border-stone-200 bg-white hover:border-stone-400"
          }`}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <Plane className={`w-4 h-4 ${mode === "copilot" ? "text-amber-400" : "text-stone-700"}`} />
            <span className="text-sm font-bold">Co-Pilot Approval</span>
          </div>
          <p className={`text-xs leading-relaxed ${mode === "copilot" ? "text-stone-300" : "text-stone-500"}`}>
            Review each WhatsApp draft and tap <span className="font-semibold">Approve & Send</span> manually.
          </p>
        </button>

        <button
          data-testid={PROCUREMENT.autonomousMode}
          onClick={() => setMode("autonomous")}
          className={`text-left rounded-xl border p-3.5 transition-all ${
            mode === "autonomous"
              ? "border-orange-600 bg-orange-600 text-white shadow-md"
              : "border-stone-200 bg-white hover:border-orange-400"
          }`}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <Zap className={`w-4 h-4 ${mode === "autonomous" ? "text-amber-200" : "text-orange-600"}`} />
            <span className="text-sm font-bold">Fully Autonomous</span>
          </div>
          <p className={`text-xs leading-relaxed ${mode === "autonomous" ? "text-orange-100" : "text-stone-500"}`}>
            Fires drafts at the scheduled cut-off — no human click required.
          </p>
        </button>
      </div>

      {mode === "autonomous" && (
        <div
          data-testid={PROCUREMENT.schedulerWidget}
          className="px-4 pb-4 border-t border-stone-100 pt-4 bg-orange-50/40 animate-fade-in"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-100 text-orange-700">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-900">EOD Dispatch Scheduler</p>
                <p className="text-[11px] text-stone-500">
                  All queued WhatsApp orders auto-fire at this time.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs text-stone-600 font-medium">Time</label>
              <input
                data-testid={PROCUREMENT.schedulerTime}
                type="time"
                value={cutoff}
                onChange={(e) => setCutoff(e.target.value)}
                className="px-2 py-1.5 rounded-md border border-stone-200 text-sm font-semibold text-stone-900 bg-white"
              />
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                data-testid={PROCUREMENT.schedulerEnable}
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <span className="relative w-10 h-5 rounded-full bg-stone-300 peer-checked:bg-emerald-500 transition-colors">
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    enabled ? "translate-x-5" : ""
                  }`}
                />
              </span>
              <span className="text-xs font-semibold text-stone-700">
                {enabled ? "Armed" : "Disarmed"}
              </span>
            </label>

            <button
              data-testid={PROCUREMENT.schedulerSave}
              onClick={handleSave}
              disabled={saving || !loaded}
              className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-700 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Schedule"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

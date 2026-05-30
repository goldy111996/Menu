import React from "react";
import { ArrowLeft, RefreshCw, Cpu } from "lucide-react";
import { DASHBOARD } from "@/constants/testIds";

const LOGO_URL =
  "https://static.prod-images.emergentagent.com/jobs/6785e61d-98e2-403d-8381-0ac278214009/images/97a3b5508fca9b9ac7a4a7e605014a2426d049bae0ade83821669c0b5287b543.png";

export default function Header({ onBack, onRefresh, loadingTriggers }) {
  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-stone-200/80 shadow-sm">
      <div className="max-w-screen-2xl mx-auto px-4 md:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Left: Back + Logo */}
        <div className="flex items-center gap-3">
          <button
            data-testid={DASHBOARD.backBtn}
            onClick={onBack}
            className="flex items-center gap-1.5 text-stone-500 hover:text-stone-800 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <div className="w-px h-5 bg-stone-200" />

          <img src={LOGO_URL} alt="Bhatinda Junction" className="h-8 w-auto object-contain" />
          <div>
            <p className="text-sm font-semibold text-stone-900 leading-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Bhatinda Junction
            </p>
            <p className="text-xs text-stone-400 leading-tight">AI Menu Intelligence</p>
          </div>
        </div>

        {/* Right: AI status + Refresh */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-stone-500 bg-stone-50 border border-stone-200 rounded-full px-3 py-1">
            <Cpu className="w-3.5 h-3.5 text-orange-500" />
            <span>GPT-5.2 Active</span>
          </div>
          <button
            data-testid={DASHBOARD.refreshBtn}
            onClick={onRefresh}
            disabled={loadingTriggers}
            className="flex items-center gap-1.5 text-sm font-medium text-orange-600 hover:text-orange-700 border border-orange-200 hover:border-orange-400 bg-orange-50 hover:bg-orange-100 rounded-lg px-3 py-1.5 transition-all duration-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loadingTriggers ? "animate-spin" : ""}`} />
            {loadingTriggers ? "Analysing…" : "Refresh AI"}
          </button>
        </div>
      </div>
    </header>
  );
}

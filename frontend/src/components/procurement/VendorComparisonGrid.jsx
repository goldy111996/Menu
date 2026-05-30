import React from "react";
import { Trophy, Clock, Package, IndianRupee } from "lucide-react";
import { PROCUREMENT } from "@/constants/testIds";

export default function VendorComparisonGrid({ ingredient, options, suggestedUnits }) {
  if (!options || options.length === 0) {
    return <p className="text-xs text-stone-500">No vendor mapped for this ingredient yet.</p>;
  }

  const cheapest = options[0];
  const next = options[1];
  const cheapestSavings = next ? Math.max(0, next.total_cost - cheapest.total_cost) : 0;

  return (
    <div data-testid={PROCUREMENT.vendorGrid}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-[11px] uppercase tracking-widest font-semibold text-stone-500">
          Vendor Comparison · {ingredient}
        </p>
        <p className="text-[11px] text-stone-500">
          Suggested order:{" "}
          <span className="font-semibold text-stone-800">
            {suggestedUnits} {options[0]?.unit || ""}
          </span>
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-stone-200">
        <table className="w-full text-xs">
          <thead className="bg-stone-50">
            <tr className="text-left text-stone-500">
              <th className="py-2 px-3 font-semibold">Vendor</th>
              <th className="py-2 px-3 font-semibold">Unit Price</th>
              <th className="py-2 px-3 font-semibold">Pack / MOQ</th>
              <th className="py-2 px-3 font-semibold">Arrival</th>
              <th className="py-2 px-3 font-semibold text-right">Total · Savings</th>
            </tr>
          </thead>
          <tbody>
            {options.map((opt, i) => {
              const isCheapest = i === 0;
              const savings = isCheapest ? cheapestSavings : -(opt.total_cost - cheapest.total_cost);
              return (
                <tr
                  key={opt.vendor_id}
                  data-testid={`${PROCUREMENT.vendorRow}-${opt.vendor_id}`}
                  className={`border-t border-stone-100 ${isCheapest ? "bg-emerald-50/60" : "bg-white"}`}
                >
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-stone-900">{opt.vendor_name}</span>
                          {isCheapest && (
                            <span
                              data-testid={`${PROCUREMENT.cheapestBadge}-${opt.vendor_id}`}
                              className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-600 text-white"
                            >
                              <Trophy className="w-3 h-3" /> Cheapest
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-stone-400">★ {opt.rating}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <span className="inline-flex items-center font-semibold text-stone-800">
                      <IndianRupee className="w-3 h-3" />
                      {opt.unit_price}
                    </span>
                    <span className="text-[10px] text-stone-400 ml-1">/{opt.unit}</span>
                  </td>
                  <td className="py-2 px-3 text-stone-600">
                    <div className="inline-flex items-center gap-1">
                      <Package className="w-3 h-3 text-stone-400" />
                      {opt.pack_size}
                    </div>
                    <div className="text-[10px] text-stone-400">
                      MOQ: {opt.moq_packs} packs ({opt.moq_units}
                      {opt.unit})
                    </div>
                  </td>
                  <td className="py-2 px-3 text-stone-600">
                    <div className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-stone-400" />
                      ~{opt.lead_time_hours}h
                    </div>
                  </td>
                  <td className="py-2 px-3 text-right">
                    <div className="font-semibold text-stone-900 inline-flex items-center">
                      <IndianRupee className="w-3 h-3" />
                      {opt.total_cost.toLocaleString("en-IN")}
                    </div>
                    <div className={`text-[10px] font-semibold ${savings > 0 ? "text-emerald-600" : "text-stone-400"}`}>
                      {isCheapest
                        ? savings > 0
                          ? `Save ₹${savings.toLocaleString("en-IN")} vs next`
                          : "—"
                        : `+₹${Math.abs(savings).toLocaleString("en-IN")} more`}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

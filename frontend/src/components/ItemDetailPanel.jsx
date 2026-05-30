import React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartTooltip,
} from "recharts";
import { X } from "lucide-react";
import { ITEM_PANEL } from "@/constants/testIds";

const QUADRANT_INFO = {
  star:       { label: "Star",      color: "#10B981", bg: "bg-emerald-50",  border: "border-emerald-200",  text: "text-emerald-700" },
  puzzle:     { label: "Puzzle",    color: "#F59E0B", bg: "bg-amber-50",    border: "border-amber-200",    text: "text-amber-700" },
  plowhorse:  { label: "Plowhorse", color: "#3B82F6", bg: "bg-blue-50",     border: "border-blue-200",     text: "text-blue-700" },
  dog:        { label: "Dog",       color: "#EF4444", bg: "bg-red-50",      border: "border-red-200",      text: "text-red-700" },
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function SparkTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 shadow-md text-xs font-semibold text-stone-700">
      {payload[0].value} orders
    </div>
  );
}

export default function ItemDetailPanel({ item, onClose, thresholds }) {
  const open = !!item;

  if (!item) return (
    <Sheet open={false}>
      <SheetContent />
    </Sheet>
  );

  const q = QUADRANT_INFO[item.quadrant] || QUADRANT_INFO.puzzle;
  const totalIngredientCost = item.ingredients?.reduce((sum, i) => sum + i.cost, 0) || item.cost;
  const marginPct = item.price ? Math.round((item.margin / item.price) * 100) : 0;

  const sparkData = (item.weekly_sales || []).map((val, i) => ({
    day: DAYS[i],
    sales: val,
  }));

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent
        data-testid={ITEM_PANEL.sheet}
        className="w-full sm:max-w-md overflow-y-auto bg-white border-l border-stone-200"
        style={{ fontFamily: "'IBM Plex Sans', sans-serif" }}
      >
        <SheetHeader className="pb-4 border-b border-stone-100">
          <div className="flex items-center justify-between">
            <div>
              <SheetTitle
                className="text-xl font-semibold text-stone-900"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                {item.name}
              </SheetTitle>
              <SheetDescription className="text-stone-500 text-sm mt-0.5">
                {item.category} · ₹{item.price}
              </SheetDescription>
            </div>
            <span className={`text-xs font-semibold rounded-full px-3 py-1 border ${q.bg} ${q.text} ${q.border}`}>
              {q.label}
            </span>
          </div>
        </SheetHeader>

        <div className="py-5 space-y-6">
          {/* Margin Summary */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-3">
              Contribution Margin
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Selling Price", value: `₹${item.price}`, color: "text-stone-900" },
                { label: "Ingredient Cost", value: `₹${Math.round(totalIngredientCost)}`, color: "text-red-600" },
                { label: "Net Margin", value: `₹${item.margin}`, color: "text-emerald-600" },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-stone-50 rounded-xl p-3 border border-stone-200 text-center">
                  <p className={`text-lg font-semibold tabular-nums ${color}`}>{value}</p>
                  <p className="text-xs text-stone-400 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 bg-stone-50 rounded-xl p-3 border border-stone-200 flex items-center justify-between">
              <span className="text-xs text-stone-500">Margin percentage</span>
              <span className={`text-sm font-semibold tabular-nums ${marginPct > 40 ? "text-emerald-600" : marginPct > 25 ? "text-amber-600" : "text-red-600"}`}>
                {marginPct}%
              </span>
            </div>
          </div>

          {/* Ingredient Breakdown */}
          {item.ingredients && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-3">
                Recipe Cost Breakdown
              </p>
              <div
                data-testid={ITEM_PANEL.ingredientTable}
                className="border border-stone-200 rounded-xl overflow-hidden"
              >
                <table className="w-full text-sm">
                  <thead className="bg-stone-50 border-b border-stone-200">
                    <tr>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-stone-500">Ingredient</th>
                      <th className="text-right px-3 py-2 text-xs font-semibold text-stone-500">Qty</th>
                      <th className="text-right px-3 py-2 text-xs font-semibold text-stone-500">Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {item.ingredients.map((ing, idx) => (
                      <tr
                        key={idx}
                        className={`border-b border-stone-100 last:border-0 ${idx % 2 === 0 ? "bg-white" : "bg-stone-50/50"}`}
                      >
                        <td className="px-3 py-2 text-xs text-stone-700 font-medium">{ing.name}</td>
                        <td className="px-3 py-2 text-xs text-stone-500 text-right tabular-nums">{ing.quantity}</td>
                        <td className="px-3 py-2 text-xs text-stone-800 text-right tabular-nums font-semibold">₹{ing.cost}</td>
                      </tr>
                    ))}
                    <tr className="bg-stone-100">
                      <td colSpan={2} className="px-3 py-2 text-xs font-semibold text-stone-700">Total Cost</td>
                      <td className="px-3 py-2 text-xs font-semibold text-red-600 text-right tabular-nums">
                        ₹{item.ingredients.reduce((s, i) => s + i.cost, 0)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Weekly Sales Trend */}
          {sparkData.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-stone-400">
                  7-Day Sales Trend
                </p>
                <span className="text-xs text-stone-500 tabular-nums">
                  {item.volume} orders/month
                </span>
              </div>
              <div
                data-testid={ITEM_PANEL.trendChart}
                className="bg-stone-50 rounded-xl p-3 border border-stone-200"
              >
                <ResponsiveContainer width="100%" height={80}>
                  <LineChart data={sparkData}>
                    <Line
                      type="monotone"
                      dataKey="sales"
                      stroke={q.color}
                      strokeWidth={2}
                      dot={{ r: 3, fill: q.color, stroke: "white", strokeWidth: 1.5 }}
                      activeDot={{ r: 4 }}
                    />
                    <RechartTooltip content={<SparkTooltip />} />
                  </LineChart>
                </ResponsiveContainer>
                <div className="flex justify-between mt-1">
                  {DAYS.map((d) => (
                    <span key={d} className="text-xs text-stone-400">{d}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Repeat Customer Rate */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-2">
              Repeat Customer Signal
            </p>
            <div className="bg-stone-50 rounded-xl p-4 border border-stone-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-stone-600 font-medium">Retention Rate</span>
                <span className={`text-sm font-semibold tabular-nums ${item.repeat_rate >= 70 ? "text-emerald-600" : item.repeat_rate >= 50 ? "text-amber-600" : "text-red-500"}`}>
                  {item.repeat_rate}%
                </span>
              </div>
              <div className="w-full bg-stone-200 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all duration-500"
                  style={{
                    width: `${item.repeat_rate}%`,
                    backgroundColor: item.repeat_rate >= 70 ? "#10B981" : item.repeat_rate >= 50 ? "#F59E0B" : "#EF4444",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Availability Status */}
          <div className="flex items-center justify-between p-3.5 bg-stone-50 rounded-xl border border-stone-200">
            <span className="text-sm text-stone-600 font-medium">Availability Status</span>
            <span
              className={`text-xs font-semibold rounded-full px-2.5 py-1 ${
                item.availability === "Available"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-red-50 text-red-700 border border-red-200"
              }`}
            >
              {item.availability}
            </span>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

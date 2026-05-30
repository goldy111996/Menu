import React, { useState } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { DASHBOARD } from "@/constants/testIds";

const QUADRANT_CONFIG = {
  star:       { color: "#10B981", label: "Stars",       emoji: "★", bg: "#10B981" },
  puzzle:     { color: "#F59E0B", label: "Puzzles",     emoji: "?", bg: "#F59E0B" },
  plowhorse:  { color: "#3B82F6", label: "Plowhorses",  emoji: "→", bg: "#3B82F6" },
  dog:        { color: "#EF4444", label: "Dogs",        emoji: "✕", bg: "#EF4444" },
};

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  const cfg = QUADRANT_CONFIG[item.quadrant] || {};
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-3 shadow-lg shadow-stone-200/60 min-w-[160px]">
      <p className="font-semibold text-stone-900 text-sm">{item.name}</p>
      <p className="text-xs text-stone-500">{item.category}</p>
      <div className="mt-2 space-y-0.5">
        <p className="text-xs text-stone-600">
          <span className="font-medium">Orders:</span> {item.volume}/mo
        </p>
        <p className="text-xs text-stone-600">
          <span className="font-medium">Margin:</span> ₹{item.margin}
        </p>
        <p className="text-xs text-stone-600">
          <span className="font-medium">Price:</span> ₹{item.price}
        </p>
      </div>
      <span
        className="mt-2 inline-flex text-xs font-semibold rounded-full px-2 py-0.5"
        style={{ color: cfg.color, backgroundColor: cfg.color + "15" }}
      >
        {cfg.label}
      </span>
      <p className="text-xs text-stone-400 mt-1.5">Click to view details</p>
    </div>
  );
}

function CustomDot(props) {
  const { cx, cy, payload, fill, onItemClick } = props;
  if (!cx || !cy) return null;
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={9}
        fill={fill}
        fillOpacity={0.88}
        stroke="white"
        strokeWidth={2}
        style={{ cursor: "pointer" }}
        onClick={() => onItemClick && onItemClick(payload)}
      />
    </g>
  );
}

const LEGEND = [
  { key: "star",      label: "Stars — High Vol, High Margin" },
  { key: "puzzle",    label: "Puzzles — Low Vol, High Margin" },
  { key: "plowhorse", label: "Plowhorses — High Vol, Low Margin" },
  { key: "dog",       label: "Dogs — Low Vol, Low Margin" },
];

export default function MenuMatrix({ items, thresholds, onItemClick }) {
  const { volumeThreshold = 160, marginThreshold = 110 } = thresholds || {};

  const maxVol = Math.max(...items.map((i) => i.volume), 400) + 60;
  const maxMargin = Math.max(...items.map((i) => i.margin), 250) + 40;

  return (
    <div
      data-testid={DASHBOARD.menuMatrix}
      className="bg-white border border-stone-200 rounded-xl shadow-sm p-5 animate-fade-up"
      style={{ animationDelay: "150ms" }}
    >
      <div className="flex items-start justify-between mb-1">
        <div>
          <h2
            className="text-lg font-semibold text-stone-900"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Menu Optimization Matrix
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Click any item to view recipe cost breakdown
          </p>
        </div>
        <div className="flex flex-wrap gap-2 justify-end">
          {LEGEND.map((l) => (
            <span
              key={l.key}
              className="flex items-center gap-1.5 text-xs text-stone-600 bg-stone-50 rounded-full px-2.5 py-1 border border-stone-200"
            >
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: QUADRANT_CONFIG[l.key].color }}
              />
              {QUADRANT_CONFIG[l.key].label}
            </span>
          ))}
        </div>
      </div>

      <div data-testid={DASHBOARD.scatterPlot}>
        <ResponsiveContainer width="100%" height={420}>
          <ScatterChart margin={{ top: 20, right: 30, left: 10, bottom: 40 }}>
            {/* Quadrant background fills with labels */}
            <ReferenceArea
              x1={volumeThreshold} x2={maxVol}
              y1={marginThreshold} y2={maxMargin}
              fill="#10B981" fillOpacity={0.05}
              label={{ value: "★ STARS", fill: "#059669", fontSize: 10, fontWeight: 700, position: "insideTopLeft" }}
            />
            <ReferenceArea
              x1={0} x2={volumeThreshold}
              y1={marginThreshold} y2={maxMargin}
              fill="#F59E0B" fillOpacity={0.05}
              label={{ value: "? PUZZLES", fill: "#D97706", fontSize: 10, fontWeight: 700, position: "insideTopLeft" }}
            />
            <ReferenceArea
              x1={volumeThreshold} x2={maxVol}
              y1={0} y2={marginThreshold}
              fill="#3B82F6" fillOpacity={0.05}
              label={{ value: "→ PLOWHORSES", fill: "#2563EB", fontSize: 10, fontWeight: 700, position: "insideTopLeft" }}
            />
            <ReferenceArea
              x1={0} x2={volumeThreshold}
              y1={0} y2={marginThreshold}
              fill="#EF4444" fillOpacity={0.05}
              label={{ value: "✕ DOGS", fill: "#DC2626", fontSize: 10, fontWeight: 700, position: "insideTopLeft" }}
            />

            <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" strokeWidth={1} />

            <XAxis
              type="number"
              dataKey="volume"
              name="Order Volume"
              domain={[0, maxVol]}
              tick={{ fontSize: 11, fill: "#78716C" }}
              label={{
                value: "Order Volume (Units/Month)",
                position: "insideBottom",
                offset: -25,
                fontSize: 11,
                fill: "#78716C",
              }}
            />
            <YAxis
              type="number"
              dataKey="margin"
              name="Contribution Margin"
              domain={[0, maxMargin]}
              tick={{ fontSize: 11, fill: "#78716C" }}
              label={{
                value: "Contribution Margin (₹)",
                angle: -90,
                position: "insideLeft",
                offset: 15,
                fontSize: 11,
                fill: "#78716C",
              }}
            />

            {/* Dividing lines */}
            <ReferenceLine
              x={volumeThreshold}
              stroke="#CBD5E1"
              strokeDasharray="5 4"
              strokeWidth={1.5}
            />
            <ReferenceLine
              y={marginThreshold}
              stroke="#CBD5E1"
              strokeDasharray="5 4"
              strokeWidth={1.5}
            />

            <Tooltip
              cursor={{ strokeDasharray: "3 3", stroke: "#D1D5DB" }}
              content={<CustomTooltip />}
            />

            {/* All items in one Scatter, colored by quadrant */}
            <Scatter
              data={items}
              shape={(props) => (
                <CustomDot {...props} onItemClick={onItemClick} />
              )}
            >
              {items.map((item, idx) => (
                <Cell
                  key={`cell-${idx}`}
                  fill={QUADRANT_CONFIG[item.quadrant]?.color || "#9CA3AF"}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

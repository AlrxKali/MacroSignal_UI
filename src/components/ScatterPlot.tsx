import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { ScatterPoint } from "../api";

const GOLD = "#d4af37";
const SILVER = "#c0c0c0";
const GRID = "#262626";
const AXIS_TEXT = "#8a8a8a";

interface Props {
  points: ScatterPoint[];
  slope: number | null;
  intercept: number | null;
  xLabel: string;
  yLabel: string;
}

export default function ScatterPlot({ points, slope, intercept, xLabel, yLabel }: Props) {
  const xs = points.map((p) => p.x);
  const xMin = xs.length ? Math.min(...xs) : 0;
  const xMax = xs.length ? Math.max(...xs) : 0;

  // Endpoints of the OLS fit line across the observed x-range.
  const fit =
    slope != null && intercept != null
      ? [
          { x: xMin, y: slope * xMin + intercept },
          { x: xMax, y: slope * xMax + intercept },
        ]
      : null;

  return (
    <ResponsiveContainer width="100%" height={440}>
      <ScatterChart margin={{ top: 10, right: 20, bottom: 28, left: 8 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
        <XAxis
          type="number"
          dataKey="x"
          stroke={AXIS_TEXT}
          tick={{ fontSize: 12 }}
          label={{
            value: xLabel,
            position: "insideBottom",
            offset: -14,
            fill: AXIS_TEXT,
            style: { fontSize: 12 },
          }}
        />
        <YAxis
          type="number"
          dataKey="y"
          stroke={AXIS_TEXT}
          tick={{ fontSize: 12 }}
          label={{
            value: yLabel,
            angle: -90,
            position: "insideLeft",
            fill: AXIS_TEXT,
            style: { fontSize: 12, textAnchor: "middle" },
          }}
        />
        <ZAxis range={[12, 12]} />
        <ReferenceLine x={0} stroke={AXIS_TEXT} strokeDasharray="4 4" />
        <ReferenceLine y={0} stroke={AXIS_TEXT} strokeDasharray="4 4" />
        {fit && (
          <ReferenceLine
            ifOverflow="extendDomain"
            segment={fit}
            stroke={GOLD}
            strokeWidth={2}
          />
        )}
        <Tooltip
          cursor={{ stroke: AXIS_TEXT, strokeDasharray: "3 3" }}
          contentStyle={{
            background: "#141414",
            border: "1px solid #262626",
            borderRadius: 8,
            color: "#e8e8e8",
            fontSize: 13,
          }}
          formatter={(v: number, name: string) => [v.toFixed(2), name === "x" ? "Δ diff (pp)" : "FX ret (%)"]}
          labelFormatter={() => ""}
        />
        <Scatter data={points} fill={SILVER} fillOpacity={0.35} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

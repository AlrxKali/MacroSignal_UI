import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RollingCorrPoint } from "../api";
import { snapInterval } from "./shading";

const GOLD = "#d4af37";
const SILVER = "#c0c0c0";
const GRID = "#262626";
const AXIS_TEXT = "#8a8a8a";

interface Props {
  points: RollingCorrPoint[];
  overallR: number | null;
  recessions?: { start: string; end: string }[];
}

function tickFormatter(date: string): string {
  return date.slice(0, 7); // YYYY-MM
}

export default function RollingChart({ points, overallR, recessions = [] }: Props) {
  const sortedDates = points.map((p) => p.date);
  return (
    <ResponsiveContainer width="100%" height={420}>
      <LineChart data={points} margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
        {recessions.map((rec, i) => {
          const snap = snapInterval(rec.start, rec.end, sortedDates);
          if (!snap) return null;
          return (
            <ReferenceArea key={`rec-${i}`} x1={snap[0]} x2={snap[1]} fill={SILVER} fillOpacity={0.1} stroke="none" />
          );
        })}
        <XAxis
          dataKey="date"
          tickFormatter={tickFormatter}
          minTickGap={48}
          stroke={AXIS_TEXT}
          tick={{ fontSize: 12 }}
        />
        <YAxis
          domain={[-1, 1]}
          stroke={SILVER}
          tick={{ fontSize: 12 }}
          label={{
            value: "Rolling correlation (r)",
            angle: -90,
            position: "insideLeft",
            fill: SILVER,
            style: { fontSize: 12, textAnchor: "middle" },
          }}
        />
        <ReferenceLine y={0} stroke={AXIS_TEXT} />
        {overallR != null && (
          <ReferenceLine
            y={overallR}
            stroke={GOLD}
            strokeDasharray="5 4"
            label={{
              value: `overall ${overallR.toFixed(2)}`,
              fill: GOLD,
              fontSize: 11,
              position: "insideBottomRight",
            }}
          />
        )}
        <Tooltip
          contentStyle={{
            background: "#141414",
            border: "1px solid #262626",
            borderRadius: 8,
            color: "#e8e8e8",
            fontSize: 13,
          }}
          labelStyle={{ color: "#8a8a8a" }}
          formatter={(v: number) => [v?.toFixed(3), "r"]}
        />
        <Line type="monotone" dataKey="r" stroke={SILVER} dot={false} strokeWidth={2} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}

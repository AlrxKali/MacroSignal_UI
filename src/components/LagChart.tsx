import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LagPoint } from "../api";

const GOLD = "#d4af37";
const SILVER = "#c0c0c0";
const GRID = "#262626";
const AXIS_TEXT = "#8a8a8a";

interface Props {
  points: LagPoint[];
  bestLag: number | null;
  rCritical?: number | null;
}

export default function LagChart({ points, bestLag, rCritical }: Props) {
  return (
    <ResponsiveContainer width="100%" height={420}>
      <LineChart data={points} margin={{ top: 10, right: 16, bottom: 24, left: 8 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
        <XAxis
          dataKey="lag"
          type="number"
          domain={["dataMin", "dataMax"]}
          stroke={AXIS_TEXT}
          tick={{ fontSize: 12 }}
          label={{
            value: "Lag (trading days)  positive = currency move follows rate move",
            position: "insideBottom",
            offset: -12,
            fill: AXIS_TEXT,
            style: { fontSize: 12 },
          }}
        />
        <YAxis
          stroke={SILVER}
          domain={[-1, 1]}
          tick={{ fontSize: 12 }}
          label={{
            value: "Correlation (r)",
            angle: -90,
            position: "insideLeft",
            fill: SILVER,
            style: { fontSize: 12, textAnchor: "middle" },
          }}
        />
        <ReferenceLine y={0} stroke={AXIS_TEXT} />
        <ReferenceLine x={0} stroke={AXIS_TEXT} strokeDasharray="4 4" />
        {rCritical != null && (
          <>
            <ReferenceLine
              y={rCritical}
              stroke={SILVER}
              strokeDasharray="2 4"
              label={{ value: "95% noise band", fill: AXIS_TEXT, fontSize: 11, position: "insideTopRight" }}
            />
            <ReferenceLine y={-rCritical} stroke={SILVER} strokeDasharray="2 4" />
          </>
        )}
        {bestLag !== null && (
          <ReferenceLine
            x={bestLag}
            stroke={GOLD}
            strokeWidth={1.5}
            label={{ value: `peak @ ${bestLag}d`, fill: GOLD, fontSize: 12, position: "top" }}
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
          labelFormatter={(l) => `lag ${l}d`}
        />
        <Line type="monotone" dataKey="r" stroke={SILVER} dot={false} strokeWidth={2} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}

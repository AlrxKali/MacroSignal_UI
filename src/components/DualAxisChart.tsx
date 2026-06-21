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
import { snapInterval } from "./shading";

const GOLD = "#d4af37";
const SILVER = "#c0c0c0";
const GRID = "#262626";
const AXIS_TEXT = "#8a8a8a";

export interface EventMarker {
  date: string;
  country: string; // "US" -> gold, "EZ" -> silver
  changed: boolean; // actual policy move (bolder) vs no-change meeting (faint)
}

export interface DualAxisChartProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[];
  leftKey: string; // gold line, left axis
  rightKey: string; // silver line, right axis
  leftLabel: string;
  rightLabel: string;
  // Draw a reference line on the left axis (e.g. 0 for a rate differential).
  leftZeroLine?: boolean;
  events?: EventMarker[];
  recessions?: { start: string; end: string }[];
}

// Snap an event date to the nearest charted date on-or-before it (the x-axis is
// categorical, so a ReferenceLine must land on a value actually present).
function snapToData(eventDate: string, sortedDates: string[]): string | null {
  if (sortedDates.length === 0) return null;
  let best: string | null = null;
  for (const d of sortedDates) {
    if (d <= eventDate) best = d;
    else break;
  }
  return best ?? sortedDates[0];
}

function tickFormatter(date: string): string {
  return date.slice(0, 7); // YYYY-MM
}

export default function DualAxisChart({
  data,
  leftKey,
  rightKey,
  leftLabel,
  rightLabel,
  leftZeroLine = false,
  events = [],
  recessions = [],
}: DualAxisChartProps) {
  const sortedDates = data.map((d) => d.date as string);
  return (
    <ResponsiveContainer width="100%" height={420}>
      <LineChart data={data} margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
        {recessions.map((rec, i) => {
          const snap = snapInterval(rec.start, rec.end, sortedDates);
          if (!snap) return null;
          return (
            <ReferenceArea
              key={`rec-${i}`}
              yAxisId="left"
              x1={snap[0]}
              x2={snap[1]}
              fill={SILVER}
              fillOpacity={0.1}
              stroke="none"
            />
          );
        })}
        {events.map((ev, i) => {
          const x = snapToData(ev.date, sortedDates);
          if (x === null) return null;
          const color = ev.country === "US" ? GOLD : SILVER;
          return (
            <ReferenceLine
              key={`ev-${i}`}
              yAxisId="left"
              x={x}
              stroke={color}
              strokeOpacity={ev.changed ? 0.55 : 0.15}
              strokeWidth={ev.changed ? 1.5 : 1}
            />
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
          yAxisId="left"
          stroke={GOLD}
          tick={{ fontSize: 12 }}
          label={{
            value: leftLabel,
            angle: -90,
            position: "insideLeft",
            fill: GOLD,
            style: { fontSize: 12, textAnchor: "middle" },
          }}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          stroke={SILVER}
          domain={["auto", "auto"]}
          tick={{ fontSize: 12 }}
          label={{
            value: rightLabel,
            angle: 90,
            position: "insideRight",
            fill: SILVER,
            style: { fontSize: 12, textAnchor: "middle" },
          }}
        />
        {leftZeroLine && (
          <ReferenceLine
            yAxisId="left"
            y={0}
            stroke={AXIS_TEXT}
            strokeDasharray="4 4"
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
        />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey={leftKey}
          name={leftLabel}
          stroke={GOLD}
          dot={false}
          strokeWidth={2}
          connectNulls
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey={rightKey}
          name={rightLabel}
          stroke={SILVER}
          dot={false}
          strokeWidth={2}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

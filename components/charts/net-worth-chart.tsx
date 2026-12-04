"use client";

import { useMemo } from "react";
import { format } from "date-fns";
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { parseLocalDate } from "@/lib/date-utils";
import { AXIS_COLOR, BASELINE_COLOR, CATEGORICAL_PALETTE, GRID_COLOR } from "@/lib/chart-colors";

export type NetWorthPoint = {
  date: string; // YYYY-MM-DD
  label: string; // formatted for axis/tooltip
  netWorth: number | null;
  [key: string]: string | number | null;
};

/** A goal with no contribution plan — rendered as a flat horizontal line at
 * the target amount, spanning the whole chart. */
export type GoalLine = { id: number; name: string; targetAmount: number; color: string };

/** A goal with a contribution plan — rendered as its own projected
 * trajectory series. `dataKey` must match a `goal_${id}` column already
 * merged into `data` by buildNetWorthChartData. */
export type GoalSeries = { id: number; name: string; color: string };

const NET_WORTH_COLOR = CATEGORICAL_PALETTE[0];

export function NetWorthChart({
  data,
  goalLines = [],
  goalSeries = [],
  seriesName = "Net Worth",
}: {
  data: NetWorthPoint[];
  goalLines?: GoalLine[];
  goalSeries?: GoalSeries[];
  seriesName?: string;
}) {
  // Real time scale so irregular snapshot dates are spaced by actual elapsed time.
  const rows = useMemo(() => data.map((d) => ({ ...d, ts: parseLocalDate(d.date).getTime() })), [data]);
  const values = data.map((d) => d.netWorth).filter((v): v is number => v !== null);
  const crossesZero = values.length > 0 && Math.min(...values) < 0 && Math.max(...values) > 0;
  const showLegend = goalSeries.length + goalLines.length > 0;

  return (
    <ResponsiveContainer width="100%" height={380}>
      <ComposedChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID_COLOR} vertical={false} />
        <XAxis
          dataKey="ts"
          type="number"
          scale="time"
          domain={["dataMin", "dataMax"]}
          tickFormatter={(ts) => format(new Date(ts), "MMM yyyy")}
          stroke={AXIS_COLOR}
          fontSize={12}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
        />
        {/* Fit the axis to what's visible (not pinned to $0) so filters and
            date ranges rescale it. */}
        <YAxis
          domain={["auto", "auto"]}
          stroke={AXIS_COLOR}
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatCompactCurrency(Number(v))}
          width={64}
        />
        <Tooltip
          labelFormatter={(ts) => format(new Date(Number(ts)), "MMM d, yyyy")}
          formatter={(value) => formatCurrency(Number(value), 0)}
          contentStyle={{ borderRadius: 8, fontSize: 13 }}
          cursor={{ stroke: AXIS_COLOR, strokeDasharray: "3 3" }}
        />
        {showLegend && <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />}
        {crossesZero && <ReferenceLine y={0} stroke={BASELINE_COLOR} />}
        <Line
          type="monotone"
          dataKey="netWorth"
          name={seriesName}
          stroke={NET_WORTH_COLOR}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
          connectNulls
        />
        {goalSeries.map((g) => (
          <Line
            key={g.id}
            type="monotone"
            dataKey={`goal_${g.id}`}
            name={g.name}
            stroke={g.color}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            dot={false}
            activeDot={false}
            connectNulls
          />
        ))}
        {goalLines.map((g) => (
          <ReferenceLine
            key={g.id}
            y={g.targetAmount}
            ifOverflow="extendDomain"
            stroke={g.color}
            strokeDasharray="3 3"
            strokeWidth={1.5}
            label={{ value: g.name, position: "insideTopRight", fontSize: 11, fill: AXIS_COLOR }}
          />
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

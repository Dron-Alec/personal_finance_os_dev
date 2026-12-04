"use client";

import { useMemo, useState } from "react";
import { NetWorthChart, type GoalLine, type GoalSeries } from "@/components/charts/net-worth-chart";
import { buildNetWorthChartData, type GoalCurve } from "@/lib/build-net-worth-chart-data";
import { buildFilteredNetWorthSeries } from "@/lib/build-filtered-net-worth-series";
import { toDateInputValue } from "@/lib/date-utils";
import { formatCurrency, formatSignedCurrency } from "@/lib/format";
import { toggleSelection } from "@/lib/toggle-selection";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const RANGE_PRESETS: { label: string; months: number | null }[] = [
  { label: "1Y", months: 12 },
  { label: "3Y", months: 36 },
  { label: "5Y", months: 60 },
  { label: "All", months: null },
];

export type AccountOption = { id: number; name: string };
export type HistoryRow = { account_id: number; balance: number; as_of_date: string };
export type SnapshotRow = { date: string; net_worth: number };

export function NetWorthChartSection({
  accounts,
  history,
  snapshots,
  goalLines,
  goalSeries,
  goalCurves,
}: {
  accounts: AccountOption[];
  history: HistoryRow[];
  snapshots: SnapshotRow[]; // sorted ascending
  goalLines: GoalLine[];
  goalSeries: GoalSeries[];
  goalCurves: GoalCurve[];
}) {
  const [selectedAccountIds, setSelectedAccountIds] = useState<number[] | null>(null); // null = all accounts
  const [selectedGoalIds, setSelectedGoalIds] = useState<number[] | null>(null); // null = all goals shown
  const [rangeMonths, setRangeMonths] = useState<number | null>(null); // null = all time

  const allSelected = selectedAccountIds === null;
  const activeIds = selectedAccountIds ?? accounts.map((a) => a.id);

  const allGoals = useMemo(
    () => [...goalLines.map((g) => ({ id: g.id, name: g.name })), ...goalSeries.map((g) => ({ id: g.id, name: g.name }))],
    [goalLines, goalSeries],
  );
  const goalsVisible = selectedGoalIds === null;
  const activeGoalIds = selectedGoalIds ?? allGoals.map((g) => g.id);

  const filteredSeries = useMemo(() => {
    if (allSelected) return snapshots.map((s) => ({ date: s.date, value: s.net_worth }));
    return buildFilteredNetWorthSeries(activeIds, history);
  }, [allSelected, activeIds, snapshots, history]);

  const latest = filteredSeries.at(-1);

  // Goal overlays are scoped to *total* net worth — showing them against a
  // filtered subset would compare apples to oranges, so they only render
  // when every account is included. Within that, each goal can still be
  // toggled off individually (on by default).
  const chartGoalLines = allSelected ? goalLines.filter((g) => activeGoalIds.includes(g.id)) : [];
  const chartGoalSeries = allSelected ? goalSeries.filter((g) => activeGoalIds.includes(g.id)) : [];

  const rawData = useMemo(() => {
    const chartGoalCurves = allSelected ? goalCurves.filter((c) => activeGoalIds.includes(c.id)) : [];
    return buildNetWorthChartData(
      filteredSeries.map((p) => ({ date: p.date, net_worth: p.value })),
      chartGoalCurves,
    );
  }, [filteredSeries, allSelected, goalCurves, activeGoalIds]);

  const data = useMemo(() => {
    if (rangeMonths === null) return rawData;
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - rangeMonths);
    const cutoffStr = toDateInputValue(cutoff);
    return rawData.filter((r) => r.date >= cutoffStr);
  }, [rawData, rangeMonths]);

  // KPI follows the chart: change from the first to last point in the visible range.
  const inRange = data.filter((r) => r.netWorth !== null);
  const rangeStart = inRange.at(0)?.netWorth ?? null;
  const rangeEnd = inRange.at(-1)?.netWorth ?? null;
  const rangeChange = inRange.length > 1 && rangeStart !== null && rangeEnd !== null ? rangeEnd - rangeStart : null;
  const rangePct = rangeChange !== null && rangeStart ? (rangeChange / Math.abs(rangeStart)) * 100 : null;
  const rangeLabel = RANGE_PRESETS.find((r) => r.months === rangeMonths)?.label ?? "All";

  // Collapsing back to "all" (null) keeps the line driven by the accurate
  // nw_snapshots total, not a recomputed sum.
  function toggleAccount(id: number) {
    setSelectedAccountIds((prevIds) => toggleSelection(prevIds, id, accounts.map((a) => a.id)));
  }

  function toggleGoal(id: number) {
    setSelectedGoalIds((prevIds) => toggleSelection(prevIds, id, allGoals.map((g) => g.id)));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>{allSelected ? "Current Net Worth" : "Selected Accounts Total"}</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(latest?.value ?? 0, 0)}</CardTitle>
          </CardHeader>
        </Card>
        {rangeChange !== null && (
          <Card>
            <CardHeader>
              <CardDescription>Change ({rangeLabel === "All" ? "all time" : `last ${rangeLabel}`})</CardDescription>
              <CardTitle className="text-2xl">
                {formatSignedCurrency(rangeChange, 0)}
                {rangePct !== null && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {rangePct >= 0 ? "+" : ""}
                    {rangePct.toFixed(1)}%
                  </span>
                )}
              </CardTitle>
            </CardHeader>
          </Card>
        )}
      </div>

      <Card data-tour="nw-chart">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Net Worth Over Time</CardTitle>
            <CardDescription>Filter by date range or by which accounts count toward the line.</CardDescription>
          </div>
          <div className="flex gap-1">
            {RANGE_PRESETS.map((r) => (
              <Button
                key={r.label}
                type="button"
                size="sm"
                variant={rangeMonths === r.months ? "secondary" : "outline"}
                onClick={() => setRangeMonths(r.months)}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {accounts.length > 0 && (
            <FilterRow label="Accounts">
              <Chip selected={allSelected} onClick={() => setSelectedAccountIds(null)}>
                All
              </Chip>
              {accounts.map((a) => (
                <Chip key={a.id} selected={!allSelected && activeIds.includes(a.id)} onClick={() => toggleAccount(a.id)}>
                  {a.name}
                </Chip>
              ))}
            </FilterRow>
          )}
          {allGoals.length > 0 && (
            <FilterRow label="Goals">
              {allSelected ? (
                <>
                  <Chip selected={goalsVisible} onClick={() => setSelectedGoalIds(null)}>
                    All
                  </Chip>
                  {allGoals.map((g) => (
                    <Chip
                      key={g.id}
                      selected={!goalsVisible && activeGoalIds.includes(g.id)}
                      onClick={() => toggleGoal(g.id)}
                    >
                      {g.name}
                    </Chip>
                  ))}
                </>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Goals compare against total net worth. Select All accounts to show them.
                </span>
              )}
            </FilterRow>
          )}
          <NetWorthChart
            data={data}
            goalLines={chartGoalLines}
            goalSeries={chartGoalSeries}
            seriesName={allSelected ? "Net Worth" : "Selected Accounts"}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-16 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button type="button" size="xs" variant={selected ? "default" : "outline"} aria-pressed={selected} onClick={onClick}>
      {selected && <Check />}
      {children}
    </Button>
  );
}

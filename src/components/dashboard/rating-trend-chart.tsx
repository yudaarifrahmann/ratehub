"use client";

import { useSyncExternalStore } from "react";
import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRatingScore } from "@/lib/format/date";
import type { RatingTrendPoint } from "@/lib/supabase/types";

interface RatingTrendChartProps {
  data: RatingTrendPoint[];
  hasAnyRatings: boolean;
}

const emptySubscribe = () => () => {};

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: RatingTrendPoint }>;
}

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-sm">
      <p className="font-medium text-foreground">{point.fullDate}</p>
      <p className="mt-1 tabular-nums text-muted-foreground">
        Jumlah rating:{" "}
        <span className="font-medium text-foreground">{point.count}</span>
      </p>
      {point.averageRating !== null ? (
        <p className="tabular-nums text-muted-foreground">
          Rata-rata:{" "}
          <span className="font-medium text-foreground">
            {formatRatingScore(point.averageRating)}
          </span>
        </p>
      ) : null}
    </div>
  );
}

export function RatingTrendChart({
  data,
  hasAnyRatings,
}: RatingTrendChartProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <Card className="h-full">
      <CardHeader className="space-y-1">
        <CardTitle className="text-base font-medium">
          Tren Rating 14 Hari Terakhir
        </CardTitle>
        <CardDescription className="text-xs">
          Jumlah rating harian yang diterima berdasarkan zona waktu Asia/Jakarta.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {!hasAnyRatings ? (
          <EmptyState
            icon={BarChart3}
            title="Belum ada data tren rating"
            description="Grafik tren harian akan muncul secara otomatis setelah ada data rating yang tersimpan."
            className="h-64"
          />
        ) : !isClient ? (
          <Skeleton className="h-64 w-full rounded-lg" />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={16}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                  content={<ChartTooltip />}
                />
                <Bar
                  dataKey="count"
                  fill="var(--foreground)"
                  fillOpacity={0.85}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

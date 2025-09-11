"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { format } from "date-fns";
import { ReactNode, useMemo } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { ChartConfig } from "../../ui/chart";
import {
 ChartContainer,
 ChartTooltip,
 ChartTooltipContent,
} from "../../ui/chart";

/**
 * Same props you already use everywhere.
 */
export default function Chart({
 chartData,
 chartConfig,
 dataKeys,
 valueFormatter,
 dateFormatter,
}: {
 chartData: unknown[];
 chartConfig: ChartConfig;
 dataKeys: { key: string }[]; // unchanged
 valueFormatter?: (value: string | number) => ReactNode; // unchanged
 dateFormatter?: (value: string | number) => string; // unchanged
}) {
 const isMobile = useIsMobile();

 // Convert any input to Date safely for formatters
 const toDate = (v: unknown) =>
  v instanceof Date ? v : new Date(v as Date | string);

 // Decide which series should use the right axis (money/amount-like)
 const isAmountKey = (k: string) => {
  const lower = k.toLowerCase();
  return (
   lower.endsWith(".totalamount") ||
   lower.includes("amount") ||
   k === "totalSales" ||
   k === "totalProfit"
  );
 };

 // Create gradient meta per series. We don’t rely on CSS vars for colors,
 // so keys with dots work fine. Tooltip/labels still use chartConfig.
 const seriesMeta = useMemo(
  () =>
   dataKeys.map(({ key }) => {
    const color = chartConfig?.[key]?.color ?? "hsl(var(--chart-1))"; // fallback to chart-1 if not provided
    const id = `fill-${key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
    const axis = isAmountKey(key) ? "right" : "left";
    return { key, color, id, axis };
   }),
  [dataKeys, chartConfig]
 );

 const hasRightAxis = seriesMeta.some((s) => s.axis === "right");

 return (
  // Pass ORIGINAL config so ChartTooltipContent/Legend can map keys → labels.
  <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
   <AreaChart data={chartData}>
    {/* Per-series gradients like the shadcn example */}
    <defs>
     {seriesMeta.map(({ id, color }) => (
      <linearGradient id={id} key={id} x1="0" y1="0" x2="0" y2="1">
       <stop offset="5%" stopColor={color} stopOpacity={0.8} />
       <stop offset="95%" stopColor={color} stopOpacity={0.1} />
      </linearGradient>
     ))}
    </defs>

    <CartesianGrid vertical={true} />

    <XAxis
     dataKey="date"
     tickLine={false}
     axisLine={false}
     tickMargin={8}
     minTickGap={32}
     // keep your dateFormatter contract intact
     tickFormatter={(value) =>
      dateFormatter ? dateFormatter(value) : format(toDate(value), "MMM dd")
     }
    />

    {/* Dual Y axes so counts don’t get flattened by big currency amounts */}
    <YAxis
     yAxisId="left"
     hide
     width={10} // keep the same gutter as before
    />
    {hasRightAxis && (
     <YAxis
      yAxisId="right"
      orientation="right"
      hide
      width={10} // keep the same gutter as before
     />
    )}

    {/* Keep your tooltip API exactly the same */}
    <ChartTooltip
     cursor={false}
     // keep defaultIndex behavior you had before
     defaultIndex={isMobile ? -1 : 10}
     content={
      <ChartTooltipContent
       labelFormatter={(value) =>
        dateFormatter ? dateFormatter(value) : format(toDate(value), "MMM dd")
       }
       valueFormatter={valueFormatter}
       indicator="dot"
      />
     }
    />

    {/* Render areas with their own gradient + stroke colors */}
    {seriesMeta.map(({ key, id, color, axis }) => (
     <Area
      key={key}
      dataKey={key}
      yAxisId={axis}
      type="natural"
      fill={`url(#${id})`}
      stroke={color}
      strokeWidth={2}
      dot={false}
      activeDot={{ r: 3 }}
      stackId="a"
     />
    ))}
   </AreaChart>
  </ChartContainer>
 );
}

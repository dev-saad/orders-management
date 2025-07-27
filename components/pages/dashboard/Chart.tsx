"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import {
 ChartContainer,
 ChartTooltip,
 ChartTooltipContent,
} from "../../ui/chart";

import { format } from "date-fns";
import { ReactNode } from "react";
import type { ChartConfig } from "../../ui/chart";

const Chart = ({
 chartData,
 chartConfig,
 dataKeys,
 valueFormatter,
 dateFormatter,
}: {
 chartData: unknown[];
 chartConfig: ChartConfig;
 dataKeys: { key: string }[];
 valueFormatter?: (value: string | number) => ReactNode;
 dateFormatter?: (value: string | number) => string;
}) => {
 const isMobile = useIsMobile();
 return (
  <ChartContainer config={chartConfig}>
   <AreaChart
    accessibilityLayer
    data={chartData}
    margin={{
     left: 5,
     right: 5,
     top: 5,
    }}>
    <CartesianGrid vertical={false} />
    <XAxis
     dataKey="date"
     tickLine={false}
     axisLine={false}
     tickMargin={8}
     minTickGap={32}
     tickFormatter={(value) => {
      if (dateFormatter) {
       // Ensure dateFormatter returns a string
       return dateFormatter(value) ?? "";
      } else {
       // Ensure format always returns a string
       return format(value, "MMM dd");
      }
     }}
    />
    <ChartTooltip
     cursor={true}
     defaultIndex={isMobile ? -1 : 10}
     content={
      <ChartTooltipContent
       labelFormatter={(value) => {
        return format(value, "MMM dd");
       }}
       valueFormatter={valueFormatter}
       indicator="dashed"
      />
     }
    />
    {dataKeys.map(({ key }) => (
     <Area
      dataKey={key}
      type="natural"
      fill="var(--color-desktop)"
      fillOpacity={0.4}
      stroke="var(--color-desktop)"
      key={key}
     />
    ))}
   </AreaChart>
  </ChartContainer>
 );
};

export default Chart;

import Chart from "@/components/global/Chart";
import LoadingOverlay from "@/components/global/LoadingOverlay";
import NumberFlowPrice from "@/components/global/NumberFlowPrice";
import H3 from "@/components/global/typography/H3";
import {
 Card,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from "@/components/ui/card";
import { ChartConfig } from "@/components/ui/chart";
import { OverviewCard } from "@/lib/chartData";
import { makeSmartDateFormatter } from "@/lib/utils";
import NumberFlow from "@number-flow/react";
import { DateRange } from "react-day-picker";

const ChartCard = ({
 data,
 chartConfig,
 dateRange,
 name,
}: {
 data: OverviewCard;
 chartConfig: ChartConfig;
 dateRange: DateRange;
 name: string;
}) => {
 return (
  <Card key={data.id} className="">
   <CardHeader>
    <CardDescription>{data.title}</CardDescription>
    <CardTitle>
     <H3>
      {data.id === "total-profit" ? (
       <NumberFlowPrice value={data.stat} />
      ) : (
       <NumberFlow value={data.stat} />
      )}
     </H3>
    </CardTitle>
    {"sub" in data && data.sub ? (
     <CardDescription className="text-primary text-base">
      {data.sub.label}:{" "}
      <span className="font-bold">
       <NumberFlowPrice value={data.sub.value} />
      </span>
     </CardDescription>
    ) : null}
   </CardHeader>
   <LoadingOverlay name={name} className="mt-auto">
    <CardContent className="px-4 min-h-[270px] h-[38vh]">
     <Chart
      chartConfig={chartConfig}
      chartData={data.chartData}
      dataKeys={[...data.dataKeys]}
      dateFormatter={makeSmartDateFormatter(dateRange)}
      className="h-full"
     />
    </CardContent>
   </LoadingOverlay>
  </Card>
 );
};

export default ChartCard;

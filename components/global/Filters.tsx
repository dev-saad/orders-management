"use client";

import { useQueryState } from "@/hooks/useQueryState";
import { cn } from "@/lib/utils";
import { SearchIcon } from "lucide-react";
import { ReactNode } from "react";
import { DateRange } from "react-day-picker";
import InputWithLabel from "./InputWithLabel";

const Filters = ({
 children,
 className,
 searchPlaceholder,
}: {
 children?: ReactNode;
 className?: string;
 searchPlaceholder?: string;
}) => {
 const [dateRange, setDateRange] = useQueryState<DateRange | undefined>(
  "dateRange",
  {
   debounce: 100,
  }
 );
 const [searchTerm, setSearchTerm] = useQueryState<string>("search", {
  defaultValue: "",
  debounce: 300,
 });

 // useEffect(() => {
 //  const date = searchParams.get("dateRange");
 //  if (date) {
 //   const parsedDate = JSON.parse(date);
 //   setDateRange({
 //    from: parsedDate[0],
 //    to: parsedDate[1],
 //   });
 //  }
 // }, [searchParams]);

 // useEffect(() => {
 //  if (dateRange && dateRange.from && dateRange.to) {
 //   router.push(
 //    buildHref(
 //     "dateRange",
 //     `["${format(
 //      startOfDay(dateRange.from),
 //      "MM/dd/yyyy HH:mm:ss"
 //     )}", "${format(endOfDay(dateRange.to), "MM/dd/yyyy HH:mm:ss")}"]`
 //    ),
 //    {
 //     scroll: false,
 //    }
 //   );
 //  } else {
 //   router.push(buildHref("dateRange", ""), {
 //    scroll: false,
 //   });
 //  }
 // }, [dateRange, buildHref, router]);

 return (
  <div
   className={cn("flex flex-col items-center @md:flex-row gap-2", className)}>
   <InputWithLabel
    type="date"
    id="orderDateRange"
    numberOfMonth={2}
    setDate={setDateRange}
    date={dateRange}
    dateType="range"
    mainClass="w-full @md:w-fit"
    placeholder="Filter by date"
   />
   <InputWithLabel
    id="searchOrders"
    Icon={SearchIcon}
    value={searchTerm}
    defaultValue={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder={searchPlaceholder || "Search"}
   />
   {children}
  </div>
 );
};

export default Filters;

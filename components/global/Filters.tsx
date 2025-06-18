"use client";

import { useBuildHref } from "@/hooks/useBuildHref";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import {
 endOfDay,
 endOfToday,
 format,
 startOfDay,
 startOfToday,
} from "date-fns";
import { SearchIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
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
 const router = useRouter();
 const buildHref = useBuildHref();
 const searchParams = useSearchParams();
 const [dateRange, setDateRange] = useState<DateRange | undefined>({
  from: startOfToday(),
  to: endOfToday(),
 });
 const [searchTerm, setSearchTerm] = useState("");
 const debounceInput = useDebounce(searchTerm);

 useEffect(() => {
  setSearchTerm(searchParams.get("search") || "");
 }, []);

 useEffect(() => {
  router.push(buildHref("search", debounceInput), {
   scroll: false,
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [debounceInput]);

 useEffect(() => {
  if (dateRange && dateRange.from && dateRange.to) {
   router.push(
    buildHref(
     "dateRange",
     `["${format(
      startOfDay(dateRange.from),
      "MM/dd/yyyy HH:mm:ss"
     )}", "${format(endOfDay(dateRange.to), "MM/dd/yyyy HH:mm:ss")}"]`
    ),
    {
     scroll: false,
    }
   );
  }
 }, [dateRange]);

 return (
  <div
   className={cn("flex flex-col items-center sm:flex-row gap-2", className)}>
   <InputWithLabel
    type="date"
    id="orderDateRange"
    numberOfMonth={2}
    setDate={setDateRange}
    date={dateRange}
    dateType="range"
    mainClass="w-full sm:w-fit"
   />
   <InputWithLabel
    id="searchOrders"
    Icon={SearchIcon}
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder={searchPlaceholder || "Search"}
   />
   {children}
  </div>
 );
};

export default Filters;

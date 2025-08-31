"use client";

import { useQueryState } from "@/hooks/useQueryState";
import { cn } from "@/lib/utils";
import { FilterIcon, SearchIcon } from "lucide-react";
import { ReactNode } from "react";
import { DateRange } from "react-day-picker";
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Separator } from "../ui/separator";
import InputWithLabel from "./InputWithLabel";

export type FilterOption = {
 label: string;
 value: string;
 disabled?: boolean;
};

/** Select (single/multi), Radio (single), Checkbox (multi) */
export type SelectFilter = {
 kind: "select";
 /** querystring key (must be unique) */
 name: string;
 options: FilterOption[];
 /** multi-select if true; single-select if false/omitted */
 multiple?: boolean;
 /** optional label to show in UI */
 label?: string;
};

export type RadioFilter = {
 kind: "radio";
 name: string;
 options: FilterOption[];
 label?: string;
};

export type CheckboxFilter = {
 kind: "checkbox";
 name: string;
 options: FilterOption[];
 label?: string;
};

export type FilterDef = SelectFilter | RadioFilter | CheckboxFilter;

/** Values shape we expose via onChange + keep in URL */
export type SelectedFilters = Record<string, string | string[]>;

/** Component props */
type FiltersProps = {
 children?: ReactNode;
 className?: string;
 searchPlaceholder?: string;
 filters?: {
  /** show date range picker */
  date?: boolean;
  /** dynamic filter groups */
  groups?: FilterDef[];
 };
 /** notify parent whenever any filter value changes */
 onChangeSelected?: (selected: SelectedFilters) => void;
};

const Filters = ({
 children,
 className,
 searchPlaceholder,
 filters,
}: FiltersProps) => {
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

 return (
  <div
   className={cn("flex flex-col items-center @md:flex-row gap-2", className)}>
   {(!!filters?.groups?.length || filters?.date) && (
    <Popover>
     <PopoverTrigger asChild>
      <Button variant="outline">
       Filters <FilterIcon />
      </Button>
     </PopoverTrigger>
     <PopoverContent className="min-w-[200px] flex flex-col gap-3">
      {filters?.date && (
       <>
        <InputWithLabel
         type="date"
         label="Date"
         id="orderDateRange"
         numberOfMonth={2}
         setDate={setDateRange}
         date={dateRange}
         dateType="range"
         mainClass="w-full @md:w-fit"
         placeholder="Filter by date"
        />
        <Separator />
       </>
      )}
      {filters?.groups?.map((filter) => {
       switch (filter.kind) {
        case "select": {
         return (
          <>
           <InputWithLabel
            type="select"
            label={filter.label}
            id={`filter-${filter.name}`}
            className="border-0 px-0 shadow-none !ring-0 dark:bg-transparent"
            placeholder="Filter by"
            insiderLabel={filter.label ?? "Filter"}
            btnSize="sm"
            key={`filter-${filter.name}`}
            side="right"
            // If you want to wire URL param by each group's name:
            updateParam={{ paramName: filter.name }}
            options={filter.options}
           />
           <Separator className="last:hidden" />
          </>
         );
        }
       }
      })}
     </PopoverContent>
    </Popover>
   )}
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

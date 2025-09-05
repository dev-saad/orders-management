"use client";

import { useQueryState } from "@/hooks/useQueryState";
import { cn } from "@/lib/utils";
import { FilterIcon, Loader2, SearchIcon } from "lucide-react";
import { Fragment, ReactNode, useTransition } from "react";
import { DateRange } from "react-day-picker";
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Separator } from "../ui/separator";
import InputWithLabel from "./InputWithLabel";

export type FilterOption = { label: string; value: string; disabled?: boolean };
export type SelectFilter = {
 kind: "select";
 name: string;
 options: FilterOption[];
 multiple?: boolean;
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
export type SelectedFilters = Record<string, string | string[]>;

type FiltersProps = {
 children?: ReactNode;
 className?: string;
 searchPlaceholder?: string;
 filters?: { date?: boolean; groups?: FilterDef[] };
 onChangeSelected?: (selected: SelectedFilters) => void;
};

const Filters = ({
 children,
 className,
 searchPlaceholder,
 filters,
}: FiltersProps) => {
 const [isPending, startTransition] = useTransition();

 const [dateRange, setDateRange] = useQueryState<DateRange | undefined>(
  "dateRange",
  { debounce: 100 }
 );
 const [searchTerm, setSearchTerm] = useQueryState<string>("search", {
  defaultValue: "",
  debounce: 300,
 });

 return (
  <div className={cn("flex items-center gap-2", className)}>
   <InputWithLabel
    id="search"
    Icon={SearchIcon}
    value={searchTerm}
    defaultValue={searchTerm}
    onChange={(e) => {
     const val = e.target.value;
     startTransition(() => setSearchTerm(val)); // ⬅ shows spinner while page re-renders
    }}
    placeholder={searchPlaceholder || "Search"}
    disabled={isPending}
   />

   {(!!filters?.groups?.length || filters?.date) && (
    <Popover>
     <PopoverTrigger asChild>
      <Button variant="outline" aria-busy={isPending} disabled={isPending}>
       {isPending ? <Loader2 className="animate-spin" /> : <FilterIcon />}
       <span className="hidden sm:block">
        {isPending ? "Loading…" : "Filters"}
       </span>
      </Button>
     </PopoverTrigger>
     <PopoverContent className="flex flex-col gap-3" align="end">
      {filters?.date && (
       <>
        <InputWithLabel
         type="date"
         label="Date"
         id="orderDateRange"
         numberOfMonth={2}
         setDate={(v) => startTransition(() => setDateRange(v))}
         date={dateRange}
         dateType="range"
         mainClass="w-full @md:w-fit"
         placeholder="Filter by date"
         disabled={isPending}
        />
        <Separator />
       </>
      )}

      {filters?.groups?.map((filter, idx) => {
       switch (filter.kind) {
        case "select":
         return (
          <Fragment key={`filter-group-${filter.name}-${idx}`}>
           <InputWithLabel
            type="select"
            label={filter.label}
            id={`filter-${filter.name}`}
            placeholder="Filter by"
            insiderLabel={filter.label ?? "Filter"}
            btnSize="sm"
            updateParam={{ paramName: filter.name }}
            options={filter.options}
            disabled={isPending}
            // If InputWithLabel has an onChange/callback, wrap it with startTransition too
           />
           <Separator className="last:hidden" />
          </Fragment>
         );
        default:
         return null;
       }
      })}
     </PopoverContent>
    </Popover>
   )}

   {children}
  </div>
 );
};

export default Filters;

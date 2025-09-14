// components/global/InputWithLabel.tsx
"use client";

import { useBuildHref } from "@/hooks/useBuildHref";
import { useLoading } from "@/lib/loading";
import { dateRanges } from "@/lib/options";
import { cn } from "@/lib/utils";
import { endOfDay, format, startOfDay } from "date-fns";
import {
 CalendarIcon,
 Loader2,
 LucideIcon,
 MinusIcon,
 PlusIcon,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import {
 FC,
 InputHTMLAttributes,
 useCallback,
 useEffect,
 useMemo,
 useRef,
 useTransition,
} from "react";
import { DateRange } from "react-day-picker";
import { ControllerRenderProps } from "react-hook-form";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Calendar } from "../ui/calendar";
import { Card, CardContent, CardFooter } from "../ui/card";
import { Checkbox } from "../ui/checkbox";
import { FormControl, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { PhoneInput } from "../ui/inputPhone";
import { Label } from "../ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { RadioGroupItem } from "../ui/radio-group";
import {
 Select,
 SelectContent,
 SelectGroup,
 SelectItem,
 SelectLabel,
 SelectTrigger,
 SelectValue,
} from "../ui/select";
import { Separator } from "../ui/separator";
import { Textarea } from "../ui/textarea";

// ✅ use your local ISO helpers so we never leak Z/UTC when writing to URL
import { rangeToLocalISO } from "@/lib/isoLocal";

/** Safe JSON.parse */
function safeParse<T>(val: string | null): T | null {
 if (!val) return null;
 try {
  return JSON.parse(val) as T;
 } catch {
  return null;
 }
}

/** Read {from,to} (strings) from URL and return real Date objects */
function readUrlDateRange(
 searchParams: URLSearchParams,
 param?: string
): DateRange | undefined {
 if (!param) return undefined;
 const parsed = safeParse<{ from?: string; to?: string }>(
  searchParams.get(param)
 );
 if (!parsed) return undefined;

 const from = parsed.from ? new Date(parsed.from) : undefined;
 const to = parsed.to ? new Date(parsed.to) : undefined;
 if ((from && Number.isNaN(+from)) || (to && Number.isNaN(+to)))
  return undefined;

 return { from, to };
}

/** Helper: stringify a DateRange to local-offset ISO JSON (stable for compare) */
function stringifyLocal(range?: DateRange): string {
 if (!range) return "";
 return JSON.stringify(rangeToLocalISO(range));
}

interface InputWithLabelProps extends InputHTMLAttributes<HTMLInputElement> {
 label?: string;
 id: string;
 mainClass?: string;
 Icon?: LucideIcon;
 className?: string;
 formType?: "form" | "default";
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 field?: ControllerRenderProps<any, string>;
 numberOfMonth?: number;
 date?: DateRange | undefined;
 setDate?: (date: DateRange | undefined) => void;
 dateType?: "single" | "range" | "multiple";
 options?: {
  label: string;
  value: string;
  color?: string;
  disabled?: boolean;
  disabledText?: string;
 }[];
 optionStyle?: "badge";
 value?: string | number;
 setValue?: (value?: string) => void;
 btnSize?: "default" | "sm" | undefined;
 required?: boolean;
 onSelectChange?: (val: string) => void;
 updateParam?: { paramName: string };
 insiderLabel?: string;
 onCheckedChange?: (checked: string | boolean) => void;
 numberButtons?: boolean;
 unselectable?: "on" | "off" | undefined;
 side?: "bottom" | "left" | "right" | "top";

 /** Loader options */
 channel?: string; // which channel to toggle (e.g., "overview")
 pushOnChange?: boolean; // for text/number inputs: push query as you type
 debounceMs?: number; // debounce for pushOnChange
}

const InputWithLabel: FC<InputWithLabelProps> = ({
 label,
 id,
 type = "text",
 placeholder,
 mainClass,
 className,
 Icon,
 formType = "default",
 field,
 numberOfMonth,
 date,
 setDate,
 options,
 optionStyle,
 setValue,
 value,
 btnSize,
 required,
 onSelectChange,
 updateParam,
 insiderLabel,
 onCheckedChange,
 numberButtons,
 side,
 channel,
 pushOnChange = false,
 debounceMs = 350,
 ...inputProps
}) => {
 const buildHref = useBuildHref();
 const router = useRouter();
 const searchParams = useSearchParams();
 const isForm = formType === "form" || !!field;
 const Item = isForm ? FormItem : "div";
 const FLabel = isForm ? FormLabel : Label;
 const Control = isForm ? FormControl : "div";

 const { begin, end } = useLoading();
 const [isPending, startTransition] = useTransition();

 // counter so every begin gets an end
 const pendingNavCountRef = useRef(0);
 const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

 // stop the channel when the transition settles after we initiated one
 useEffect(() => {
  if (!channel) return;
  if (!isPending && pendingNavCountRef.current > 0) {
   while (pendingNavCountRef.current > 0) {
    end(channel);
    pendingNavCountRef.current -= 1;
   }
  }
 }, [channel, end, isPending]);

 /** Push/replace URL and toggle the channel */
 const navWithLoader = useCallback(
  (href: string) => {
   if (!href) return;
   if (channel) {
    begin(channel);
    pendingNavCountRef.current += 1; // count this start
   }
   startTransition(() => {
    router.replace(href, { scroll: false });
   });
  },
  [begin, channel, router]
 );

 const debouncedNav = useCallback(
  (href: string) => {
   if (!href) return;
   if (debounceRef.current) clearTimeout(debounceRef.current);
   debounceRef.current = setTimeout(() => navWithLoader(href), debounceMs);
  },
  [debounceMs, navWithLoader]
 );

 /** Small inline spinner */
 const InlineSpinner = useMemo(
  () =>
   function InlineSpinnerCmp({ className: extra }: { className?: string }) {
    return (
     <Loader2
      aria-hidden="true"
      className={cn(
       "absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground",
       extra
      )}
     />
    );
   },
  []
 );

 // === Resolve date range from URL when updateParam exists (string → Date) ===
 const urlDateRange = updateParam?.paramName
  ? readUrlDateRange(searchParams, updateParam.paramName)
  : undefined;

 // Pick source of truth for selected range (no UTC coercion here)
 const effectiveDateRange: DateRange | undefined =
  urlDateRange || date || (field?.value as unknown as DateRange | undefined);

 // For quick-button active state:
 // 1) prefer the value currently in the URL
 // 2) if missing, fall back to the provided `date` prop
 const activeRaw =
  (updateParam?.paramName
   ? searchParams.get(updateParam.paramName) ?? ""
   : "") || stringifyLocal(date);

 return (
  <Item
   className={cn(
    "grid w-full items-center gap-2.5 relative h-fit",
    (type === "checkbox" || type === "radio") &&
     "flex flex-row-reverse justify-end",
    mainClass
   )}>
   {!!label && (
    <FLabel
     htmlFor={id}
     className={cn(
      type === "checkbox" && "font-normal",
      type === "checkbox" && "mb-1",
      inputProps.disabled && "opacity-50",
      "w-fit gap-1"
     )}>
     {label}
     {required && <span className="text-red-500">*</span>}
    </FLabel>
   )}

   <div className="relative">
    {type === "textarea" ? (
     <Control>
      <Textarea placeholder={placeholder} {...field} />
     </Control>
    ) : type === "checkbox" ? (
     <Control>
      <Checkbox
       className="cursor-pointer"
       id={id}
       checked={field ? field.value : inputProps.checked}
       onCheckedChange={(checked) => {
        field?.onChange(checked);
        onCheckedChange?.(checked);
       }}
       {...field}
      />
     </Control>
    ) : type === "radio" ? (
     <Control>
      <RadioGroupItem value={field?.value} {...field} />
     </Control>
    ) : type === "tel" ? (
     <Control>
      <PhoneInput defaultCountry="BD" placeholder={placeholder} {...field} />
     </Control>
    ) : type === "date" ? (
     <Popover>
      <PopoverTrigger asChild>
       <Control>
        <Button
         className={cn(
          "w-full pl-3 text-left font-normal text-foreground relative justify-between",
          !effectiveDateRange && "text-muted-foreground",
          isPending && channel && "pr-8"
         )}
         variant="outline"
         disabled={isPending && !!channel}>
         {effectiveDateRange ? (
          `${
           effectiveDateRange.from ? format(effectiveDateRange.from, "PP") : ""
          }${
           effectiveDateRange.to
            ? ` - ${format(effectiveDateRange.to, "PP")}`
            : ""
          }`
         ) : (
          <span>{placeholder || "Pick a date"}</span>
         )}
         {isPending && channel ? (
          <InlineSpinner />
         ) : (
          <CalendarIcon className="h-4 w-4 opacity-50" />
         )}
        </Button>
       </Control>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" side={side} asChild>
       <Card className="py-4">
        <CardContent>
         <Calendar
          mode="range"
          defaultMonth={effectiveDateRange?.from ?? effectiveDateRange?.to}
          selected={effectiveDateRange}
          onSelect={(range?: DateRange) => {
           const normalized: DateRange | undefined = range
            ? {
               from: range.from ? startOfDay(range.from) : undefined,
               to: range.to ? endOfDay(range.to) : undefined,
              }
            : undefined;

           (setDate ?? field?.onChange)?.(normalized);

           if (updateParam) {
            // 🚫 Never write Z — always local-offset ISO
            const payload =
             normalized && normalized.from && normalized.to
              ? JSON.stringify(rangeToLocalISO(normalized))
              : "";
            const href = buildHref(updateParam.paramName, payload);
            navWithLoader(href);
           }
          }}
          captionLayout="dropdown"
          numberOfMonths={numberOfMonth}
          className="p-0"
          disabled={(d) => d > new Date() || d < new Date("1900-01-01")}
         />
        </CardContent>
        <Separator />
        <CardFooter>
         <div className="max-w-[220px] md:max-w-[450px] w-full flex flex-wrap gap-3">
          {dateRanges.map((preset, index) => {
           const presetISO = stringifyLocal(preset.value as DateRange);
           const isActive = activeRaw === presetISO;

           return (
            <Button
             key={index}
             variant="outline"
             size="sm"
             className={cn(isActive && "ring-2")}
             disabled={isPending && !!channel}
             onClick={() => {
              const next = isActive ? undefined : (preset.value as DateRange);
              if (setDate) {
               setDate(
                next
                 ? {
                    from: next.from ? startOfDay(next.from) : undefined,
                    to: next.to ? endOfDay(next.to) : undefined,
                   }
                 : undefined
               );
              }

              if (updateParam) {
               const payload = next ? stringifyLocal(next) : "";
               const href = buildHref(updateParam.paramName, payload);
               navWithLoader(href);
              }
             }}>
             {preset.label}
            </Button>
           );
          })}
         </div>
        </CardFooter>
       </Card>
      </PopoverContent>
     </Popover>
    ) : type === "select" ? (
     <Select
      onValueChange={(val) => {
       field?.onChange(val);
       setValue?.(val);
       onSelectChange?.(val);

       if (updateParam) {
        // If someone sends a DateRange JSON through a select, still write local ISO
        const maybeRange = safeParse<{
         from?: string | Date;
         to?: string | Date;
        }>(val);
        const valueToPush =
         maybeRange && ("from" in maybeRange || "to" in maybeRange)
          ? stringifyLocal({
             from: maybeRange.from ? new Date(maybeRange.from) : undefined,
             to: maybeRange.to ? new Date(maybeRange.to) : undefined,
            })
          : val === "all"
          ? ""
          : val;

        const href = buildHref(updateParam.paramName, valueToPush);
        navWithLoader(href);
       }
      }}
      defaultValue={(inputProps.defaultValue as string) || ""}
      value={
       updateParam
        ? searchParams.get(updateParam.paramName) || ""
        : field
        ? (field?.value as string)
        : (value as string | undefined)
      }>
      <Control>
       <SelectTrigger
        id={id}
        className={cn(
         "w-full relative",
         className,
         isPending && channel && "pr-8"
        )}
        size={btnSize || "default"}
        disabled={isPending && !!channel}>
        <SelectValue placeholder={placeholder} />
        {isPending && channel && (
         <span className="pointer-events-none">
          <InlineSpinner />
         </span>
        )}
       </SelectTrigger>
      </Control>
      <SelectContent side={side}>
       <SelectGroup>
        {insiderLabel && <SelectLabel>{insiderLabel}</SelectLabel>}
        {options?.map(({ label, value, color, disabled, disabledText }) => (
         <SelectItem
          className="w-full"
          key={value}
          value={value}
          disabled={disabled}>
          {optionStyle === "badge" ? (
           <Badge className={cn(color)}>{label}</Badge>
          ) : (
           <div className="w-full flex justify-between items-center gap-2">
            <span>{label}</span>
            {disabled && disabledText && (
             <span className="text-muted-foreground">{disabledText}</span>
            )}
           </div>
          )}
         </SelectItem>
        ))}
       </SelectGroup>
      </SelectContent>
     </Select>
    ) : (
     <Control>
      <div className="relative">
       {type === "number" && numberButtons && (
        <Button
         variant="ghost"
         size="icon"
         className="absolute right-0"
         type="button"
         onClick={() => field?.onChange((Number(field?.value) || 0) + 1)}>
         <PlusIcon />
        </Button>
       )}
       <Input
        type={type}
        min={inputProps.min || 0}
        id={id}
        placeholder={placeholder || ""}
        className={cn(
         !!Icon && "pr-7!",
         className,
         type === "number" && numberButtons && "pl-9 pr-9 text-center",
         inputProps.readOnly &&
          "border-none ring-0 outline-0 shadow-none focus-visible:ring-0",
         isPending && channel && "pr-9"
        )}
        // keep input editable while loading
        disabled={inputProps.disabled}
        {...field}
        {...inputProps}
        onChange={(e) => {
         if (field)
          field.onChange(type === "number" ? Number(e.target.value) : e);
         inputProps.onChange?.(e);

         if (pushOnChange && updateParam) {
          const raw = (e.target as HTMLInputElement).value;
          const href = buildHref(updateParam.paramName, raw === "" ? "" : raw);
          debouncedNav(href);
         }
        }}
        onFocus={(e) => {
         setTimeout(() => {
          if (
           type === "number" &&
           (e.target as HTMLInputElement).value === "0"
          ) {
           field?.onChange("");
          }
          inputProps.onFocus?.(e);
         }, 10);
        }}
        onBlur={(e) => {
         if (type === "number" && (e.target as HTMLInputElement).value === "") {
          field?.onChange(0);
         }
         inputProps.onBlur?.(e);
        }}
        defaultValue={
         (!!updateParam?.paramName
          ? searchParams.get(updateParam?.paramName)
          : (inputProps.defaultValue as string | undefined) ?? undefined) ??
         undefined
        }
       />
       {Icon && !(isPending && channel) && (
        <Icon className="absolute right-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
       )}
       {isPending && channel && <InlineSpinner />}
       {type === "number" && numberButtons && (
        <Button
         variant="ghost"
         size="icon"
         className="absolute left-0 bottom-0"
         type="button"
         onClick={() => field?.onChange((Number(field?.value) || 0) - 1)}>
         <MinusIcon />
        </Button>
       )}
      </div>
     </Control>
    )}
    {!["number", "text"].includes(type) && Icon && (
     <Icon className="absolute right-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
    )}
   </div>

   {isForm && <FormMessage />}
  </Item>
 );
};

export default InputWithLabel;

"use client";

import { useBuildHref } from "@/hooks/useBuildHref";
import { dateRanges } from "@/lib/options";
import { cn } from "@/lib/utils";
import { endOfDay, format, startOfDay } from "date-fns";
import { CalendarIcon, LucideIcon, MinusIcon, PlusIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { FC, InputHTMLAttributes } from "react";
import { DateRange, isDateRange } from "react-day-picker";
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
 //  defaultValue?: string;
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
 //  defaultValue,
 // dateType = "single",
 ...inputProps
}) => {
 const buildHref = useBuildHref();
 const router = useRouter();
 const searchParams = useSearchParams();
 const isForm = formType === "form" || field;
 const Item = isForm ? FormItem : "div";
 const FLabel = isForm ? FormLabel : Label;
 const Control = isForm ? FormControl : "div";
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
        if (field) {
         field.onChange(checked);
        }
        if (onCheckedChange) {
         onCheckedChange(checked);
        }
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
          "w-full pl-3 text-left font-normal text-foreground",
          !field?.value && "text-muted-foreground"
         )}
         variant="outline">
         {field?.value || date ? (
          `${format(field?.value || `${date?.from}`, "PP")} - ${format(
           field?.value || `${date?.to}`,
           "PP"
          )}`
         ) : (
          <span>{placeholder || "Pick a date"}</span>
         )}
         <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
        </Button>
       </Control>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" side={side} asChild>
       <Card className="py-4">
        <CardContent>
         <Calendar
          mode="range"
          defaultMonth={date?.from}
          selected={date || field?.value}
          onSelect={(range?: DateRange) => {
           const normalized: DateRange | undefined = range
            ? {
               from: range.from ? startOfDay(range.from) : undefined,
               to: range.to ? endOfDay(range.to) : undefined,
              }
            : undefined;

           // send to whichever handler you’re using
           (setDate ?? field?.onChange)?.(normalized);
          }}
          captionLayout="dropdown"
          numberOfMonths={numberOfMonth}
          className="p-0"
          disabled={(date) =>
           date > new Date() || date < new Date("1900-01-01")
          }
         />
        </CardContent>
        <Separator />
        <CardFooter>
         <div className="max-w-[220px] md:max-w-[450px] w-full flex flex-wrap gap-3">
          {dateRanges.map((preset, index) => {
           const activeDate = decodeURIComponent(
            searchParams.get("dateRange") ?? ""
           );
           return (
            <Button
             key={index}
             variant="outline"
             size="sm"
             className={cn(
              activeDate === JSON.stringify(preset.value) && "ring-2"
             )}
             onClick={() => {
              if (setDate) {
               setDate(preset.value);
               if (activeDate === JSON.stringify(preset.value)) {
                setDate(undefined);
               }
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
       if (field) field.onChange(val);
       if (setValue) setValue(val);
       if (onSelectChange) onSelectChange(val);
       if (updateParam) {
        router.push(
         buildHref(
          updateParam.paramName,
          val === typeof isDateRange
           ? JSON.stringify(val)
           : val === "all"
           ? ""
           : val
         ),
         { scroll: false }
        );
       }
      }}
      defaultValue={(inputProps.defaultValue as string) || ""}
      value={
       updateParam
        ? searchParams.get(updateParam.paramName) || ""
        : field
        ? field?.value
        : value
      }>
      <Control>
       <SelectTrigger
        id={id}
        className={cn("w-full", className)}
        size={btnSize || "default"}>
        <SelectValue placeholder={placeholder} />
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
         onClick={() => {
          field?.onChange(field.value + 1);
         }}>
         <PlusIcon />
        </Button>
       )}
       <Input
        type={type}
        min={inputProps.min || 0}
        id={id}
        //  defaultValue={defaultValue || ""}
        placeholder={placeholder || ""}
        className={cn(
         !!Icon && "pr-7!",
         className,
         type === "number" && numberButtons && "pl-9 pr-9 text-center",
         inputProps.readOnly &&
          "border-none ring-0 outline-0 shadow-none focus-visible:ring-0"
        )}
        {...field}
        {...inputProps}
        onChange={(e) => {
         field?.onChange(type === "number" ? Number(e.target.value) : e);
         if (inputProps.onChange) {
          inputProps?.onChange(e);
         }
        }}
        onFocus={(e) => {
         setTimeout(() => {
          if (type === "number" && e.target.value === "0") {
           field?.onChange("");
          }
          if (inputProps.onFocus) {
           inputProps.onFocus(e);
          }
         }, 10);
        }}
        onBlur={(e) => {
         if (type === "number" && e.target.value === "") {
          field?.onChange(0);
         }
         if (inputProps.onBlur) {
          inputProps.onBlur(e);
         }
        }}
       />
       {type === "number" && numberButtons && (
        <Button
         variant="ghost"
         size="icon"
         className="absolute left-0 bottom-0"
         type="button"
         onClick={() => {
          field?.onChange(field.value - 1);
         }}>
         <MinusIcon />
        </Button>
       )}
      </div>
     </Control>
    )}
    {Icon && (
     <Icon className="absolute right-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
    )}
   </div>
   {isForm && <FormMessage />}
  </Item>
 );
};

export default InputWithLabel;

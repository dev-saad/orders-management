"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import React, {
 InputHTMLAttributes,
 useCallback,
 useMemo,
 useState,
} from "react";
import { ControllerRenderProps } from "react-hook-form";
import { Button } from "../ui/button";
import {
 Command,
 CommandEmpty,
 CommandGroup,
 CommandInput,
 CommandItem,
 CommandList,
} from "../ui/command";
import { FormControl, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

type InputPropsWithoutOnSelect = Omit<
 InputHTMLAttributes<HTMLInputElement>,
 "onSelect" | "onChange"
>;

interface Props extends InputPropsWithoutOnSelect {
 items:
  | {
     id?: string | number;
     value: string;
     label: string;
     disabled?: boolean;
     disabledText?: string;
    }[]
  | null
  | undefined;
 placeholder: string;
 searchPlaceholder: string;
 label?: string;
 formType?: "form" | "default";
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 field: ControllerRenderProps<any, string>;
 button?: string;
 buttonAction?: () => void;
 modal?: boolean;
 triggerType?: "input";
 onSelect?: (arg: {
  value: string;
  label: string;
  id?: number | string;
 }) => void;
 onChange?: (
  e: React.ChangeEvent<HTMLInputElement>,
  setSearch: (search: string) => void
 ) => void;
 required?: boolean;
 className?: string;
 formatLabel?: (label: string | undefined) => string | undefined;
 onOpenChange?: (open: boolean) => void;
 onValueChange?: (value: string) => void;
 emptyMessage?: string;

 /** When false, clicking the selected option will NOT clear it */
}

const CustomCombobox = ({
 items,
 placeholder,
 searchPlaceholder,
 label,
 formType = "default",
 field,
 modal = false,
 triggerType,
 onSelect,
 required,
 onOpenChange,
 onValueChange,
 emptyMessage,
 formatLabel,
 unselectable,
 ...rest
}: Props) => {
 const [open, setOpen] = useState(false);
 const [search, setSearch] = useState("");
 const isMobile = useIsMobile();

 // Which shell components to render (kept identical to your logic)
 const Item =
  formType === "default" ? "div" : formType === "form" ? FormItem : "div";
 const FLabel =
  formType === "default" ? Label : formType === "form" ? FormLabel : Label;
 const Control =
  formType === "default" ? "div" : formType === "form" ? FormControl : "div";

 // Memoize selected item and filtered list to avoid extra work every render
 const selectedItem = useMemo(
  () => items?.find((i) => i.value === field.value),
  [items, field.value]
 );

 const filteredItems = useMemo(() => {
  const q = (
   triggerType === "input" ? field.value ?? "" : search ?? ""
  ).toLowerCase();
  if (!q) return items ?? [];
  return (items ?? []).filter((item) => item.label?.toLowerCase().includes(q));
 }, [items, search, field.value, triggerType]);

 const handleOpenChange = useCallback(
  (next: boolean) => {
   setOpen(next);
   onOpenChange?.(next);
  },
  [onOpenChange]
 );

 const handleTriggerClick = useCallback(
  (e: React.MouseEvent) => {
   if (triggerType === "input") {
    e.preventDefault();
    setOpen(true);
   }
  },
  [triggerType]
 );

 const handleListSelect = useCallback(
  (currentValue: string, item: { label: string; id?: number | string }) => {
   // Keep existing behavior for "input" trigger:
   if (triggerType === "input") {
    field.onChange(currentValue);
    onSelect?.({ value: currentValue, label: item.label, id: item.id });
    setOpen(false);
    return;
   }

   // Prevent clearing when unselectable = false
   if (unselectable === "on") {
    if (currentValue !== field.value) {
     field.onChange(currentValue);
     onSelect?.({ value: currentValue, label: item.label, id: item.id });
     setOpen(false);
    }
    return;
   }

   // Original toggle behavior
   const next = currentValue === field.value ? "" : currentValue;
   field.onChange(next);
   onSelect?.({ value: currentValue, label: item.label, id: item.id });
   setOpen(false);
  },
  [unselectable, field, onSelect, triggerType]
 );

 return (
  <Item className="flex flex-col gap-2.5">
   <FLabel className="gap-1 w-fit">
    {label} {required && <span className="text-red-500">*</span>}
   </FLabel>

   <Popover open={open} onOpenChange={handleOpenChange} modal={modal}>
    <PopoverTrigger asChild onClick={handleTriggerClick}>
     <Control>
      {triggerType === "input" ? (
       <Input
        type="text"
        autoComplete="none"
        role="combobox"
        aria-expanded={open}
        onChange={(e) => {
         // keep existing: write user-typed value into field
         field.onChange(e.target.value);
         // if parent passed onChange, let them hook search updates too
         rest.onChange?.(e, setSearch);
        }}
        value={field.value}
        placeholder={placeholder}
       />
      ) : (
       <Button
        variant="outline"
        role="combobox"
        aria-expanded={open}
        className={cn(
         "w-full justify-between font-normal",
         !field.value && "text-muted-foreground"
        )}>
        <span className="line-clamp-1">
         {field.value
          ? formatLabel?.(selectedItem?.label) ?? selectedItem?.label
          : placeholder}
        </span>
        <ChevronsUpDownIcon />
       </Button>
      )}
     </Control>
    </PopoverTrigger>

    <PopoverContent
     className="min-w-[250px] w-full max-w-sm p-0"
     onOpenAutoFocus={(e) =>
      (triggerType === "input" || isMobile) && e.preventDefault()
     }>
     <Command shouldFilter={false}>
      {triggerType !== "input" && (
       <CommandInput
        placeholder={searchPlaceholder}
        value={search}
        onValueChange={(value) => {
         setSearch(value);
         onValueChange?.(value);
        }}
       />
      )}
      <CommandList>
       <CommandEmpty>{emptyMessage ?? "No data found."}</CommandEmpty>
       <CommandGroup>
        {filteredItems?.map((item) => {
         const labelText = formatLabel?.(item.label) ?? item.label;
         return (
          <CommandItem
           key={item.value}
           value={item.value}
           disabled={item.disabled}
           onSelect={(currentValue) =>
            handleListSelect(currentValue, {
             label: item.label,
             id: item.id,
            })
           }>
           {labelText} {item.disabled && item.disabledText}
           {triggerType !== "input" && (
            <CheckIcon
             className={cn(
              "mr-2 h-4 w-4 ml-auto",
              field.value === item.value ? "opacity-100" : "opacity-0"
             )}
            />
           )}
          </CommandItem>
         );
        })}
       </CommandGroup>
      </CommandList>
     </Command>
    </PopoverContent>
   </Popover>

   <FormMessage />
  </Item>
 );
};

export default CustomCombobox;

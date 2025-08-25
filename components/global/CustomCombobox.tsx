"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import React, { InputHTMLAttributes, useState } from "react";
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
 onSelect?: (value: string, label: string) => void;
 onChange?: (
  e: React.ChangeEvent<HTMLInputElement>,
  setSearch: (search: string) => void
 ) => void;
 required?: boolean;
 className?: string;
 formatLabel?: (label: string | undefined) => string | undefined;
 onOpenChange?: (open: boolean) => void;
 onValueChange?: (value: string) => void;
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
}: Props) => {
 const [open, setOpen] = useState(false);
 const [search, setSearch] = useState("");
 const filteredItems = items?.filter((item) =>
  item.label
   ?.toLowerCase()
   .includes(
    triggerType === "input" ? field.value?.toLowerCase() : search?.toLowerCase()
   )
 );
 const isMobile = useIsMobile();
 const Item =
  formType === "default" ? "div" : formType === "form" ? FormItem : "div";
 const FLabel =
  formType === "default" ? Label : formType === "form" ? FormLabel : Label;
 const Control =
  formType === "default" ? "div" : formType === "form" ? FormControl : "div";
 return (
  <Item className="flex flex-col gap-2.5">
   <FLabel className="gap-1 w-fit">
    {label} {required && <span className="text-red-500">*</span>}
   </FLabel>
   <Popover
    open={open}
    onOpenChange={(open) => {
     setOpen(open);
     if (onOpenChange) {
      onOpenChange(open);
     }
    }}
    modal={modal}>
    <PopoverTrigger
     asChild
     onClick={(e) => {
      if (triggerType === "input") {
       e.preventDefault();
       setOpen(true);
      }
     }}>
     <Control>
      {triggerType === "input" ? (
       <Input
        type="text"
        autoComplete="none"
        role="combobox"
        aria-expanded={open}
        onChange={(e) => {
         field.onChange(e.target.value);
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
          ? filteredItems?.find((item) => item.value === field.value)?.label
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
         if (onValueChange) {
          onValueChange(value);
         }
        }}
       />
      )}
      <CommandList>
       <CommandEmpty>No data found.</CommandEmpty>
       <CommandGroup>
        {filteredItems?.map((item) => (
         <CommandItem
          key={item.value}
          value={item.value}
          disabled={item.disabled}
          onSelect={(currentValue) => {
           field.onChange(currentValue === field.value ? "" : currentValue);
           if (triggerType === "input") {
            field.onChange(currentValue);
           } else {
            field.onChange(currentValue === field.value ? "" : currentValue);
           }
           if (onSelect) onSelect(currentValue, item.label);
           setOpen(false);
          }}>
          {item.label} {item.disabled && item.disabledText}
          {triggerType !== "input" && (
           <CheckIcon
            className={cn(
             "mr-2 h-4 w-4 ml-auto",
             field.value === item.value ? "opacity-100" : "opacity-0"
            )}
           />
          )}
         </CommandItem>
        ))}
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

"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Check, ChevronDown } from "lucide-react";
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
     id?: string;
     value: string;
     label: string;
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
}

const CustomCombobox = ({
 items,
 placeholder,
 searchPlaceholder,
 label,
 formType = "default",
 field,
 button,
 buttonAction,
 modal = false,
 triggerType,
 onSelect,
 onChange,
 required,
 className,
 ...props
}: Props) => {
 const [open, setOpen] = useState(false);
 const [search, setSearch] = useState("");
 const filteredItems = items?.filter((item) =>
  item.label.toLowerCase().includes(search.toLowerCase())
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
   <Popover open={open} onOpenChange={setOpen} modal={modal}>
    <PopoverTrigger asChild className="w-full">
     <Control>
      {triggerType === "input" ? (
       <Input
        role="combobox"
        aria-expanded={open}
        className={cn(
         "justify-between text-muted-foreground font-normal w-full",
         !field.value && "text-muted-foreground",
         className
        )}
        {...field}
        value={search.split(" | ")[0]}
        onChange={(e) => {
         field.onChange("");
         setSearch(e.target.value);
         if (onChange) return onChange(e, setSearch);
        }}
        placeholder={placeholder}
        type="text"
        autoComplete="nope"
        aria-autocomplete="none"
        {...props}
       />
      ) : (
       <Button
        variant="outline"
        role="combobox"
        aria-expanded={open}
        className={cn(
         "justify-between text-muted-foreground font-normal w-full",
         !field.value && "text-muted-foreground"
        )}
        type="button">
        {field.value
         ? items?.find((item) => item.value === field.value)?.label
         : placeholder}
        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
       </Button>
      )}
     </Control>
    </PopoverTrigger>
    <PopoverContent
     className="w-full max-w-sm"
     onOpenAutoFocus={(e) =>
      (triggerType === "input" || isMobile) && e.preventDefault()
     }>
     <Command shouldFilter={false}>
      {triggerType !== "input" && (
       <CommandInput
        placeholder={searchPlaceholder}
        value={search}
        onValueChange={setSearch}
       />
      )}
      <CommandList>
       <CommandEmpty>No customer found</CommandEmpty>
       <CommandGroup>
        {filteredItems?.map((item) => (
         <CommandItem
          key={item.value}
          value={item.value}
          onSelect={(currentValue) => {
           if (triggerType === "input") setSearch(item.label);
           if (currentValue === field.value) {
            field.onChange("");
           } else {
            field.onChange(currentValue);
           }
           if (onSelect) {
            onSelect(currentValue, item.label);
           }
           setOpen(false);
          }}
          className="pl-4">
          {item.label}
          {triggerType !== "input" && (
           <Check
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
      {button && (
       <Button
        className="w-full mt-2 sticky bottom-0"
        variant="outline"
        onClick={buttonAction}>
        Add new customer
       </Button>
      )}
     </Command>
    </PopoverContent>
   </Popover>
   <FormMessage />
  </Item>
 );
};

export default CustomCombobox;

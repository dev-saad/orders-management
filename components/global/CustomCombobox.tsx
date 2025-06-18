"use client";

import { Status } from "@/lib/enums/orderEnums";
import { cn } from "@/lib/utils";
import { Check, ChevronDown } from "lucide-react";
import React from "react";
import { ControllerRenderProps, UseFormReturn } from "react-hook-form";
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

interface Props {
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
 onChange?: () => void;
 form?: UseFormReturn<{
  products: {
   productId: string;
   quantity: number;
  }[];
  customerId?: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  customerName: string;
  orderStatus: Status;
 }>;
 required?: boolean;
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
 onChange,
 form,
 required,
 ...props
}: Props) => {
 const [open, setOpen] = React.useState(false);
 const [search, setSearch] = React.useState("");
 const filteredItems = items?.filter((item) =>
  item.label.toLowerCase().includes(search.toLowerCase())
 );
 const Item =
  formType === "default" ? "div" : formType === "form" ? FormItem : "div";
 const FLabel =
  formType === "default" ? Label : formType === "form" ? FormLabel : Label;
 const Control =
  formType === "default" ? "div" : formType === "form" ? FormControl : "div";
 return (
  <Item className="flex flex-col gap-2.5">
   <FLabel className="gap-1">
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
         !field.value && "text-muted-foreground"
        )}
        placeholder={placeholder}
        value={form?.getValues().customerName}
        onChange={(e) => {
         form?.setValue("customerName", e.target.value);
         setSearch(e.target.value);
        }}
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
     onOpenAutoFocus={(e) => triggerType === "input" && e.preventDefault()}>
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
           field.onChange(currentValue === field.value ? "" : currentValue);
           form?.setValue("customerName", item.label?.split(" | ")[0]);
           setOpen(false);
           if (onChange) {
            onChange();
           }
          }}
          className="pl-4">
          {item.label}
          <Check
           className={cn(
            "mr-2 h-4 w-4 ml-auto",
            field.value === item.value ? "opacity-100" : "opacity-0"
           )}
          />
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

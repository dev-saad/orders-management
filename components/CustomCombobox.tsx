"use client";

import { cn } from "@/lib/utils";
import { Check, ChevronDown } from "lucide-react";
import React from "react";
import { ControllerRenderProps } from "react-hook-form";
import { Button } from "./ui/button";
import {
 Command,
 CommandEmpty,
 CommandGroup,
 CommandInput,
 CommandItem,
 CommandList,
} from "./ui/command";
import { FormControl, FormItem, FormLabel, FormMessage } from "./ui/form";
import { Label } from "./ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

interface Props {
 value: string;
 setValue: React.Dispatch<React.SetStateAction<string>>;
 items:
  | {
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
}

const CustomCombobox = ({
 value,
 setValue,
 items,
 placeholder,
 searchPlaceholder,
 label,
 formType = "default",
 field,
 button,
 buttonAction,
 modal = false,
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
   <FLabel>{label}</FLabel>
   <Popover open={open} onOpenChange={setOpen} modal={modal}>
    <PopoverTrigger asChild className="w-full">
     <Control>
      <Button
       variant="outline"
       role="combobox"
       aria-expanded={open}
       className={cn(
        "justify-between text-muted-foreground font-normal w-full",
        !field.value && "text-muted-foreground"
       )}
       type="button">
       {value
        ? items?.find((item) => item.value === value)?.label
        : placeholder}
       <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </Button>
     </Control>
    </PopoverTrigger>
    <PopoverContent className="w-full max-w-sm">
     <Command shouldFilter={false}>
      <CommandInput
       placeholder={searchPlaceholder}
       value={search}
       onValueChange={setSearch}
      />
      <CommandList>
       <CommandEmpty>No customer found</CommandEmpty>
       <CommandGroup>
        {filteredItems?.map((item) => (
         <CommandItem
          key={item.value}
          value={item.value}
          onSelect={(currentValue) => {
           setValue(currentValue === value ? "" : currentValue);
           setOpen(false);
          }}
          className="pl-4">
          {item.label}
          <Check
           className={cn(
            "mr-2 h-4 w-4 ml-auto",
            value === item.value ? "opacity-100" : "opacity-0"
           )}
          />
         </CommandItem>
        ))}
       </CommandGroup>
       {button && (
        <Button
         className="w-full mt-2 sticky bottom-0"
         variant="outline"
         onClick={buttonAction}>
         Add new customer
        </Button>
       )}
      </CommandList>
     </Command>
    </PopoverContent>
   </Popover>
   <FormMessage />
  </Item>
 );
};

export default CustomCombobox;

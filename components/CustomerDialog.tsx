import { cities } from "@/lib/data";
import { addCustomer } from "@/lib/supabase/actions/customers";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import CustomCombobox from "./CustomCombobox";
import InputWithLabel from "./InputWithLabel";
import { Button } from "./ui/button";
import {
 Dialog,
 DialogContent,
 DialogFooter,
 DialogHeader,
 DialogTitle,
} from "./ui/dialog";
import { Form, FormField } from "./ui/form";

const CustomerDialog = ({
 open,
 setOpen,
 onCustomerAdded,
}: {
 open: boolean;
 setOpen: (open: boolean) => void;
 onCustomerAdded: () => void;
}) => {
 const FormSchema = z.object({
  name: z.string().min(1, { message: "Customer name is required" }),
  phone: z.string().regex(/^01\d{9}$/, "Invalid Bangladeshi phone number"),
  address: z.string().optional(),
  city: z.string().min(1, { message: "City is required" }),
 });

 const form = useForm<z.infer<typeof FormSchema>>({
  resolver: zodResolver(FormSchema),
  defaultValues: {
   name: "",
   phone: "",
   address: "",
   city: "",
  },
 });

 const onSubmit = async (data: z.infer<typeof FormSchema>) => {
  try {
   await addCustomer(data);
   toast.success("Customer added successfully");
   form.reset();
   setOpen(false);
   onCustomerAdded();
  } catch (error) {
   const err = error as { code?: string; message?: string };
   if (err.code === "23505" || err.message?.includes("duplicate")) {
    toast.error("A customer with this phone number already exists");
   } else {
    toast.error("Failed to add customer");
   }
  }
 };
 return (
  <Dialog open={open} onOpenChange={setOpen}>
   <DialogContent className="sm:max-w-[425px]">
    <DialogHeader>
     <DialogTitle>Customer details</DialogTitle>
    </DialogHeader>
    <Form {...form}>
     <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-5">
      <div className="grid gap-4">
       <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
         <InputWithLabel
          label="Name"
          id="name"
          field={field}
          placeholder="Enter customer name"
          formType="form"
         />
        )}
       />
       <FormField
        control={form.control}
        name="phone"
        render={({ field }) => (
         <InputWithLabel
          label="Phone"
          id="phone"
          field={field}
          placeholder="Enter customer phone"
          formType="form"
          defaultValue="880"
         />
        )}
       />
       <FormField
        control={form.control}
        name="address"
        render={({ field }) => (
         <InputWithLabel
          label="Address"
          id="address"
          field={field}
          placeholder="Enter customer address"
          formType="form"
         />
        )}
       />
       <FormField
        control={form.control}
        name="city"
        render={({ field }) => (
         <CustomCombobox
          items={cities}
          value={field.value}
          setValue={field.onChange}
          placeholder="Select customer city"
          searchPlaceholder="Search city"
          label="City"
          formType="form"
          field={field}
          modal
         />
        )}
       />
      </div>
      <DialogFooter>
       <Button type="submit" className="w-full">
        Add customer
       </Button>
      </DialogFooter>
     </form>
    </Form>
   </DialogContent>
  </Dialog>
 );
};

export default CustomerDialog;

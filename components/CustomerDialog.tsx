import { cities } from "@/lib/config";
import { addCustomer } from "@/lib/supabase/actions/server/customers";
import { CustomerType } from "@/lib/types/customerTypes";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { isValidPhoneNumber } from "react-phone-number-input";
import { toast } from "sonner";
import { z } from "zod";
import CustomCombobox from "./global/CustomCombobox";
import InputWithLabel from "./global/InputWithLabel";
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
}: {
 open: boolean;
 setOpen: (open: boolean) => void;
 customers: CustomerType[];
}) => {
 const router = useRouter();
 const FormSchema = z.object({
  name: z.string().min(1, { message: "Customer name is required" }),
  phone: z
   .string({ message: "Phone number is required" })
   .refine((value) => isValidPhoneNumber(value), "Invalid phone number"),
  address: z.string(),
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
   toast.loading("Adding new customer", { id: "add-customer" });
   await addCustomer(data);
   toast.success("Customer added successfully");
   router.refresh();
   form.reset();
   setOpen(false);
  } catch (error) {
   toast.error(error instanceof Error && error.message);
  } finally {
   toast.dismiss("add-customer");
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
          placeholder="Customer phone number"
          field={field}
          type="tel"
          formType="form"
          className="appearance-none"
          required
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

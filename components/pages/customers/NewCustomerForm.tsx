import CustomCombobox from "@/components/global/CustomCombobox";
import CustomForm from "@/components/global/CustomForm";
import InputWithLabel from "@/components/global/InputWithLabel";
import { Form, FormField } from "@/components/ui/form";
import { cities } from "@/lib/config";
import { NewCustomerSchema } from "@/lib/schemas/customerSchemas";
import { upsertCustomer } from "@/lib/supabase/actions/server/customers";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const NewCustomerForm = () => {
 const router = useRouter();
 const form = useForm<z.infer<typeof NewCustomerSchema>>({
  resolver: zodResolver(NewCustomerSchema),
  defaultValues: {
   name: "",
   phone: "",
   address: "",
   city: "",
  },
 });
 const handleAddCustomer = async (data: z.infer<typeof NewCustomerSchema>) => {
  toast.loading("Adding customer", { id: "new-customer" });
  try {
   await upsertCustomer(data);
   toast.success("Customer added successfully", { id: "new-customer" });
  } catch (error) {
   toast.error(error instanceof Error && error.message, { id: "new-customer" });
  } finally {
   router.refresh();
  }
 };
 return (
  <Form {...form}>
   <CustomForm
    onSubmit={form.handleSubmit(handleAddCustomer)}
    className=""
    autoComplete="off"
    loading={form.formState.isSubmitting}
    closeBtnAction={() => form.reset()}
    type="sheet">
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
   </CustomForm>
  </Form>
 );
};

export default NewCustomerForm;

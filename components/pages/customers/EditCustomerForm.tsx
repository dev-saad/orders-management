"use client";

import CustomCombobox from "@/components/global/CustomCombobox";
import CustomForm from "@/components/global/CustomForm";
import InputWithLabel from "@/components/global/InputWithLabel";
import { Form, FormField } from "@/components/ui/form";
import { useRemoveParam } from "@/hooks/useRemoveParam";
import { cities } from "@/lib/config";
import {
 EditCustomerSchema,
 NewCustomerSchema,
} from "@/lib/schemas/customerSchemas";
import {
 getCustomerById,
 updateCustomer,
} from "@/lib/supabase/actions/server/customers";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const EditCustomerForm = () => {
 const router = useRouter();
 const searchParams = useSearchParams();
 const customerId =
  searchParams.has("editCustomerSheet") && searchParams.get("id");
 const removeParam = useRemoveParam();
 const form = useForm<z.infer<typeof EditCustomerSchema>>({
  resolver: zodResolver(EditCustomerSchema),
  defaultValues: {
   name: "",
   phone: "",
   address: "",
   city: "",
  },
 });

 useEffect(() => {
  if (!customerId) {
   removeParam(["editCustomerSheet", "id"]);
   return;
  }

  (async () => {
   try {
    await getCustomerById(customerId).then((data) => {
     form.setValue("name", data.name);
     form.setValue("phone", data.phone);
     form.setValue("address", data.address);
     form.setValue("city", data.city);
    });
   } catch (error) {
    toast.error(
     error instanceof Error ? error.message : "Failed to fetch customer."
    );
    removeParam(["editCustomerSheet", "id"]);
   }
  })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [customerId]);

 const handleEditCustomer = async (data: z.infer<typeof NewCustomerSchema>) => {
  if (!customerId) return;
  toast.loading("Updating customer", { id: "update-customer" });
  try {
   await updateCustomer(customerId, data);
   toast.success("Customer updated successfully", { id: "update-customer" });
   removeParam(["editCustomerSheet", "id"]);
  } catch (error) {
   toast.error(error instanceof Error && error.message, {
    id: "update-customer",
   });
  } finally {
   router.refresh();
  }
 };
 return (
  <Suspense fallback={"loading...."}>
   <Form {...form}>
    <CustomForm
     onSubmit={form.handleSubmit(handleEditCustomer)}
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
  </Suspense>
 );
};

export default EditCustomerForm;

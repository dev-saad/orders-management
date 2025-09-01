"use client";

import CityAreaFields from "@/components/global/CityAreaFields";
import CustomForm from "@/components/global/CustomForm";
import InputWithLabel from "@/components/global/InputWithLabel";
import { Form, FormField } from "@/components/ui/form";
import { useRemoveParam } from "@/hooks/useRemoveParam";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { City } from "@/app/api/cities/route";
import { CustomerSchema } from "@/lib/schemas/customerSchemas"; // <- path where you put the schema
import { upsertCustomer } from "@/lib/supabase/actions/server/customers";
import type { CustomerRow } from "@/lib/types/customerTypes";

type Props = {
 id?: string; // if present => edit mode
 type?: "sheet" | "default"; // keep same API as your OrderForm
 className?: string;
 cities: City[];
 customer?: CustomerRow; // accepted to match your sheet spread; not used
};

type FormValues = z.infer<typeof CustomerSchema>;

const CustomerForm = ({
 id,
 type = "sheet",
 className,
 cities,
 customer,
}: Props) => {
 const router = useRouter();
 const removeParam = useRemoveParam();

 const form = useForm<FormValues>({
  resolver: zodResolver(CustomerSchema),
  defaultValues: {
   id: customer?.id ?? undefined,
   name: customer?.name ?? "",
   phone: customer?.phone ?? "",
   alternative_phone: customer?.alternative_phone ?? "",
   address: customer?.address ?? "",
   city: customer?.city ?? "",
   city_id: customer?.city_id ?? undefined,
   area: customer?.area ?? "",
   area_id: customer?.area_id ?? undefined,
  },
  mode: "onSubmit",
 });

 const onSubmit = async (data: FormValues) => {
  toast.loading(!!id ? "Updating customer..." : "Adding customer...", {
   id: "customer",
  });

  try {
   await upsertCustomer({
    name: data.name,
    phone: data.phone,
    alternative_phone: data.alternative_phone ?? "",
    address: data.address,
    city: data.city,
    city_id: Number(data.city_id),
    area: data.area ?? "",
    area_id: data.area_id ?? null,
   });

   toast.success(
    !!id ? "Customer updated successfully" : "Customer added successfully",
    {
     id: "customer",
    }
   );

   // close same way as orders
   removeParam(["customerSheet", "id", "edit"]);
   router.refresh();
  } catch (error) {
   toast.error(error instanceof Error ? error.message : "Failed", {
    id: "customer",
   });
  }
 };

 return (
  <Form {...form}>
   <CustomForm
    type={type}
    onSubmit={form.handleSubmit(onSubmit)}
    loading={form.formState.isSubmitting}
    autoComplete="off"
    className={className}
    closeBtnAction={() => {
     form.reset();
     removeParam(["customerSheet", "id", "edit"]);
    }}>
    {/* Name */}
    <FormField
     control={form.control}
     name="name"
     render={({ field }) => (
      <InputWithLabel
       id="customer_name"
       label="Name"
       placeholder="Customer name"
       field={field}
       formType="form"
       required
      />
     )}
    />

    {/* Phone */}
    <FormField
     control={form.control}
     name="phone"
     render={({ field }) => (
      <InputWithLabel
       id="customer_phone"
       label="Phone"
       placeholder="Customer phone number"
       type="tel"
       className="appearance-none"
       field={field}
       formType="form"
       required
      />
     )}
    />
    <FormField
     control={form.control}
     name="alternative_phone"
     render={({ field }) => (
      <InputWithLabel
       id="customer_alternative_phone"
       label="Alternative phone"
       placeholder="Customer alternative phone number"
       type="tel"
       className="appearance-none"
       field={field}
       formType="form"
       required
      />
     )}
    />

    {/* City + Area via reusable component */}
    <CityAreaFields
     form={form}
     cities={cities}
     cityName="city"
     cityId="city_id"
     areaName="area"
     areaId="area_id"
     labels={{ city: "City", area: "Area" }}
     required={{ area: false }}
    />

    {/* Address */}
    <FormField
     control={form.control}
     name="address"
     render={({ field }) => (
      <InputWithLabel
       id="customer_address"
       label="Address"
       type="textarea"
       placeholder="Customer address"
       field={field}
       formType="form"
      />
     )}
    />
   </CustomForm>
  </Form>
 );
};

export default CustomerForm;

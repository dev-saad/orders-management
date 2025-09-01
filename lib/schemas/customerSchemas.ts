import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

export const NewCustomerSchema = z.object({
 name: z.string().min(1, { message: "Customer name is required" }),
 phone: z
  .string({ message: "Phone number is required" })
  .refine((value) => isValidPhoneNumber(value), "Invalid phone number"),
 address: z.string(),
 city: z.string().min(1, { message: "City is required" }),
});

export const EditCustomerSchema = z.object({
 name: z.string().min(1, { message: "Customer name is required" }),
 phone: z
  .string({ message: "Phone number is required" })
  .refine((value) => isValidPhoneNumber(value), "Invalid phone number"),
 address: z.string(),
 city: z.string().min(1, { message: "City is required" }),
});

export const CustomerSchema = z.object({
 name: z.string().min(1, { message: "Customer name is required" }),
 phone: z
  .string({ message: "Phone number is required" })
  .refine((value) => isValidPhoneNumber(value), "Invalid phone number"),
 alternative_phone: z
  .string()
  .refine((value) => isValidPhoneNumber(value), "Invalid phone number")
  .optional(),
 address: z.string(),
 city: z.string().min(1, { message: "Customer city is required" }),
 city_id: z.coerce
  .number({ message: "Customer City is required" })
  .min(1, "Customer City is required"),
 area: z.string().optional(),
 area_id: z.coerce.number().optional(),
 id: z.string().optional(),
});

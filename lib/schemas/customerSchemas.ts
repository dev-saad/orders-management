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

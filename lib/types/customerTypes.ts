import { z } from "zod";
import { CustomerSchema } from "../schemas/customerSchemas";
import { Database } from "./database";

export type CustomersType = Database["public"]["Tables"]["customers"]["Row"][];
export type CustomersApiStructured = {
 rows: CustomersType;
 total: number;
 totalPages: number;
};
export type CustomerRow = CustomersType[number];
export type CustomerFormType = z.infer<typeof CustomerSchema>;

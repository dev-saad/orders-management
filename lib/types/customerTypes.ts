import { getCustomers } from "../supabase/actions/server/customers";

export type CustomerType = {
 id: string;
 name: string;
 phone: string;
 address: string;
 city: string;
 created_at: string;
};

export type CustomersType = Awaited<ReturnType<typeof getCustomers>>["rows"];
export type CustomerRow = CustomersType[number];

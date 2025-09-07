import { Button, buttonVariants } from "@/components/ui/button";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import Link from "next/link";
import { CustomerRow } from "../types/customerTypes";
import { cn } from "../utils";
import { defaultSort } from "./utils/sorts";

export const customerColumns: ColumnDef<CustomerRow, unknown>[] = [
 {
  accessorKey: "id",
  header: "Order ID",
  cell: ({ row }) => {
   const id: string = row.original.id;
   if (!id || id.length <= 6) return id;
   return (
    <span>
     #{id.slice(0, 3)}...{id.slice(-3)}
    </span>
   );
  },
 },
 {
  accessorKey: "name",
  header: "Name",
 },
 {
  accessorKey: "phone",
  header: "Phone",
  cell: ({ row }) => {
   const phone: string = row.original.phone;
   return (
    <Link
     href={`tel:${phone}`}
     className={cn(buttonVariants({ variant: "link" }), "p-0 h-fit")}
     title={`Call ${phone}`}>
     {phone}
    </Link>
   );
  },
 },
 {
  accessorKey: "address",
  header: "Address",
 },
 {
  accessorKey: "city",
  header: "City",
 },
 {
  accessorKey: "created_at",
  header: ({ column }) => {
   return (
    <Button
     variant="ghost"
     className="hover:bg-accent/10 hover:text-accent"
     onClick={() => defaultSort(column)}
     sort={{
      value: column.getIsSorted(),
      iconType: "date",
     }}>
     Created At
    </Button>
   );
  },
  cell: ({ row }) => <div>{format(row.original.created_at, "PPpp")}</div>,
 },
];

import { Column } from "@tanstack/react-table";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const defaultSort = (column: Column<any, unknown>) => {
 const current = column.getIsSorted();
 let next: false | "asc" | "desc" = "asc";

 if (current === "asc") next = "desc";
 else if (current === "desc") next = false;

 column.clearSorting();
 if (next) column.toggleSorting(next === "desc");
};

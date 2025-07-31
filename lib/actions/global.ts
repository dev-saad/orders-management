import { endOfMonth, format, isAfter, isBefore, startOfMonth } from "date-fns";
import { groupBy } from "lodash";

export const handleGroupData = <T extends { created_at: string }>(
 data: T[],
 dateRange: { from: string | Date; to: string | Date } = {
  from: startOfMonth(new Date()),
  to: endOfMonth(new Date()),
 }
) => {
 const filteredData = data.filter(
  (item) =>
   isAfter(item.created_at, dateRange.from) &&
   isBefore(item.created_at, dateRange.to)
 );
 const groupedData = groupBy(filteredData, (item) =>
  format(item.created_at, "yyyy-MM-dd")
 );

 return { filteredData, groupedData };
};

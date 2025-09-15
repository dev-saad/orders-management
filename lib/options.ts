import {
 endOfMonth,
 endOfToday,
 endOfWeek,
 endOfYesterday,
 startOfMonth,
 startOfToday,
 startOfWeek,
 startOfYesterday,
 subMonths,
 subWeeks,
} from "date-fns";
import { Status } from "./enums/orderEnums";
import { getNow } from "./utils";

export const statusOptions = [
 {
  label: "Processing",
  value: Status.Processing,
  color: "bg-gray-100 text-accent-foreground dark:text-primary-foreground",
 },
 {
  label: "Delivered",
  value: Status.Delivered,
  color: "bg-green-200 text-accent-foreground dark:text-primary-foreground",
 },
 {
  label: "Canceled",
  value: Status.Canceled,
  color: "bg-red-200 text-accent-foreground dark:text-primary-foreground",
 },
 {
  label: "Returned",
  value: Status.Returned,
  color: "bg-yellow-100 text-accent-foreground dark:text-primary-foreground",
 },
];

export const dateRanges = [
 {
  label: "Today",
  value: {
   from: startOfToday(),
   to: endOfToday(),
  },
 },
 {
  label: "Yesterday",
  value: {
   from: startOfYesterday(),
   to: endOfYesterday(),
  },
 },
 {
  label: "This Week",
  value: {
   from: startOfWeek(getNow(), { weekStartsOn: 6 }), // Monday
   to: endOfWeek(getNow(), { weekStartsOn: 6 }),
  },
 },
 {
  label: "Prev Week",
  value: {
   from: startOfWeek(subWeeks(getNow(), 1), { weekStartsOn: 6 }),
   to: endOfWeek(subWeeks(getNow(), 1), { weekStartsOn: 6 }),
  },
 },
 {
  label: "This Month",
  value: {
   from: startOfMonth(getNow()),
   to: endOfMonth(getNow()),
  },
 },
 {
  label: "Last Month",
  value: {
   from: startOfMonth(subMonths(getNow(), 1)),
   to: endOfMonth(subMonths(getNow(), 1)),
  },
 },
 {
  label: "Last 2 Months",
  value: {
   from: startOfMonth(subMonths(getNow(), 2)),
   to: endOfMonth(subMonths(getNow(), 1)),
  },
 },
 {
  label: "Last 3 Months",
  value: {
   from: startOfMonth(subMonths(getNow(), 3)),
   to: endOfMonth(subMonths(getNow(), 1)),
  },
 },
];

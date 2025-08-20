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
  value: JSON.stringify({
   from: startOfToday(),
   to: endOfToday(),
  }),
 },
 {
  label: "Yesterday",
  value: JSON.stringify({
   from: startOfYesterday(),
   to: endOfYesterday(),
  }),
 },
 {
  label: "This Week",
  value: JSON.stringify({
   from: startOfWeek(new Date(), { weekStartsOn: 6 }), // Monday
   to: endOfWeek(new Date(), { weekStartsOn: 6 }),
  }),
 },
 {
  label: "Previous Week",
  value: JSON.stringify({
   from: startOfWeek(subWeeks(new Date(), 1), { weekStartsOn: 6 }),
   to: endOfWeek(subWeeks(new Date(), 1), { weekStartsOn: 6 }),
  }),
 },
 {
  label: "This Month",
  value: JSON.stringify({
   from: startOfMonth(new Date()),
   to: endOfMonth(new Date()),
  }),
 },
 {
  label: "Last Month",
  value: JSON.stringify({
   from: startOfMonth(subMonths(new Date(), 1)),
   to: endOfMonth(subMonths(new Date(), 1)),
  }),
 },
 {
  label: "Last 2 Months",
  value: JSON.stringify({
   from: startOfMonth(subMonths(new Date(), 2)),
   to: endOfMonth(subMonths(new Date(), 1)),
  }),
 },
 {
  label: "Last 3 Months",
  value: JSON.stringify({
   from: startOfMonth(subMonths(new Date(), 3)),
   to: endOfMonth(subMonths(new Date(), 1)),
  }),
 },
];

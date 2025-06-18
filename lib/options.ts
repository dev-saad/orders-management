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

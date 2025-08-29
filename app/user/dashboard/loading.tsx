import { Skeleton } from "@/components/ui/skeleton";

const DashboardLoading = () => {
 return (
  <div className="flex flex-col gap-7">
   <Skeleton className="w-33 h-9" />
   <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
    {Array.from({ length: 6 }).map((_, index) => (
     <Skeleton className="h-[396px] w-full" key={index} />
    ))}
   </div>
  </div>
 );
};

export default DashboardLoading;

import { Skeleton } from "@/components/ui/skeleton";

const TablePagesSkeleton = ({ height }: { height: number }) => {
 return (
  <div>
   <Skeleton className="w-full h-9" />
   <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 mt-10">
    {Array.from({ length: 6 }).map((_, index) => (
     <Skeleton
      className={`"w-full`}
      style={{ height: height + "px" }}
      key={index}
     />
    ))}
   </div>
  </div>
 );
};

export default TablePagesSkeleton;

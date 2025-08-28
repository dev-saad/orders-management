import { Skeleton } from "@/components/ui/skeleton";

const TablePagesSkeleton = ({ height }: { height: number }) => {
 return (
  <div>
   <Skeleton className="w-full h-10" />
   <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 mt-5">
    {[...Array(6)].map((array) => (
     <Skeleton
      className={`"w-full`}
      style={{ height: height + "px" }}
      key={array}
     />
    ))}
   </div>
  </div>
 );
};

export default TablePagesSkeleton;

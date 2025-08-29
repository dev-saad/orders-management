import { Skeleton } from "@/components/ui/skeleton";

const FormSkeleton = () => {
 return (
  <div className="p-4 flex flex-col gap-5">
   <Skeleton className="w-full h-9" />
   <Skeleton className="w-full h-9" />
   <Skeleton className="w-full h-9" />
   <Skeleton className="w-full h-9" />
   <Skeleton className="w-full h-9" />
   <Skeleton className="w-full h-9" />
   <Skeleton className="w-full h-9" />
   <Skeleton className="w-full h-9" />
  </div>
 );
};

export default FormSkeleton;

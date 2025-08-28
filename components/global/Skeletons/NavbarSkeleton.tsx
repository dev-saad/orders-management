import { Skeleton } from "@/components/ui/skeleton";

const NavbarSkeleton = () => {
 return (
  <div className="flex flex-col gap-2">
   <Skeleton className="w-full h-8" />
   <Skeleton className="w-full h-6" />
   <Skeleton className="w-full h-6" />
   <Skeleton className="w-full h-6" />
   <Skeleton className="w-full h-6" />
  </div>
 );
};

export default NavbarSkeleton;

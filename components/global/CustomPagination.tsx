"use client";

import { useBuildHref } from "@/hooks/useBuildHref";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonVariants } from "../ui/button";
import {
 Pagination,
 PaginationContent,
 PaginationEllipsis,
 PaginationItem,
 PaginationNext,
 PaginationPrevious,
} from "../ui/pagination";
import InputWithLabel from "./InputWithLabel";

const CustomPagination = ({
 totalPages,
 hash,
 totalItems,
}: {
 totalPages: number;
 hash?: string;
 totalItems: number;
}) => {
 const searchParams = useSearchParams();
 const buildHref = useBuildHref();
 const [currentPage, setCurrentPage] = useState<number>(1);
 const router = useRouter();

 // useEffect(() => {
 //  if (currentPage > totalPages) {
 //   router.push(buildHref("page", totalPages));
 //  }
 // }, [searchParams, currentPage, totalPages, router, buildHref]);
 useEffect(() => {
  const page = Number(searchParams.get("page") || "1");
  if (!totalPages) {
   router.push(buildHref("page", 1, hash));
  } else {
   setCurrentPage(page);
  }
 }, [searchParams, totalPages, buildHref, hash, router]);

 const pagination = (c: number, m: number) => {
  const current = c,
   last = m,
   delta = 2,
   left = current - delta, // 1-2 = -1. 2-2 = 0, 3-2 = 1
   right = current + delta + 1, // 1+1=2 2+1=3 3+1 = 4
   range = [],
   rangeWithDots = [];
  let l;

  for (let i = 1; i <= last; i++) {
   if (i == 1 || i == last || (i >= left && i < right)) {
    range.push(i);
   }
  }

  for (const i of range) {
   if (l) {
    if (i - l === 2) {
     rangeWithDots.push(l + 1);
    } else if (i - l !== 1) {
     rangeWithDots.push("...");
    }
   }
   rangeWithDots.push(i);
   l = i;
  }

  return rangeWithDots;
 };

 return (
  <div className="flex flex-col gap-4 mt-6">
   <div className="flex items-center text-xs gap-2">
    Showing{" "}
    <InputWithLabel
     type="select"
     id={`filter-pageSize`}
     btnSize="sm"
     mainClass="w-20"
     // If you want to wire URL param by each group's name:
     updateParam={{ paramName: "pageSize" }}
     options={[
      {
       label: "40",
       value: "40",
      },
      {
       label: "100",
       value: "100",
      },
      {
       label: "250",
       value: "250",
      },
      {
       label: "500",
       value: "500",
      },
     ]}
    />
    <span className="whitespace-nowrap">out of {totalItems}</span>
   </div>
   <Pagination>
    <PaginationContent className="flex-col sm:flex-row">
     <PaginationPrevious
      href={buildHref("page", Math.max(currentPage - 1, 1), hash)}
      aria-disabled={currentPage <= 1}
      className={cn(
       currentPage <= 1 && "pointer-events-none",
       "hidden sm:flex"
      )}
      tabIndex={currentPage <= 1 ? -1 : undefined}
     />
     <div className="flex flex-wrap items-center justify-center gap-1">
      {pagination(currentPage, totalPages).map((item, idx) =>
       item === "..." ? (
        <PaginationEllipsis key={idx} />
       ) : (
        <PaginationItem key={`page-${item}-${idx}`}>
         <Link
          className={cn(
           buttonVariants({
            variant: item === currentPage ? "outline" : "ghost",
            size: "icon",
           }),
           "size-8"
          )}
          href={buildHref("page", item, hash)}>
          {item}
         </Link>
        </PaginationItem>
       )
      )}
     </div>
     <div className="flex gap-1">
      <PaginationPrevious
       href={buildHref("page", Math.max(currentPage - 1, 1), hash)}
       aria-disabled={currentPage <= 1}
       className={cn(
        currentPage <= 1 && "pointer-events-none",
        "flex sm:hidden"
       )}
       tabIndex={currentPage <= 1 ? -1 : undefined}
      />
      <PaginationNext
       href={buildHref("page", Math.min(currentPage + 1, totalPages), hash)}
       aria-disabled={currentPage >= totalPages}
       className={cn(currentPage >= totalPages && "pointer-events-none")}
       tabIndex={currentPage >= totalPages ? -1 : undefined}
      />
     </div>
    </PaginationContent>
   </Pagination>
  </div>
 );
};

export default CustomPagination;

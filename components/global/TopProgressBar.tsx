"use client";

import { useAnyLoading } from "@/lib/loading";
import { useEffect, useRef, useState } from "react";

export default function TopProgressBar() {
 const anyLoading = useAnyLoading();
 const [visible, setVisible] = useState(false);
 const hideTimer = useRef<number | null>(null);

 useEffect(() => {
  if (anyLoading) {
   if (hideTimer.current) window.clearTimeout(hideTimer.current);
   setVisible(true);
  } else {
   hideTimer.current = window.setTimeout(() => setVisible(false), 200);
  }
  return () => {
   if (hideTimer.current) window.clearTimeout(hideTimer.current);
  };
 }, [anyLoading]);

 if (!visible) return null;

 return (
  <>
   <div className="fixed left-0 right-0 top-0 z-[1000] h-[3px] overflow-hidden">
    <span className="block h-full w-1/3 animate-[progress_1.2s_ease-in-out_infinite]" />
   </div>
   <style jsx>{`
    span {
     background: linear-gradient(
      to right,
      rgba(59, 130, 246, 0.2),
      rgba(59, 130, 246, 1)
     );
    }
    @keyframes progress {
     0% {
      margin-left: -33%;
      width: 33%;
     }
     50% {
      margin-left: 33%;
      width: 50%;
     }
     100% {
      margin-left: 100%;
      width: 33%;
     }
    }
   `}</style>
  </>
 );
}

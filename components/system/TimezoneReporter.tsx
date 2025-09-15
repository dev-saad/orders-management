// components/system/TimezoneReporter.tsx
"use client";

import { useEffect } from "react";

/**
 * Posts the browser's IANA time zone (e.g. "Asia/Dhaka") to /api/tz once.
 * If the value changes, it updates the cookie.
 */
export default function TimezoneReporter() {
 useEffect(() => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  // Avoid spamming: only send if changed since last report
  const key = "reported-tz";
  const last = window.localStorage.getItem(key);
  if (last === tz) return;

  void fetch("/api/tz", {
   method: "POST",
   headers: { "content-type": "application/json" },
   body: JSON.stringify({ tz }),
   keepalive: true, // ok if the page is unloading
  }).then((res) => {
   if (res.ok) {
    window.localStorage.setItem(key, tz);
   }
  });
 }, []);

 return null;
}

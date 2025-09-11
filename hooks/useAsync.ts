"use client";

import { useLoading } from "@/lib/loading";
import { useCallback, useState } from "react";

/**
 * Wrap a promise-returning function and auto-manage a loading channel.
 * Returns a `run` function and a local `pending` boolean.
 */
export function useAsync<TArgs extends unknown[], TReturn>(
 fn: (...args: TArgs) => Promise<TReturn>,
 channel = "global"
) {
 const { begin, end } = useLoading();
 const [pending, setPending] = useState(false);

 const run = useCallback(
  async (...args: TArgs) => {
   begin(channel);
   setPending(true);
   try {
    return await fn(...args);
   } finally {
    end(channel);
    setPending(false);
   }
  },
  [begin, end, channel, fn]
 );

 return { run, pending };
}

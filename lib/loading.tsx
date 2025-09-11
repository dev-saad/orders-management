"use client";

import React, {
 createContext,
 useCallback,
 useContext,
 useMemo,
 useRef,
 useState,
} from "react";

type ChannelCounts = Map<string, number>;

type LoadingContextValue = {
 begin: (name?: string) => void;
 end: (name?: string) => void;
 reset: (name?: string) => void;
 counts: Readonly<ChannelCounts>;
};

const LoadingContext = createContext<LoadingContextValue | null>(null);

export function LoadingProvider({ children }: { children: React.ReactNode }) {
 const [tick, setTick] = useState(0);
 const countsRef = useRef<ChannelCounts>(new Map());

 const begin = useCallback((name = "global") => {
  const curr = countsRef.current.get(name) ?? 0;
  countsRef.current.set(name, curr + 1);
  setTick((t) => t + 1);
 }, []);

 const end = useCallback((name = "global") => {
  const curr = countsRef.current.get(name) ?? 0;
  const next = Math.max(0, curr - 1);
  if (next === 0) countsRef.current.delete(name);
  else countsRef.current.set(name, next);
  setTick((t) => t + 1);
 }, []);

 const reset = useCallback((name?: string) => {
  if (name) countsRef.current.delete(name);
  else countsRef.current.clear();
  setTick((t) => t + 1);
 }, []);

 const value = useMemo<LoadingContextValue>(
  () => ({ begin, end, reset, counts: countsRef.current }),
  [begin, end, reset, tick]
 );

 return (
  <LoadingContext.Provider value={value}>{children}</LoadingContext.Provider>
 );
}

export function useLoading() {
 const ctx = useContext(LoadingContext);
 if (!ctx) throw new Error("useLoading must be used inside <LoadingProvider>");
 return ctx;
}

export function useIsLoading(name = "global") {
 const { counts } = useLoading();
 return (counts.get(name) ?? 0) > 0;
}

export function useAnyLoading() {
 const { counts } = useLoading();
 for (const n of counts.values()) if (n > 0) return true;
 return false;
}

import { useCallback, useState } from "react";

type ApiState<T> = {
 loading: boolean;
 error: string | null;
 data: T | null;
 callApi: (...args: unknown[]) => Promise<T | void>;
};

export function useApi<T = unknown>(
 apiFn: (...args: unknown[]) => Promise<T>
): ApiState<T> {
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState<string | null>(null);
 const [data, setData] = useState<T | null>(null);

 const callApi = useCallback(
  async (...args: unknown[]) => {
   setLoading(true);
   setError(null);
   try {
    const result = await apiFn(...args);
    setData(result);
    return result;
   } catch (error: unknown) {
    setError(error instanceof Error ? error.message : "Unknown error");
   } finally {
    setLoading(false);
   }
  },
  [apiFn]
 );

 return { loading, error, data, callApi };
}

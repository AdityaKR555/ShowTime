import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/services/api";

// Runs an API call when the component opens and gives back { data, loading, error, reload }.
// `fetcher` should return a promise. `deps` decide when it runs again.
export default function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const requestId = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => {
    const current = ++requestId.current;
    setState((previous) => ({ ...previous, loading: true, error: "" }));
    try {
      const data = await fetcher();
      // Ignore answers from older requests (for example after a quick filter change).
      if (current === requestId.current) setState({ data, loading: false, error: "" });
    } catch (error) {
      if (current === requestId.current) setState({ data: null, loading: false, error: getErrorMessage(error) });
    }
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}

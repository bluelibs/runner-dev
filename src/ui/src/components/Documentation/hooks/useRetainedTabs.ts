import { useCallback, useState } from "react";

/** Let the current tab stay on screen while a newly opened tab loads. */
export function useRetainedTabs<T extends string>(requested: T | null) {
  const [visited, setVisited] = useState<ReadonlySet<T>>(() => new Set());
  const [ready, setReady] = useState<ReadonlySet<T>>(() => new Set());
  const [previous, setPrevious] = useState(requested);
  const switching =
    requested !== null &&
    !ready.has(requested) &&
    previous !== null &&
    ready.has(previous);
  const visible = switching ? previous : requested;

  if (visible !== previous) setPrevious(visible);
  if (requested !== null && !visited.has(requested))
    setVisited(new Set([...visited, requested]));

  const markReady = useCallback((tab: T) => {
    setReady((current) =>
      current.has(tab) ? current : new Set([...current, tab])
    );
  }, []);

  return { visited, visible, switching, markReady };
}

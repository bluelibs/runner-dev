import { RuntimeHint } from "./RuntimeHint";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { EXECUTION_STATUS_META } from "../../../../durable/shared/statuses";
import type { StudioExecutionSummary } from "../../../../durable/shared/types";
import { timeAgo, truncateId } from "../format";

export function ExecutionList({
  executions,
  selectedId,
  onSelect,
  now,
  renderRow,
  resultsKey,
  canPage,
  hasMore = false,
  loading = false,
  loadingMore = false,
  onLoadMore,
  loadedCount = executions.length,
  filtered = false,
  startOffset = 0,
  hasPrevious = false,
  onLoadPrevious,
  error,
  onRefresh,
  showErrorNotice = true,
}: {
  executions: StudioExecutionSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  now: number;
  renderRow?: (execution: StudioExecutionSummary) => ReactNode;
  resultsKey?: string;
  canPage: boolean;
  hasMore?: boolean;
  loading?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  loadedCount?: number;
  filtered?: boolean;
  startOffset?: number;
  hasPrevious?: boolean;
  onLoadPrevious?: () => void;
  error?: string | null;
  onRefresh?: () => void;
  showErrorNotice?: boolean;
}) {
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const previousOffset = useRef(startOffset);
  const previousResultsKey = useRef(resultsKey);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(800);
  const rowHeight = 58;
  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - 5);
  const end = Math.min(
    executions.length,
    start + Math.ceil(height / rowHeight) + 10
  );
  useLayoutEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    root.scrollTop =
      resultsKey === previousResultsKey.current
        ? Math.max(
            0,
            root.scrollTop - (startOffset - previousOffset.current) * rowHeight
          )
        : 0;
    previousResultsKey.current = resultsKey;
    previousOffset.current = startOffset;
    setScrollTop(root.scrollTop);
  }, [resultsKey, startOffset]);
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const observer = new ResizeObserver(() => setHeight(root.clientHeight));
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !canPage || !hasMore || loadingMore || !onLoadMore || error)
      return;
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoadMore();
      },
      { root: target.closest(".exec-scroll"), rootMargin: "160px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [canPage, hasMore, loadingMore, onLoadMore, error]);

  return (
    <div
      className={renderRow ? "exec-scroll latest-list" : "exec-scroll"}
      ref={scrollRef}
      aria-busy={loading}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      {hasPrevious ? (
        <button
          className="load-more-btn"
          disabled={!canPage || loadingMore}
          onClick={onLoadPrevious}
        >
          Load newer runs
        </button>
      ) : null}
      {resultsKey === undefined ? null : executions.length === 0 ? (
        <div className="empty-list">
          <p className="empty-title">
            {filtered ? "No matching executions" : "No executions yet"}
          </p>
          <p className="empty-sub">
            {filtered
              ? hasMore
                ? "Searching older pages as you scroll."
                : "Try a broader search or remove a filter."
              : "Start a workflow to watch it move through steps, sleeps and signals."}
          </p>
          {!error && !hasMore && <RuntimeHint />}
        </div>
      ) : (
        <ul className="exec-list">
          <li
            aria-hidden="true"
            style={{ height: start * rowHeight, flexShrink: 0 }}
          />
          {executions.slice(start, end).map((execution) => {
            const meta = EXECUTION_STATUS_META[execution.status];
            return (
              <li
                key={execution.id}
                style={{ height: rowHeight, flexShrink: 0 }}
              >
                {renderRow ? (
                  renderRow(execution)
                ) : (
                  <button
                    type="button"
                    className={`exec-row${
                      execution.id === selectedId ? " selected" : ""
                    }`}
                    onClick={() => onSelect(execution.id)}
                  >
                    <span className={`status-dot tone-${meta.tone}`} />
                    <span className="exec-main">
                      <span className="exec-title">
                        <span className="exec-title-text">
                          {execution.workflowTitle}
                        </span>
                        {execution.workflowVersion !== undefined ? (
                          <span className="version-badge">
                            v{execution.workflowVersion}
                          </span>
                        ) : null}
                        {execution.resetFromExecutionId ? (
                          <span className="micro-badge">branch</span>
                        ) : null}
                        {execution.historyCollectedAt ? (
                          <span className="micro-badge">collected</span>
                        ) : null}
                      </span>
                      <span className="exec-sub">
                        <code>{truncateId(execution.id, 10)}</code>
                        {" · "}
                        {execution.position ?? meta.label}
                      </span>
                    </span>
                    <span className="exec-time">
                      {timeAgo(execution.updatedAt, now)}
                    </span>
                  </button>
                )}
              </li>
            );
          })}
          <li
            aria-hidden="true"
            style={{
              height: (executions.length - end) * rowHeight,
              flexShrink: 0,
            }}
          />
        </ul>
      )}
      <div ref={loadMoreRef} className="exec-load-zone" aria-live="polite">
        {error && showErrorNotice ? (
          <button type="button" className="load-more-btn" onClick={onRefresh}>
            {error} · Retry
          </button>
        ) : null}
        {hasMore ? (
          <button
            type="button"
            className="load-more-btn"
            disabled={!canPage || loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore ? "Loading older runs…" : "Load older runs"}
          </button>
        ) : loadedCount > 0 ? (
          <span>End of results · {startOffset + loadedCount} runs</span>
        ) : null}
      </div>
    </div>
  );
}

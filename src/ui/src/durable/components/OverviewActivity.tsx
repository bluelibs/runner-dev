import { EXECUTION_STATUS_META } from "../../../../durable/shared/statuses";
import type { useExecutionFeed } from "../executionFeed";
import { timeAgo, truncateId } from "../format";
import { ExecutionList } from "./ExecutionList";
import { StatusPill } from "./StatusPill";

export function OverviewActivity({
  feed,
  now,
  onOpenExecution,
  onBrowse,
}: {
  feed: ReturnType<typeof useExecutionFeed>;
  now: number;
  onOpenExecution: (id: string) => void;
  onBrowse: () => void;
}) {
  return (
    <article className="dashboard-panel latest-panel">
      <header className="latest-head panel-head">
        <div>
          <h2>Latest activity</h2>
          <p>
            {feed.executions.length} matching loaded execution
            {feed.executions.length === 1 ? "" : "s"}
          </p>
        </div>
        <button type="button" className="btn ghost small" onClick={onBrowse}>
          Browse execution history →
        </button>
      </header>
      <ExecutionList
        executions={feed.executions}
        selectedId={null}
        onSelect={onOpenExecution}
        now={now}
        resultsKey={feed.resultsKey}
        canPage={feed.canPage}
        loading={feed.loading}
        loadingMore={feed.loadingMore}
        hasMore={feed.hasMore}
        hasPrevious={feed.hasPrevious}
        startOffset={feed.startOffset}
        onLoadMore={feed.loadMore}
        onLoadPrevious={feed.loadPrevious}
        error={feed.error}
        showErrorNotice={false}
        filtered={feed.filtered}
        renderRow={(execution) => (
          <button
            type="button"
            className="latest-row"
            onClick={() => onOpenExecution(execution.id)}
          >
            <span className="latest-identity">
              <StatusPill status={execution.status} showDot={false} />
              <span>
                <strong>
                  {execution.workflowTitle}
                  {execution.workflowVersion !== undefined
                    ? ` · v${execution.workflowVersion}`
                    : ""}
                </strong>
                <code>{truncateId(execution.id, 18)}</code>
              </span>
            </span>
            <span className="latest-position">
              {execution.position ??
                EXECUTION_STATUS_META[execution.status].label}
            </span>
            <time>{timeAgo(execution.updatedAt, now)}</time>
            <span className="latest-arrow" aria-hidden="true">
              ↗
            </span>
          </button>
        )}
      />
    </article>
  );
}

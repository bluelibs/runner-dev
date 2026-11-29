import { useRef, useState } from "react";
import { useWorkflowFeed } from "../workflowFeed";
import type { StudioWorkflow } from "../../../../durable/shared/types";
import { WorkflowNavigation } from "./WorkflowNavigation";
import { WORKFLOW_SEARCH_THRESHOLD } from "../workflowCatalog";
import type { ExecutionShortcut } from "../dashboard";

export type StudioView = "catalog" | "overview" | "executions" | "schedules";

export function Sidebar({
  workflows,
  view,
  onView,
  workflowFilter,
  onWorkflowFilter,
  counts,
  totalExecutionCount,
  hasMoreExecutions,
  stuckCount,
  stuckAvailable = true,
  onStatusSelect,
  onRecover,
  recovering,
}: {
  workflows: StudioWorkflow[];
  view: StudioView;
  onView: (view: StudioView) => void;
  workflowFilter: string | null;
  onWorkflowFilter: (key: string | null) => void;
  counts: { total: number; live: number; failed: number };
  totalExecutionCount?: number;
  hasMoreExecutions?: boolean;
  stuckCount: number;
  stuckAvailable?: boolean;
  onStatusSelect: (status: ExecutionShortcut) => void;
  onRecover: () => void;
  recovering: boolean;
}) {
  const catalogToggle = useRef<HTMLButtonElement>(null);
  const [catalogExpanded, setCatalogExpanded] = useState(false);
  const [workflowQuery, setWorkflowQuery] = useState("");
  const feed = useWorkflowFeed(workflows, workflowQuery);
  const visibleWorkflows = feed.workflows;
  const searchable = feed.total > WORKFLOW_SEARCH_THRESHOLD;
  const displayedExecutionCount = totalExecutionCount ?? counts.total;
  const executionCountIsLowerBound =
    totalExecutionCount === undefined && hasMoreExecutions;

  function selectWorkflow(key: string | null) {
    onWorkflowFilter(key);
    setCatalogExpanded(false);
    if (window.innerWidth <= 920) catalogToggle.current?.focus();
  }

  return (
    <aside className={`sidebar${catalogExpanded ? " catalog-expanded" : ""}`}>
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 32 32">
            <rect x="4" y="4" width="10" height="10" rx="2.5" fill="#5e6ad2" />
            <rect x="18" y="4" width="10" height="10" rx="5" fill="#38bdf8" />
            <rect x="4" y="18" width="10" height="10" rx="5" fill="#34d399" />
            <rect
              x="18"
              y="18"
              width="10"
              height="10"
              rx="2.5"
              fill="#f59e0b"
            />
          </svg>
        </span>
        <span className="brand-text">
          <strong>Durable Workflows</strong>
          <em>Runner Dev</em>
        </span>
        <span className="conn-dot" title="Live runtime" />
      </div>

      <nav className="side-nav" aria-label="Views">
        <button
          type="button"
          className={`side-link${view === "overview" ? " active" : ""}`}
          onClick={() => onView("overview")}
        >
          <span className="side-link-label">Overview</span>
          <span className="live-nav-mark" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`side-link${view === "catalog" ? " active" : ""}`}
          onClick={() => onView("catalog")}
        >
          <span className="side-link-label">Workflow catalog</span>
        </button>
        <button
          type="button"
          className={`side-link${view === "executions" ? " active" : ""}`}
          onClick={() => onView("executions")}
        >
          <span className="side-link-label">Executions</span>
          <span
            className="count"
            title={
              hasMoreExecutions
                ? totalExecutionCount === undefined
                  ? `${counts.total} executions loaded; older runs are available`
                  : `${counts.total} of ${totalExecutionCount} executions loaded`
                : `${displayedExecutionCount} executions`
            }
          >
            {displayedExecutionCount}
            {executionCountIsLowerBound ? "+" : ""}
          </span>
        </button>
        <button
          type="button"
          className={`side-link${view === "schedules" ? " active" : ""}`}
          onClick={() => onView("schedules")}
        >
          <span className="side-link-label">Schedules</span>
        </button>
      </nav>

      <nav className="side-stats" aria-label="Execution status shortcuts">
        <button
          type="button"
          className="stat"
          onClick={() => onStatusSelect("live")}
        >
          <span className="stat-num">{counts.live}</span>
          <span className="stat-label">Live</span>
        </button>
        <button
          type="button"
          className="stat"
          onClick={() => onStatusSelect("failed")}
        >
          <span className={`stat-num${counts.failed > 0 ? " bad" : ""}`}>
            {counts.failed}
          </span>
          <span className="stat-label">Failed</span>
        </button>
        <button
          type="button"
          className="stat"
          onClick={() => onStatusSelect("compensation_failed")}
        >
          <span className={`stat-num${stuckCount > 0 ? " warn" : ""}`}>
            {stuckAvailable ? stuckCount : "—"}
          </span>
          <span className="stat-label">Stuck</span>
        </button>
      </nav>

      <button
        type="button"
        ref={catalogToggle}
        className="btn ghost small mobile-workflow-toggle"
        aria-expanded={catalogExpanded}
        aria-controls="durable-workflow-navigation"
        onClick={() => setCatalogExpanded((open) => !open)}
      >
        {catalogExpanded ? "Hide workflows" : "Browse workflows"}
      </button>
      <div
        id="durable-workflow-navigation"
        className="side-section workflows-section"
      >
        <div className="side-heading-row">
          <p className="side-heading">Workflows</p>
          {searchable ? (
            <span
              aria-label={`Showing ${visibleWorkflows.length} of ${feed.total} workflows`}
            >
              {visibleWorkflows.length}/{feed.total}
            </span>
          ) : null}
        </div>
        {searchable ? (
          <label className="side-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={workflowQuery}
              onChange={(event) => setWorkflowQuery(event.target.value)}
              placeholder="Find workflow…"
              aria-label="Search workflows"
            />
            {workflowQuery ? (
              <button
                type="button"
                onClick={() => setWorkflowQuery("")}
                aria-label="Clear workflow search"
              >
                ×
              </button>
            ) : null}
          </label>
        ) : null}
        <button
          type="button"
          className={`side-link small${
            workflowFilter === null ? " active" : ""
          }`}
          onClick={() => selectWorkflow(null)}
        >
          All workflows
        </button>
        <WorkflowNavigation
          key={workflowQuery}
          workflows={visibleWorkflows}
          selectedKey={workflowFilter}
          onSelect={selectWorkflow}
          query={workflowQuery}
          hasMore={feed.nextCursor !== null && !feed.error}
          loading={feed.loading}
          onLoadMore={feed.loadMore}
          offset={feed.offset}
          onLoadPrevious={feed.loadPrevious}
        />
        {feed.error ? (
          <button className="load-more-btn" onClick={feed.retry}>
            {feed.error} Retry
          </button>
        ) : null}
      </div>

      <div className="side-foot">
        <button
          type="button"
          className="btn ghost small full"
          disabled={recovering}
          onClick={onRecover}
          title="Resume orphaned executions"
        >
          {recovering ? "Recovering…" : "Recover orphans"}
        </button>
        <p className="demo-note">
          <a href="/docs">← Documentation</a>
        </p>
      </div>
    </aside>
  );
}

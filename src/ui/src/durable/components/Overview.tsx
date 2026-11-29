import { useMemo, type RefObject } from "react";
import type {
  StudioExecutionSummary,
  StudioSchedule,
  StudioWorkflow,
} from "../../../../durable/shared/types";
import {
  buildDashboardModel,
  type DashboardInsight,
  type DashboardStatusFilter,
} from "../dashboard";
import type { useExecutionFeed } from "../executionFeed";
import { timeAgo } from "../format";
import { ActivityChart, StatusMixChart } from "./DashboardCharts";
import { OverviewActivity } from "./OverviewActivity";
import { WorkflowSelect } from "./WorkflowSelect";

const FILTERS: Array<{ id: DashboardStatusFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "live", label: "Live" },
  { id: "sleeping", label: "Waiting" },
  { id: "paused", label: "Paused" },
  { id: "failed", label: "Failed" },
  { id: "compensation_failed", label: "Stuck" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

export function Overview({
  supportsPause = false,
  onBrowse,
  schedulesAvailable = true,
  stuckAvailable = true,
  executionFeed,
  schedules,
  stuck,
  workflows,
  workflowFilter,
  onWorkflowFilter,
  onOpenExecution,
  onInsightSelect,
  onStart,
  searchRef,
  now,
  query,
  onQueryChange,
  status,
  onStatusChange,
}: {
  supportsPause?: boolean;
  onBrowse: () => void;
  schedulesAvailable?: boolean;
  stuckAvailable?: boolean;
  executionFeed: ReturnType<typeof useExecutionFeed>;
  schedules: StudioSchedule[];
  stuck: StudioExecutionSummary[];
  workflows: StudioWorkflow[];
  workflowFilter: string | null;
  onWorkflowFilter: (workflowKey: string | null) => void;
  onOpenExecution: (executionId: string) => void;
  onInsightSelect: (target: NonNullable<DashboardInsight["target"]>) => void;
  onStart: () => void;
  searchRef: RefObject<HTMLInputElement>;
  now: number;
  query: string;
  onQueryChange: (query: string) => void;
  status: DashboardStatusFilter;
  onStatusChange: (status: DashboardStatusFilter) => void;
}) {
  const {
    executions,
    error,
    updatedAt: refreshedAt,
    totalCount: totalExecutionCount,
    hasMore: hasMoreExecutions,
    resultsWorkflowKey: shownWorkflow,
  } = executionFeed;
  const filteredIds = useMemo(
    () => new Set(executions.map((execution) => execution.id)),
    [executions]
  );
  const visibleWorkflows = shownWorkflow
    ? workflows.filter((workflow) => workflow.key === shownWorkflow)
    : workflows;
  const visibleSchedules = shownWorkflow
    ? schedules.filter((schedule) => schedule.workflowKey === shownWorkflow)
    : schedules;
  const model = useMemo(
    () =>
      buildDashboardModel({
        executions,
        schedules: visibleSchedules,
        stuck: stuck.filter((execution) => filteredIds.has(execution.id)),
        workflows: visibleWorkflows,
        nowMs: now,
      }),
    [executions, filteredIds, now, stuck, visibleSchedules, visibleWorkflows]
  );
  const historyAvailable = refreshedAt !== null;

  return (
    <div className="overview">
      <header className="overview-head">
        <div>
          <p className="overview-kicker">
            <span /> Runtime intelligence
          </p>
          <h1>See what changed. Know what matters.</h1>
          <p className="overview-intro">
            Live workflow health, recent movement and operator signals in one
            view.
          </p>
        </div>
        <div className="overview-head-actions">
          <span className="sync-state">
            <i />{" "}
            {error
              ? "Execution data is stale"
              : refreshedAt === null
              ? "Waiting for execution data"
              : `Executions updated ${timeAgo(
                  new Date(refreshedAt).toISOString(),
                  now
                )}`}
          </span>
          <button type="button" className="btn primary" onClick={onStart}>
            + Start execution
          </button>
        </div>
      </header>

      <section className="overview-controls" aria-label="Dashboard filters">
        <label className="overview-search">
          <span aria-hidden="true">⌕</span>
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Find execution by exact ID…"
            aria-label="Search dashboard"
          />
          <kbd>/</kbd>
        </label>
        <WorkflowSelect
          compact
          workflows={workflows}
          value={workflowFilter ?? ""}
          onChange={onWorkflowFilter}
          onClear={() => onWorkflowFilter(null)}
        />
        <div
          className="overview-filter-row"
          role="tablist"
          aria-label="Status filter"
        >
          {FILTERS.filter(
            (filter) => supportsPause || filter.id !== "paused"
          ).map((filter) => (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={status === filter.id}
              className={status === filter.id ? "active" : ""}
              onClick={() => onStatusChange(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      <p className="overview-scope">
        {refreshedAt === null
          ? "Execution metrics are unavailable until history loads."
          : `Execution metrics describe ${executions.length} loaded runs${
              hasMoreExecutions ? "; older history is available" : ""
            }.`}
      </p>
      <section className="metric-grid" aria-label="Key metrics">
        {historyAvailable ? (
          <>
            <Metric
              label={
                totalExecutionCount === null
                  ? "Executions loaded"
                  : "Total executions"
              }
              value={
                totalExecutionCount ??
                `${model.metrics.total}${hasMoreExecutions ? "+" : ""}`
              }
              detail={
                totalExecutionCount === null
                  ? hasMoreExecutions
                    ? "older runs available"
                    : `${model.metrics.live} live now`
                  : `${model.metrics.total} loaded · ${model.metrics.live} live`
              }
              tone="blue"
            />
            <Metric
              label="Success rate"
              value={
                model.metrics.successRate === null
                  ? "—"
                  : `${model.metrics.successRate}%`
              }
              detail={
                model.metrics.successRate === null
                  ? "no completed, failed, or cancelled runs loaded"
                  : "of loaded finished runs"
              }
              tone="green"
            />
            <Metric
              label="Needs attention"
              value={
                stuckAvailable
                  ? model.metrics.needsAttention
                  : `${model.metrics.failed}+`
              }
              detail={`${model.metrics.failed} failed · ${
                stuckAvailable
                  ? `${model.metrics.stuck} stuck`
                  : "stuck data unavailable"
              } in loaded runs`}
              tone={model.metrics.needsAttention > 0 ? "red" : "green"}
            />
          </>
        ) : null}
        <Metric
          label="Active schedules"
          value={schedulesAvailable ? model.metrics.activeSchedules : "—"}
          detail={
            schedulesAvailable
              ? `${model.metrics.pausedSchedules} paused`
              : "schedule data unavailable"
          }
          tone="amber"
        />
      </section>

      <section className="insight-strip" aria-label="Insights">
        {model.insights
          .filter((insight) =>
            insight.label === "Automation"
              ? schedulesAvailable
              : historyAvailable && (insight.label !== "Flow" || stuckAvailable)
          )
          .map(({ label, tone, title, detail, target }) => (
            <article key={label} className={`insight-card ${tone}`}>
              <p>{label}</p>
              {target ? (
                <button
                  type="button"
                  className="insight-link"
                  onClick={() => onInsightSelect(target)}
                >
                  {title} <span aria-hidden="true">↗</span>
                </button>
              ) : (
                <strong>{title}</strong>
              )}
              <span>{detail}</span>
            </article>
          ))}
      </section>

      {historyAvailable ? (
        <>
          <section className="dashboard-chart-grid">
            <article className="dashboard-panel activity-panel">
              <PanelHead
                title="Execution activity"
                detail="Loaded runs created in the last 6 hours"
              />
              <ActivityChart activity={model.activity} />
            </article>
            <article className="dashboard-panel">
              <PanelHead title="Status mix" detail="Current loaded view" />
              <StatusMixChart statusMix={model.statusMix} />
            </article>
          </section>

          <section className="dashboard-bottom-grid">
            <OverviewActivity
              feed={executionFeed}
              now={now}
              onOpenExecution={onOpenExecution}
              onBrowse={onBrowse}
            />

            <article className="dashboard-panel workflow-panel">
              <PanelHead
                title="Workflow health"
                detail="Across loaded finished runs"
              />
              <div className="workflow-health-list">
                {model.workflowHealth.map((workflow) => (
                  <button
                    key={workflow.key}
                    type="button"
                    onClick={() => onWorkflowFilter(workflow.key)}
                  >
                    <span>
                      <strong>{workflow.title}</strong>
                      <em>
                        {workflow.total} total · {workflow.live} live
                      </em>
                    </span>
                    <span className="health-value">
                      {workflow.successRate === null
                        ? "—"
                        : `${workflow.successRate}%`}
                    </span>
                    <span className="health-track">
                      <i style={{ width: `${workflow.successRate ?? 0}%` }} />
                    </span>
                  </button>
                ))}
              </div>
            </article>
          </section>
        </>
      ) : null}
    </div>
  );
}

function Metric({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string | number;
  detail: string;
  tone: string;
}) {
  return (
    <article className={`metric-card ${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

function PanelHead({ title, detail }: { title: string; detail: string }) {
  return (
    <header className="panel-head">
      <div>
        <h2>{title}</h2>
        <p>{detail}</p>
      </div>
    </header>
  );
}

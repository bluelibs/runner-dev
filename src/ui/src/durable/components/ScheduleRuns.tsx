import { LoadingSkeleton } from "../../components/LoadingSkeleton";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { StudioSchedule } from "../../../../durable/shared/types";
import type { StudioApi } from "../api";
import { useHistoryQuery } from "../../components/Documentation/hooks/useHistoryQuery";
import { formatDateTime } from "../format";
import { Modal } from "./Modal";
import { StatusPill } from "./StatusPill";

export function ScheduleRuns({
  api,
  id,
  schedule,
  onOpen,
  onClose,
}: {
  api: StudioApi;
  id: string;
  schedule?: StudioSchedule;
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const [cursors, setCursors] = useState<Array<string | undefined>>([
    undefined,
  ]);
  const [revision, refresh] = useState(0);
  const load = useCallback(
    async () => ({
      page: await api.listScheduleRuns(id, cursors.at(-1)),
      cursors,
    }),
    [api, id, cursors]
  );
  const { snapshot, failure, pending } = useHistoryQuery(
    load,
    {
      active: cursors.length === 1,
      refreshKey: revision,
      pollInterval: 5000,
    },
    { debounceMs: 0, retainKey: id }
  );
  const shownCursors = snapshot?.cursors;
  const page = snapshot?.page;
  const next = page?.nextCursor;
  const loadingPage =
    pending ||
    (shownCursors !== undefined && shownCursors !== cursors && !failure);
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [shownCursors]);

  return (
    <Modal title="Schedule runs" subtitle={id} onClose={onClose}>
      <div className="schedule-runs-body">
        {schedule && <ScheduleDetails schedule={schedule} />}
        <h3>Retained runs</h3>
        {failure && (
          <p role="alert">
            {failure}{" "}
            <button
              className="btn ghost small"
              onClick={() => refresh(revision + 1)}
            >
              Retry
            </button>
          </p>
        )}
        {!snapshot && !failure && (
          <LoadingSkeleton label="Loading runs" layout="detail" />
        )}
        {page &&
          (page.executions.length ? (
            <ul
              className="schedule-runs-list"
              ref={list}
              aria-busy={loadingPage}
            >
              {page.executions.map((run) => (
                <li key={run.id}>
                  <button onClick={() => onOpen(run.id)}>
                    <span>
                      <strong>{formatDateTime(run.createdAt)}</strong>
                      <code>{run.id}</code>
                    </span>
                    <StatusPill status={run.status} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {next || (shownCursors?.length ?? 1) > 1
                ? "No runs in this part of the retained history."
                : "No retained runs for this schedule."}
            </p>
          ))}
        {shownCursors && page && (
          <div className="schedule-runs-pagination">
            <span role="status">
              {loadingPage
                ? "Loading history…"
                : `Page ${shownCursors.length} · ${page.executions.length} ${
                    page.executions.length === 1 ? "run" : "runs"
                  }`}
            </span>
            <div className="schedule-actions">
              <button
                type="button"
                className="btn ghost small"
                disabled={loadingPage || shownCursors.length === 1}
                onClick={() => setCursors(shownCursors.slice(0, -1))}
              >
                Newer runs
              </button>
              <button
                type="button"
                className="btn ghost small"
                disabled={loadingPage || !next}
                onClick={() => next && setCursors([...shownCursors, next])}
              >
                Older runs
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function ScheduleDetails({ schedule }: { schedule: StudioSchedule }) {
  return (
    <dl className="schedule-inspection-details">
      <div>
        <dt>Workflow</dt>
        <dd>
          {schedule.workflowTitle}
          {schedule.workflowVersion !== undefined && (
            <>
              {" "}
              <span className="version-badge">v{schedule.workflowVersion}</span>
            </>
          )}
        </dd>
      </div>
      <div>
        <dt>{schedule.type === "cron" ? "Cron" : "Interval"}</dt>
        <dd>
          <code>{schedule.pattern}</code>
          {schedule.timezone && ` · ${schedule.timezone}`}
        </dd>
      </div>
      <div>
        <dt>Next start</dt>
        <dd>
          {schedule.status === "paused"
            ? "Paused"
            : formatDateTime(schedule.nextRun)}
        </dd>
      </div>
      <div>
        <dt>Last start</dt>
        <dd>{formatDateTime(schedule.lastRun)}</dd>
      </div>
    </dl>
  );
}

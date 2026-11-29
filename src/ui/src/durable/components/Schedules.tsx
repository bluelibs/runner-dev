import { RuntimeHint } from "./RuntimeHint";
import { LoadingSkeleton } from "../../components/LoadingSkeleton";
import { useEffect, useMemo, useState } from "react";
import type { StudioSchedule } from "../../../../durable/shared/types";
import { formatDateTime } from "../format";
import { ConfirmDialog } from "./Modal";
import { ScheduleModal } from "./ScheduleModal";

export function Schedules({
  schedules,
  busy,
  loading = false,
  available = true,
  dialogsAllowed = true,
  now: _now,
  onViewRuns,
  onUpdate,
  onPreview,
  onPause,
  onResume,
  onRemove,
}: {
  schedules: StudioSchedule[];
  busy: boolean;
  loading?: boolean;
  available?: boolean;
  dialogsAllowed?: boolean;
  now: number;
  onViewRuns: (id: string) => void;
  onUpdate: (id: string, body: Record<string, unknown>) => Promise<void>;
  onPreview: (body: Record<string, unknown>) => Promise<string[]>;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [editing, setEditing] = useState<StudioSchedule | null>(null);
  const [deleting, setDeleting] = useState<StudioSchedule | null>(null);
  useEffect(() => {
    if (!dialogsAllowed) {
      setEditing(null);
      setDeleting(null);
    }
  }, [dialogsAllowed]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [visibleLimit, setVisibleLimit] = useState(40);
  void _now;
  const statuses = useMemo(
    () =>
      [
        ...new Set([
          ...schedules.map((schedule) => schedule.status),
          ...(status === "all" ? [] : [status]),
        ]),
      ].sort(),
    [schedules, status]
  );
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return schedules.filter((schedule) => {
      if (status !== "all" && schedule.status !== status) return false;
      if (needle === "") return true;
      return [
        schedule.id,
        schedule.workflowKey,
        schedule.workflowTitle,
        schedule.type,
        schedule.pattern,
        schedule.status,
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(needle);
    });
  }, [query, schedules, status]);
  const visible = filtered.slice(0, visibleLimit);
  const showScaleTools =
    schedules.length > 5 || query !== "" || status !== "all";

  useEffect(() => setVisibleLimit(40), [query, schedules.length, status]);

  return (
    <div className="schedules">
      <p className="schedule-intro muted">
        Cron and interval schedules defined by the application.
      </p>
      {showScaleTools ? (
        <div className="schedule-toolbar">
          <label className="schedule-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${schedules.length} schedules…`}
              aria-label="Search schedules"
            />
          </label>
          <select
            className="overview-select"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter schedules by status"
          >
            <option value="all">All statuses</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {query || status !== "all" ? (
            <button
              className="btn ghost small"
              onClick={() => {
                setQuery("");
                setStatus("all");
              }}
            >
              Clear filters
            </button>
          ) : null}
          <span className="schedule-result-count">
            {visible.length} of {filtered.length}
          </span>
        </div>
      ) : null}
      {schedules.length === 0 && loading && !available ? (
        <LoadingSkeleton label="Loading schedules" layout="detail" />
      ) : schedules.length === 0 ? (
        <div className="empty-list">
          <p className="empty-title">
            {available
              ? "No recurring schedules in this runtime"
              : "Schedules have not loaded"}
          </p>
          <p className="empty-sub">
            The application registers its recurring schedules with the runtime
            that owns them.
          </p>
          {available && <RuntimeHint />}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-list">
          <p className="empty-title">No matching schedules</p>
          <p className="empty-sub">Try a broader search or another status.</p>
        </div>
      ) : (
        <>
          <ul className="schedule-list">
            {visible.map((schedule) => (
              <li key={schedule.id} className="schedule-row">
                <button
                  type="button"
                  className="schedule-inspect"
                  aria-label={`View runs for ${schedule.id}`}
                  onClick={() => onViewRuns(schedule.id)}
                >
                  <span className="schedule-main">
                    <span className="schedule-id">
                      <code>{schedule.id}</code>
                    </span>
                    <span className="schedule-sub">
                      {schedule.workflowTitle}
                      {schedule.workflowVersion !== undefined ? (
                        <>
                          {" "}
                          <span className="version-badge">
                            v{schedule.workflowVersion}
                          </span>
                        </>
                      ) : null}{" "}
                      · {schedule.type} <code>{schedule.pattern}</code>
                      {schedule.timezone && ` · ${schedule.timezone}`}
                    </span>
                    <span className="schedule-times">
                      next {formatDateTime(schedule.nextRun)} · last{" "}
                      {formatDateTime(schedule.lastRun)}
                    </span>
                  </span>
                  <span className="schedule-inspect-action" aria-hidden="true">
                    View runs →
                  </span>
                </button>
                <div className="schedule-row-controls">
                  <span
                    className={`tag tone-${
                      schedule.status === "active" ? "success" : "neutral"
                    }`}
                  >
                    {schedule.status}
                  </span>
                  <div className="schedule-actions">
                    <button
                      type="button"
                      className="btn small ghost"
                      disabled={busy}
                      onClick={() => setEditing(schedule)}
                    >
                      Edit
                    </button>
                    {schedule.status === "active" ? (
                      <button
                        type="button"
                        className="btn small ghost"
                        disabled={busy}
                        onClick={() => onPause(schedule.id)}
                      >
                        Pause
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn small ghost"
                        disabled={busy}
                        onClick={() => onResume(schedule.id)}
                      >
                        Resume
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn small danger-ghost"
                      disabled={busy}
                      onClick={() => setDeleting(schedule)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {visible.length < filtered.length ? (
            <div className="schedule-load-more">
              <button
                type="button"
                className="btn ghost"
                onClick={() => setVisibleLimit((current) => current + 40)}
              >
                Show {Math.min(40, filtered.length - visible.length)} more
                schedules
              </button>
            </div>
          ) : null}
        </>
      )}
      {dialogsAllowed && deleting ? (
        <ConfirmDialog
          title="Delete schedule"
          message={`Delete ${deleting.id} for ${deleting.workflowTitle}? Future scheduled starts will stop. Existing executions will continue.`}
          confirmLabel="Delete schedule"
          danger
          onConfirm={() => {
            onRemove(deleting.id);
            setDeleting(null);
          }}
          onClose={() => setDeleting(null)}
        />
      ) : null}
      {dialogsAllowed && editing ? (
        <ScheduleModal
          schedule={editing}
          busy={busy}
          onPreview={onPreview}
          onSave={async (body) => {
            await onUpdate(editing.id, body);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

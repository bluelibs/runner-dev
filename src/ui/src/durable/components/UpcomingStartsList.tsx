import { useEffect, useState } from "react";
import type {
  UpcomingStart,
  UpcomingStarts,
} from "../../../../durable/shared/types";
import { LoadingSkeleton } from "../../components/LoadingSkeleton";
import { formatDateTime } from "../format";
import { Modal } from "./Modal";

export function UpcomingStartsList({
  data,
  loading,
  onViewRuns,
  dialogsAllowed,
}: {
  data: UpcomingStarts | null;
  loading: boolean;
  onViewRuns: (id: string) => void;
  dialogsAllowed: boolean;
}) {
  const [selectedStart, setSelectedStart] = useState<UpcomingStart | null>(
    null
  );
  useEffect(() => {
    if (!dialogsAllowed) setSelectedStart(null);
  }, [dialogsAllowed]);

  return (
    <section aria-label="Upcoming starts" className="upcoming-starts">
      <p className="schedule-intro muted">
        Pending one-time runs and the next start of each active recurring
        schedule due within seven days. Times are local.
      </p>
      {data ? (
        data.total ? (
          <>
            <ul className="schedule-list">
              {data.starts.map((start) => {
                const oneTime = start.kind === "one-time";
                const fireAt = formatDateTime(start.fireAt);
                return (
                  <li
                    className="schedule-row"
                    key={start.kind + ":" + start.id}
                  >
                    <button
                      type="button"
                      className="schedule-inspect"
                      aria-label={
                        oneTime
                          ? `View details for ${start.workflowKey} at ${fireAt}`
                          : `View runs for ${start.id} from upcoming starts`
                      }
                      onClick={() =>
                        oneTime ? setSelectedStart(start) : onViewRuns(start.id)
                      }
                    >
                      <span className="schedule-main">
                        <strong>
                          <StartWorkflow start={start} />
                        </strong>
                        <span className="schedule-sub">
                          {oneTime
                            ? "One-time run"
                            : `Recurring · ${start.kind} · ${start.id}`}
                        </span>
                      </span>
                      <span
                        className="schedule-inspect-action"
                        aria-hidden="true"
                      >
                        {oneTime ? "View details" : "View runs"} →
                      </span>
                      <time
                        className="schedule-start-time"
                        dateTime={start.fireAt}
                      >
                        {fireAt}
                      </time>
                    </button>
                  </li>
                );
              })}
            </ul>
            {data.total > data.starts.length && (
              <p>
                Showing the next {data.starts.length} of {data.total} starts.
              </p>
            )}
          </>
        ) : (
          <p>No starts due in this window.</p>
        )
      ) : loading ? (
        <LoadingSkeleton label="Loading upcoming starts" layout="detail" />
      ) : null}
      {dialogsAllowed && selectedStart && (
        <OneTimeStartDetails
          start={selectedStart}
          onClose={() => setSelectedStart(null)}
        />
      )}
    </section>
  );
}

function StartWorkflow({ start }: { start: UpcomingStart }) {
  return (
    <>
      {start.workflowKey}
      {start.workflowVersion !== undefined && (
        <>
          {" "}
          <span className="version-badge">v{start.workflowVersion}</span>
        </>
      )}
    </>
  );
}

function OneTimeStartDetails({
  start,
  onClose,
}: {
  start: UpcomingStart;
  onClose: () => void;
}) {
  return (
    <Modal title="One-time start" onClose={onClose}>
      <dl className="schedule-inspection-details">
        <div>
          <dt>Workflow</dt>
          <dd>
            <StartWorkflow start={start} />
          </dd>
        </div>
        <div>
          <dt>Scheduled start (local)</dt>
          <dd>
            <time dateTime={start.fireAt}>
              {new Date(start.fireAt).toLocaleString([], {
                dateStyle: "medium",
                timeStyle: "long",
              })}
            </time>
          </dd>
        </div>
        <div>
          <dt>Timer ID</dt>
          <dd>
            <code>{start.id}</code>
          </dd>
        </div>
      </dl>
    </Modal>
  );
}

import z from "zod";
import { requireValue } from "./errors";
import { toSummary } from "./projection";
import type { DashboardRuntime } from "./runtime";
import type { StudioExecutionPage } from "./shared/types";

const paging = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(50),
});

/** Runner assigns timer:sched:<schedule id>:<fire epoch ms> to each recurring tick. */
function isScheduleRun(executionId: string, scheduleId: string): boolean {
  const boundary = executionId.lastIndexOf(":");
  return (
    executionId.slice(0, boundary) === `timer:sched:${scheduleId}` &&
    /^\d+$/.test(executionId.slice(boundary + 1))
  );
}

export async function listScheduleRuns(
  runtime: DashboardRuntime,
  id: string,
  input: unknown
): Promise<StudioExecutionPage> {
  const schedule = requireValue(
    await runtime.durable.getSchedule(id),
    `Unknown schedule '${id}'.`
  );
  const query = paging.parse(input);
  let cursor = query.cursor;
  // Runner indexes by workflow. Bound work for sparse schedules and let the
  // caller continue with the store's cursor, including after an empty page.
  for (let page = 0; ; page++) {
    const { states, nextCursor } =
      await runtime.durable.operator.listExecutionStates({
        workflowKey: schedule.workflowKey,
        cursor,
        limit: query.limit,
      });
    const executions = states
      .filter((state) => isScheduleRun(state.id, id))
      .map((state) => toSummary(runtime, state));
    if (executions.length || !nextCursor || page === 3)
      return {
        executions,
        nextCursor,
        hasMore: nextCursor !== null,
        nextOffset: null,
      };
    cursor = nextCursor;
  }
}

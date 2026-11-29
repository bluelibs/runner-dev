import z from "zod";
import { DurableHttpError } from "./errors";
import {
  getBackingStore,
  requireWorkflow,
  type DashboardRuntime,
} from "./runtime";
import type { UpcomingStart, UpcomingStarts } from "./shared/types";

const target = z.object({
  workflow: z.string().trim().min(1),
  version: z.number().int().positive().nullable().optional(),
  input: z.unknown().optional(),
});
const plannedStart = z.union([
  target.extend({ at: z.iso.datetime({ offset: true }) }).strict(),
  target.extend({ delay: z.number().int().nonnegative() }).strict(),
]);

export async function planStart(runtime: DashboardRuntime, input: unknown) {
  if (
    typeof input === "object" &&
    input &&
    ("cron" in input || "interval" in input)
  )
    throw new DurableHttpError(
      400,
      "Define recurring schedules in the application. Use at or delay to plan a one-time run."
    );
  const body = plannedStart.parse(input);
  const task = requireWorkflow(runtime, body.workflow, body.version);
  const now =
    getBackingStore(runtime.durable)?.getWorkflowTime?.() ?? Date.now();
  const options =
    "at" in body ? { at: new Date(body.at) } : { delay: body.delay };
  if (options.at && options.at.getTime() <= now)
    throw new DurableHttpError(400, "Choose a future time for the run.");
  if ("delay" in body && !Number.isFinite(new Date(now + body.delay).getTime()))
    throw new DurableHttpError(
      400,
      "The delay exceeds the supported date range."
    );
  return {
    scheduleId: await runtime.durable.schedule(task, body.input, options),
  };
}

export async function listUpcomingStarts(
  runtime: DashboardRuntime
): Promise<UpcomingStarts> {
  const store = getBackingStore(runtime.durable);
  if (!store?.getReadyTimers)
    throw new DurableHttpError(
      409,
      "This runtime does not expose pending timers."
    );
  const until = new Date(
    (store.getWorkflowTime?.() ?? Date.now()) + 7 * 24 * 60 * 60 * 1000
  );
  // One-time starts exist only in the timer store. Reading ready timers through
  // the horizon is observational and leaves worker claims untouched.
  const [timers, schedules] = await Promise.all([
    store.getReadyTimers(until),
    runtime.durable.listSchedules(),
  ]);
  const starts: UpcomingStart[] = [];
  for (const timer of timers) {
    if (
      timer.type === "scheduled" &&
      timer.status === "pending" &&
      !timer.scheduleId &&
      timer.workflowKey
    ) {
      starts.push({
        id: timer.id,
        workflowKey: timer.workflowKey,
        workflowVersion: timer.workflowVersion,
        kind: "one-time",
        fireAt: timer.fireAt.toISOString(),
      });
    }
  }
  for (const schedule of schedules) {
    if (
      schedule.status === "active" &&
      schedule.nextRun &&
      schedule.nextRun <= until
    ) {
      starts.push({
        id: schedule.id,
        workflowKey: schedule.workflowKey,
        workflowVersion: schedule.workflowVersion,
        kind: schedule.type,
        fireAt: schedule.nextRun.toISOString(),
      });
    }
  }
  starts.sort(
    (a, b) => a.fireAt.localeCompare(b.fireAt) || a.id.localeCompare(b.id)
  );
  return { starts: starts.slice(0, 50), total: starts.length };
}

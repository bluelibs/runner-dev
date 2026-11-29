import { setTimeout as delay } from "node:timers/promises";
import { fixture, close } from "./durable.dashboard.fixtures";

test("plans a single start in the selected runtime and rejects recurring or invalid requests", async () => {
  const app = await fixture();
  try {
    const runtimes: { id: string }[] = (await app.get("/runtimes")).body
      .runtimes;
    const left = runtimes.find((runtime) => runtime.id.endsWith(".left"))!.id;
    const right = runtimes.find((runtime) => runtime.id.endsWith(".right"))!.id;
    const target = { workflow: "leftFlow", input: { name: "Run once" } };
    const plan = (options: Record<string, unknown>, runtime = left) =>
      app.post("/schedules?runtimeId=" + runtime, { ...target, ...options });
    for (const invalid of [
      {},
      { cron: "* * * * *" },
      { interval: 500 },
      { delay: -1 },
      { delay: 1, interval: 1000 },
      { at: new Date(0).toISOString() },
      { delay: 1, input: { name: 42 } },
      { delay: 1, id: "recurring" },
    ]) {
      expect((await plan(invalid)).status).toBe(400);
    }
    expect((await plan({ delay: 1000 }, right)).status).toBe(404);
    const far = await plan({ delay: 8 * 24 * 3600 * 1000 });
    expect(far.status).toBe(201);
    const paused = await app.seedSchedule("paused", 60_000, "Paused");
    expect(
      (await app.post(`/schedules/${paused}/pause?runtimeId=${left}`)).status
    ).toBe(200);
    expect((await app.get("/upcoming-starts?runtimeId=" + left)).body).toEqual({
      starts: [],
      total: 0,
    });
    const planned = await plan({ delay: 0 });
    expect(planned.status).toBe(201);
    const deadline = Date.now() + 6000;
    let result;
    do {
      const executions = (await app.get("/executions?runtimeId=" + left)).body
        .executions;
      result = executions.find(
        (run: { status: string }) => run.status === "completed"
      );
      if (!result) await delay(100);
    } while (!result && Date.now() < deadline);
    expect(result).toMatchObject({
      workflowKey: "leftFlow",
      status: "completed",
    });
    const detail = await app.get(
      `/executions/${encodeURIComponent(result.id)}?runtimeId=${left}`
    );
    expect(detail.body.execution.result).toBe("Run once");
    expect(
      (await app.get("/upcoming-starts?runtimeId=" + left)).body.starts
    ).toEqual([]);
    expect(
      (await app.get("/executions?runtimeId=" + right)).body.executions
    ).toHaveLength(0);
  } finally {
    await close(app.server);
    await app.runtime.dispose();
  }
}, 12000);

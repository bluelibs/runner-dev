import React from "react";
import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { StudioApi } from "./api";
import { App } from "./App";
import { execution, executionDetail, schedule } from "./__tests__/fixtures";
import { studioApi } from "./__tests__/studioApi";

const runtime = {
  id: "runtime-1",
  title: "Orders runtime",
  capabilities: { pause: true, resume: true, restart: true, state: true },
};
type Subscription = Parameters<StudioApi["subscribeExecution"]>;
const originalResizeObserver = global.ResizeObserver;

beforeEach(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  global.ResizeObserver = originalResizeObserver;
  window.history.replaceState(null, "", "/");
});

async function setup(selected = true) {
  window.history.replaceState(
    null,
    "",
    selected ? "/durable?select=run-1" : "/durable?view=executions"
  );
  const api = studioApi();
  const subscriptions = new Map<
    string,
    { onDetail: Subscription[1]; onError: Subscription[2]; stop: jest.Mock }
  >();
  api.subscribeExecution.mockImplementation((id, onDetail, onError) => {
    const stop = jest.fn();
    subscriptions.set(id, { onDetail, onError, stop });
    return stop;
  });
  api.listExecutionPage.mockResolvedValue({
    executions: [execution(), execution({ id: "run-2" })],
    total: 2,
    hasMore: false,
    nextCursor: null,
    nextOffset: null,
  });
  await act(async () => {
    render(<App api={api} runtime={runtime} />);
  });
  function subscription(id: string) {
    const current = subscriptions.get(id);
    if (!current) throw new Error(`Missing subscription for ${id}`);
    return current;
  }
  async function select(id: string) {
    fireEvent.click(
      await within(
        screen.getByRole("region", { name: "Executions" })
      ).findByRole("button", { name: new RegExp(id) })
    );
  }
  async function receive(id: string) {
    await act(async () => subscription(id).onDetail(executionDetail({ id })));
  }
  return { api, subscription, select, receive };
}

test("only shows the empty selection prompt when no execution is selected", async () => {
  const { select } = await setup(false);
  expect(screen.getByText("Select an execution")).toBeInTheDocument();
  await select("run-1");
  expect(screen.queryByText("Select an execution")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Loading execution…");
});

test("keeps the detail and active tab mounted while switching, with actions disabled", async () => {
  const { subscription, select, receive, api } = await setup();
  expect(screen.getByRole("status")).toHaveTextContent("Loading execution…");
  expect(screen.queryByText("Select an execution")).not.toBeInTheDocument();
  await receive("run-1");
  fireEvent.click(screen.getByRole("button", { name: "Data" }));
  const heading = screen.getByRole("heading", { name: "Input" });
  const pause = screen.getByRole("button", { name: "Pause" });
  expect(pause).toBeEnabled();

  await select("run-2");

  expect(subscription("run-1").stop).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("heading", { name: "Input" })).toBe(heading);
  expect(screen.queryByText("Select an execution")).not.toBeInTheDocument();
  expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
  expect(pause).toBeDisabled();
  pause.click();
  expect(api.pauseExecution).not.toHaveBeenCalled();

  await receive("run-2");

  expect(screen.getByRole("heading", { name: "Input" })).toBe(heading);
  expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "false");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(pause).toBeEnabled();
  await act(async () => fireEvent.click(pause));
  expect(api.pauseExecution).toHaveBeenCalledWith("run-2");
});

test("ignores late callbacks from a previous selection and recovers from load errors", async () => {
  const { subscription, select, receive } = await setup();
  await receive("run-1");
  await select("run-2");
  act(() => subscription("run-1").onError?.(new Error("Old failure")));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  act(() => subscription("run-2").onError?.(new Error("Run unavailable")));
  expect(screen.getByRole("alert")).toHaveTextContent("Run unavailable");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "false");
  expect(screen.getByRole("button", { name: "Pause" })).toBeDisabled();
  expect(screen.queryByText("Select an execution")).not.toBeInTheDocument();

  await receive("run-2");
  await receive("run-1");

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  const detail = screen.getByRole("group", { name: "Execution details" });
  expect(within(detail).getByText("run-2")).toBeInTheDocument();
  expect(within(detail).queryByText("run-1")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Pause" })).toBeEnabled();
});

test("shows an initial load failure without a selection prompt and resumes on the next update", async () => {
  const { subscription, receive } = await setup();
  act(() => subscription("run-1").onError?.("Connection failed"));
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Could not load execution."
  );
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.queryByText("Select an execution")).not.toBeInTheDocument();
  expect(screen.queryByRole("group", { name: "Execution details" })).toBeNull();

  await receive("run-1");
  act(() => subscription("run-1").onError?.(new Error("Refresh failed")));
  expect(screen.getByRole("alert")).toHaveTextContent("Refresh failed");
  expect(screen.getByRole("button", { name: "Pause" })).toBeEnabled();
  expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "false");
  await receive("run-1");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("the workflow catalog opens from navigation and searches event descriptions", async () => {
  const { api } = await setup(false);
  const entry = {
    kind: "Durable event" as const,
    title: "Order paid",
    key: "paid",
    description: "Issue receipt",
    category: "Durable event",
  };
  api.listCatalog.mockResolvedValue({
    entries: [entry],
    total: 1,
    nextCursor: null,
  });
  fireEvent.click(screen.getByRole("button", { name: "Workflow catalog" }));
  expect(await screen.findByText("Issue receipt")).toBeVisible();
  expect(screen.getByText("Durable event")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Order paid" })).toBeNull();
  const search = screen.getByRole("searchbox", {
    name: "Search the workflow catalog",
  });
  api.listCatalog.mockResolvedValue({
    entries: [],
    total: 1,
    nextCursor: null,
  });
  fireEvent.change(search, { target: { value: "missing" } });
  expect(
    await screen.findByText("No matching workflows or events.")
  ).toBeVisible();
  expect(
    screen.getByText(/check the runtime selected at the top right/i)
  ).toBeVisible();
  expect(api.listCatalog).toHaveBeenLastCalledWith({
    query: "missing",
    cursor: undefined,
  });
});

test("opens a cron's own runs and follows a run to its execution detail", async () => {
  const { api } = await setup(false);
  api.listSchedules.mockResolvedValue([
    schedule({
      type: "cron",
      pattern: "0 8 * * *",
      timezone: "Europe/Bucharest",
    }),
  ]);
  api.listScheduleRuns.mockResolvedValue({
    executions: [execution()],
    hasMore: false,
    nextCursor: null,
    nextOffset: null,
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Schedules" }))
  );
  const upcomingTab = screen.getByRole("tab", { name: /Upcoming starts/ });
  const recurringTab = screen.getByRole("tab", {
    name: "Recurring schedules 1",
  });
  expect(upcomingTab).toHaveAttribute("aria-selected", "true");
  upcomingTab.focus();
  fireEvent.keyDown(upcomingTab, { key: "ArrowRight" });
  expect(recurringTab).toHaveFocus();
  expect(recurringTab).toHaveAttribute("aria-selected", "true");
  expect(new URLSearchParams(location.search).get("scheduleTab")).toBe(
    "recurring"
  );
  expect(screen.getByText("0 8 * * *")).toBeVisible();
  fireEvent.click(
    await screen.findByRole("button", { name: "View runs for daily-orders" })
  );
  const dialog = await screen.findByRole("dialog", { name: "Schedule runs" });
  expect(within(dialog).getByText("0 8 * * *")).toBeVisible();
  expect(within(dialog).getByText(/Europe\/Bucharest/)).toBeVisible();
  const run = await within(dialog).findByRole("button", { name: /run-1/ });
  await act(async () => fireEvent.click(run));
  expect(api.listScheduleRuns).toHaveBeenCalledWith("daily-orders", undefined);
  expect(new URLSearchParams(location.search).get("select")).toBe("run-1");
  expect(new URLSearchParams(location.search).get("view")).toBe("executions");
});

test("can return to the previous catalog page after loading the next page fails", async () => {
  const { api } = await setup(false);
  const page = {
    entries: [
      {
        kind: "Workflow" as const,
        key: "orders",
        title: "Ship orders",
        description: "",
        category: "sales",
      },
    ],
    total: 2,
    nextCursor: "1",
  };
  api.listCatalog
    .mockResolvedValueOnce(page)
    .mockRejectedValueOnce(new Error("Catalog offline"))
    .mockResolvedValueOnce(page);
  fireEvent.click(screen.getByRole("button", { name: "Workflow catalog" }));
  fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Catalog offline");
  expect(screen.queryByRole("button", { name: "Next page" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
  expect(
    await screen.findByRole("heading", { name: "Ship orders" })
  ).toBeVisible();
  expect(api.listCatalog).toHaveBeenLastCalledWith({
    query: "",
    cursor: undefined,
  });
});

test("a catalog workflow opens its runtime-scoped executions and clears stale execution filters", async () => {
  window.history.replaceState(
    null,
    "",
    "/durable?runtimeId=runtime-1&view=catalog&workflow=previous&select=old&status=failed&query=old"
  );
  const api = studioApi();
  api.listCatalog.mockResolvedValue({
    entries: [
      {
        kind: "Workflow",
        key: "orders",
        version: 2,
        title: "Ship orders",
        category: "Sales",
        description: "Ship paid orders.",
      },
    ],
    total: 1,
    nextCursor: null,
  });
  api.listExecutionPage.mockResolvedValue({
    executions: [],
    total: 0,
    hasMore: false,
    nextCursor: null,
    nextOffset: null,
  });
  render(<App api={api} runtime={runtime} />);
  fireEvent.click(await screen.findByRole("button", { name: "Ship orders" }));
  expect(
    Object.fromEntries(new URLSearchParams(window.location.search))
  ).toEqual({ runtimeId: "runtime-1", view: "executions", workflow: "orders" });
  expect(
    await screen.findByText(/check the runtime selected at the top right/i)
  ).toBeVisible();
  expect(api.listExecutionPage).toHaveBeenLastCalledWith(
    expect.objectContaining({
      workflowKey: "orders",
      status: undefined,
      executionId: undefined,
    })
  );
});

test("inspects a planned start and opens history from a recurring upcoming start", async () => {
  const { api } = await setup(false);
  api.listUpcomingStarts.mockResolvedValue({
    total: 2,
    starts: [
      {
        kind: "one-time",
        id: "planned-timer",
        workflowKey: "orders",
        workflowVersion: 2,
        fireAt: "2099-01-15T14:30:00.000Z",
      },
      {
        kind: "interval",
        id: "daily-orders",
        workflowKey: "orders",
        fireAt: "2099-01-16T14:30:00.000Z",
      },
    ],
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Schedules" }))
  );
  const upcoming = within(
    screen.getByRole("region", { name: "Upcoming starts" })
  );
  expect(
    screen.getByRole("tab", { name: "Upcoming starts 2" })
  ).toHaveAttribute("aria-selected", "true");
  const viewDetails = upcoming.getByRole("button", {
    name: /View details for orders/,
  });
  viewDetails.focus();
  fireEvent.click(viewDetails);
  const details = within(
    screen.getByRole("dialog", { name: "One-time start" })
  );
  expect(details.getByText("planned-timer")).toBeVisible();
  expect(details.getByText("v2")).toBeVisible();
  expect(details.getByText("Scheduled start (local)")).toBeVisible();
  expect(api.listScheduleRuns).not.toHaveBeenCalled();
  fireEvent.click(details.getByRole("button", { name: "Close" }));
  expect(viewDetails).toHaveFocus();

  fireEvent.click(
    upcoming.getByRole("button", {
      name: "View runs for daily-orders from upcoming starts",
    })
  );
  expect(
    await screen.findByRole("dialog", { name: "Schedule runs" })
  ).toBeVisible();
  await waitFor(() =>
    expect(api.listScheduleRuns).toHaveBeenCalledWith("daily-orders", undefined)
  );
  expect(new URLSearchParams(location.search).get("schedule")).toBe(
    "daily-orders"
  );
});

test.each(["at", "delay"])(
  "plans a one-time %s start and keeps its draft through a rejected save",
  async (mode) => {
    window.history.replaceState(
      null,
      "",
      "/durable?view=schedules&runtimeId=runtime-1"
    );
    const api = studioApi();
    api.planStart.mockRejectedValueOnce(new Error("Save failed"));
    render(<App api={api} runtime={runtime} />);
    const open = await screen.findByRole("button", { name: "Plan a run" });
    await waitFor(() => expect(open).toBeEnabled());
    fireEvent.click(open);
    const dialog = within(
      await screen.findByRole("dialog", { name: "Plan a run" })
    );
    const submit = dialog.getByRole("button", { name: "Plan a run" });
    expect(submit).toBeDisabled();
    const date = "2099-01-15T14:30";
    if (mode === "delay") {
      fireEvent.change(dialog.getByLabelText("Run once"), {
        target: { value: "delay" },
      });
      fireEvent.change(dialog.getByLabelText("Delay in minutes"), {
        target: { value: "10" },
      });
    } else {
      fireEvent.change(dialog.getByLabelText("Start time (local)"), {
        target: { value: date },
      });
    }
    fireEvent.click(submit);
    expect(await dialog.findByRole("alert")).toHaveTextContent("Save failed");
    fireEvent.click(submit);
    expect(await screen.findByText("One-time run planned.")).toBeVisible();
    expect(api.planStart).toHaveBeenCalledWith(
      "orders",
      { orderId: "order-1" },
      undefined,
      mode === "delay"
        ? { delay: 600000 }
        : { at: new Date(date).toISOString() }
    );
    expect(api.startExecution).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  }
);

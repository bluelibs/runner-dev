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
import type { StudioExecutionPage } from "../../../durable/shared/types";
import { App } from "./App";
import { execution } from "./__tests__/fixtures";
import { studioApi } from "./__tests__/studioApi";

const runtime = {
  id: "orders",
  title: "Orders",
  capabilities: { pause: true, resume: true, restart: true, state: true },
};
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

function page(
  ...executions: StudioExecutionPage["executions"]
): StudioExecutionPage {
  return { executions, nextCursor: null, nextOffset: null, hasMore: false };
}

test.each(["overview", "executions"])(
  "keeps %s results mounted during a slow filter change and ignores superseded reads",
  async (view) => {
    window.history.replaceState(null, "", `/durable?view=${view}`);
    const api = studioApi();
    let finishLive!: (result: StudioExecutionPage) => void;
    let finishWaiting!: (result: StudioExecutionPage) => void;
    const live = new Promise<StudioExecutionPage>((resolve) => {
      finishLive = resolve;
    });
    const waiting = new Promise<StudioExecutionPage>((resolve) => {
      finishWaiting = resolve;
    });
    api.listExecutionPage.mockImplementation(async ({ status } = {}) =>
      status === "live"
        ? live
        : status === "sleeping"
        ? waiting
        : page(execution({ workflowTitle: "Original run" }))
    );
    render(<App api={api} runtime={runtime} />);
    const original = await screen.findByRole("button", {
      name: /Original run/,
    });

    fireEvent.click(screen.getByRole("tab", { name: "Live" }));
    await waitFor(() =>
      expect(api.listExecutionPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "live" })
      )
    );
    expect(screen.getByRole("button", { name: /Original run/ })).toBe(original);
    expect(screen.getByText("Loading executions…").parentElement).toHaveClass(
      "studio-loading"
    );
    expect(
      original.closest(".studio")?.querySelector(".studio-notices")
    ).toBeEmptyDOMElement();

    fireEvent.click(
      screen.getByRole("tab", {
        name: view === "overview" ? "Waiting" : "Sleeping",
      })
    );
    await waitFor(() =>
      expect(api.listExecutionPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "sleeping" })
      )
    );
    await act(async () =>
      finishLive(page(execution({ workflowTitle: "Superseded run" })))
    );
    expect(screen.queryByRole("button", { name: /Superseded run/ })).toBeNull();
    expect(screen.getByRole("button", { name: /Original run/ })).toBe(original);

    await act(async () =>
      finishWaiting(
        page(execution({ workflowTitle: "Waiting run", status: "sleeping" }))
      )
    );
    expect(
      screen.getByRole("button", { name: /Waiting run/ })
    ).toBeInTheDocument();
    expect(screen.queryByText("Loading executions…")).toBeNull();
  }
);

test("opens filtered history from insights and the runtime-wide status shortcuts", async () => {
  window.history.replaceState(null, "", "/durable?workflow=orders");
  const api = studioApi();
  const failed = execution({ id: "failed-run", status: "failed" });
  const stuck = execution({ id: "stuck-run", status: "compensation_failed" });
  api.listExecutionPage.mockResolvedValue(page(failed, stuck));
  api.listStuck.mockResolvedValue([stuck]);
  render(<App api={api} runtime={runtime} />);
  const insight = await screen.findByRole("button", {
    name: "2 failed executions",
  });
  fireEvent.click(insight);
  expect(screen.getByRole("tab", { name: "Failed" })).toHaveAttribute(
    "aria-selected",
    "true"
  );
  expect(new URLSearchParams(location.search).get("view")).toBe("executions");
  await waitFor(() =>
    expect(api.listExecutionPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "failures", workflowKey: "orders" })
    )
  );
  const shortcuts = within(
    screen.getByRole("navigation", { name: "Execution status shortcuts" })
  );
  for (const [label, status] of [
    ["Live", "live"],
    ["Failed", "failures"],
    ["Stuck", "compensation_failed"],
  ]) {
    fireEvent.click(shortcuts.getByRole("button", { name: new RegExp(label) }));
    expect(screen.getByRole("tab", { name: label })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await waitFor(() =>
      expect(api.listExecutionPage).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status,
          workflowKey: undefined,
          executionId: undefined,
        })
      )
    );
  }
  expect(shortcuts.queryByText(/loaded/i)).toBeNull();
});

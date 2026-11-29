import React from "react";
import "@testing-library/jest-dom";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { DurableRuntimeDescriptor } from "../../../durable/shared/runtime";
import { RuntimeDashboard } from "./RuntimeDashboard";

jest.mock("./App", () => ({
  App: ({ runtime }: { runtime: DurableRuntimeDescriptor }) => (
    <div data-testid="studio">{runtime.id}</div>
  ),
}));
const capabilities = {
  pause: false,
  resume: false,
  restart: false,
  state: false,
};
const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
  window.history.replaceState(null, "", "/");
});

test("shows an honest empty state when no durable runtime is registered", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({ runtimes: [] }) });
  render(<RuntimeDashboard />);
  expect(await screen.findByText("Ready when your workflows are")).toBeTruthy();
  expect(screen.queryByTestId("studio")).toBeNull();
});

test("uses the requested runtime and resets execution selection when switching", async () => {
  window.history.replaceState(
    null,
    "",
    "/durable?runtimeId=finance&select=old-run"
  );
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      runtimes: [
        { id: "orders", title: "Orders", capabilities },
        { id: "finance", title: "Finance", capabilities },
      ],
    }),
  });
  render(<RuntimeDashboard />);
  await waitFor(() =>
    expect(screen.getByTestId("studio").textContent).toBe("finance")
  );
  fireEvent.change(screen.getByLabelText("Runtime"), {
    target: { value: "orders" },
  });
  expect(screen.getByTestId("studio").textContent).toBe("orders");
  expect(window.location.search).toBe("?runtimeId=orders");
});

test("reports discovery errors and retries without inventing a connected runtime", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValue({
      ok: true,
      json: async () => ({
        runtimes: [{ id: "orders", title: "Orders", capabilities }],
      }),
    });
  render(<RuntimeDashboard />);
  expect(await screen.findByText("Runtime unavailable")).toBeTruthy();
  fireEvent.click(screen.getByText("Retry connection"));
  expect(await screen.findByTestId("studio")).toBeTruthy();
});

test("restores runtime scope on Back/Forward and clears incompatible filters on a deliberate switch", async () => {
  window.history.replaceState(
    null,
    "",
    "/durable?runtimeId=orders&view=executions&select=run-1&workflow=orders&status=failed&query=run-1&modal=signal"
  );
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      runtimes: [
        { id: "orders", title: "Orders", capabilities },
        { id: "finance", title: "Finance", capabilities },
      ],
    }),
  });
  render(<RuntimeDashboard />);
  await screen.findByTestId("studio");
  fireEvent.change(screen.getByLabelText("Runtime"), {
    target: { value: "finance" },
  });
  expect(window.location.search).toBe("?runtimeId=finance&view=executions");
  window.history.replaceState(
    null,
    "",
    "/durable?runtimeId=orders&select=run-1"
  );
  fireEvent(window, new PopStateEvent("popstate"));
  expect(screen.getByTestId("studio").textContent).toBe("orders");
  window.history.replaceState(
    null,
    "",
    "/durable?runtimeId=retired&select=stale&modal=signal"
  );
  fireEvent(window, new PopStateEvent("popstate"));
  expect(window.location.search).toBe("?runtimeId=orders");
  expect(screen.getByTestId("studio").textContent).toBe("orders");
});

test("shows runtime connections in Setup and leaves the top bar clear", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      runtimes: [
        { id: "ops", title: "Operations", backend: "sqlite", capabilities },
        { id: "fin", title: "Finance", backend: "redis", capabilities },
        { id: "other", title: "Other", capabilities },
      ],
    }),
  });
  render(<RuntimeDashboard />);
  const setup = await screen.findByRole("button", { name: "Setup" });
  expect(screen.queryByText("SQLite")).toBeNull();
  expect(screen.queryByText("LIVE APPLICATION")).toBeNull();
  setup.focus();
  fireEvent.click(setup);

  const dialog = screen.getByRole("dialog", { name: "Setup" });
  expect(within(dialog).getByText(/\/durable\/api/)).toBeInTheDocument();
  const [operations, finance, other] = within(dialog).getAllByRole("listitem");
  expect(operations).toHaveTextContent("SQLite");
  expect(operations).toHaveTextContent("ops");
  expect(operations).toHaveAttribute("aria-current", "true");
  expect(finance).toHaveTextContent("Redis");
  expect(finance).toHaveTextContent("fin");
  expect(other).toHaveTextContent("Backend unreported");

  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(dialog).not.toBeInTheDocument();
  expect(setup).toHaveFocus();
  fireEvent.change(screen.getByLabelText("Runtime"), {
    target: { value: "fin" },
  });
  fireEvent.click(setup);
  const updated = screen.getByRole("dialog", { name: "Setup" });
  const [, selected] = within(updated).getAllByRole("listitem");
  expect(selected).toHaveAttribute("aria-current", "true");

  fireEvent(window, new PopStateEvent("popstate"));
  expect(updated).not.toBeInTheDocument();
});

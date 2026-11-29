import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { graphqlRequest } from "../utils/graphqlClient";
import { TelemetryPanel } from "./TelemetryPanel";

jest.mock("../utils/graphqlClient", () => ({ graphqlRequest: jest.fn() }));
const request = jest.mocked(graphqlRequest);

it("keeps loaded performance visible while opening the error tracker", async () => {
  let resolveTracker: (result: unknown) => void = () => {};
  const pendingTracker = new Promise((resolve) => {
    resolveTracker = resolve;
  });
  request
    .mockResolvedValueOnce({ live: { apm: { enabled: false } } })
    .mockReturnValueOnce(pendingTracker)
    .mockReturnValue(new Promise(() => {}));

  render(<TelemetryPanel />);
  await screen.findByText(/Enable collection with/);
  const performance = screen.getByRole("heading", {
    name: "Task & hook performance",
  });
  fireEvent.click(screen.getByRole("button", { name: "Error tracker" }));

  expect(screen.getByRole("heading", { name: "Task & hook performance" })).toBe(
    performance
  );
  expect(
    screen.getByRole("status", { name: "Loading error tracker" })
  ).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Error tracker" })).toBeNull();

  await act(async () =>
    resolveTracker({
      live: { historyError: null, historyPersisted: false, errorGroups: [] },
    })
  );
  const tracker = screen.getByRole("heading", { name: "Error tracker" });
  expect(
    screen.queryByRole("status", { name: "Loading error tracker" })
  ).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Performance" }));
  expect(screen.getByRole("heading", { name: "Task & hook performance" })).toBe(
    performance
  );
  fireEvent.click(screen.getByRole("button", { name: "Error tracker" }));
  expect(screen.getByRole("heading", { name: "Error tracker" })).toBe(tracker);
  expect(screen.getByText("No errors in retained history.")).toBeTruthy();
});

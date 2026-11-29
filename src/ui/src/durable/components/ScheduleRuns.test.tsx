import React from "react";
import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { StudioExecutionPage } from "../../../../durable/shared/types";
import { execution } from "../__tests__/fixtures";
import { studioApi } from "../__tests__/studioApi";
import { ScheduleRuns } from "./ScheduleRuns";

function page(prefix: string, nextCursor: string | null): StudioExecutionPage {
  return {
    executions: Array.from({ length: 25 }, (_, index) =>
      execution({ id: `${prefix}-${index + 1}` })
    ),
    hasMore: nextCursor !== null,
    nextCursor,
    nextOffset: null,
  };
}

test("opens just the first run page and swaps it only after older runs arrive", async () => {
  const api = studioApi();
  const latest = page("latest", "next");
  let finish!: (page: StudioExecutionPage) => void;
  const older = new Promise<StudioExecutionPage>((resolve) => {
    finish = resolve;
  });
  api.listScheduleRuns.mockImplementation((_id, cursor) =>
    cursor ? older : Promise.resolve(latest)
  );
  render(
    <ScheduleRuns api={api} id="daily" onOpen={jest.fn()} onClose={jest.fn()} />
  );
  expect(await screen.findByText("Page 1 · 25 runs")).toBeVisible();
  expect(api.listScheduleRuns).toHaveBeenCalledTimes(1);
  expect(screen.getAllByRole("listitem")).toHaveLength(25);
  fireEvent.click(screen.getByRole("button", { name: "Older runs" }));
  await waitFor(() =>
    expect(api.listScheduleRuns).toHaveBeenLastCalledWith("daily", "next")
  );
  expect(screen.getByText("latest-1")).toBeVisible();
  expect(screen.getByRole("button", { name: "Older runs" })).toBeDisabled();
  await act(async () => finish(page("older", null)));
  expect(await screen.findByText("Page 2 · 25 runs")).toBeVisible();
  expect(screen.queryByText("latest-1")).toBeNull();
  expect(screen.getAllByRole("listitem")).toHaveLength(25);
  fireEvent.click(screen.getByRole("button", { name: "Newer runs" }));
  expect(await screen.findByText("Page 1 · 25 runs")).toBeVisible();
});

import type {
  StudioExecutionPage,
  StudioExecutionSummary,
} from "../../../durable/shared/types";
import type { ExecutionFilters, StudioApi } from "./api";

export const EXECUTION_PAGE_SIZE = 40;
export const EXECUTION_CACHE_PAGES = 10;

export interface PagerSnapshot {
  executions: StudioExecutionSummary[];
  startOffset: number;
  totalCount: number | null;
  hasMore: boolean;
  hasPrevious: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  updatedAt: number | null;
}

/** Keeps ten pages, not an ever-growing copy of the database, in browser memory. */
export class ExecutionPager {
  private pages: Array<{ cursor?: string; page: StudioExecutionPage }> = [];
  private previous: Array<string | undefined> = [];
  private active = true;
  private busy = false;
  private failure: string | null = null;
  private failedDirection: "head" | "next" | "previous" | null = null;
  private updatedAt: number | null = null;
  snapshot: PagerSnapshot = {
    executions: [],
    startOffset: 0,
    totalCount: null,
    hasMore: false,
    hasPrevious: false,
    loading: true,
    loadingMore: false,
    error: null,
    updatedAt: null,
  };

  constructor(
    private readonly api: Pick<StudioApi, "listExecutionPage">,
    private readonly filters: ExecutionFilters,
    private readonly changed: (snapshot: PagerSnapshot) => void,
    private readonly onError: (error: unknown) => void
  ) {}

  dispose(): void {
    this.active = false;
  }

  private publish(direction?: "head" | "next" | "previous"): void {
    if (!this.active) return;
    const last = this.pages[this.pages.length - 1]?.page;
    this.snapshot = {
      executions: this.pages.flatMap(({ page }) => page.executions),
      startOffset: this.previous.length * EXECUTION_PAGE_SIZE,
      totalCount: last?.total ?? null,
      hasMore: last?.nextCursor != null,
      hasPrevious: this.previous.length > 0,
      loading: direction === "head" && !this.pages.length,
      loadingMore: direction === "next" || direction === "previous",
      error: this.failure,
      updatedAt: this.updatedAt,
    };
    this.changed(this.snapshot);
  }

  private async request(
    direction: "head" | "next" | "previous"
  ): Promise<void> {
    if (!this.active || this.busy) return;
    const last = this.pages[this.pages.length - 1];
    if (direction === "next" && !last?.page.nextCursor) return;
    if (direction === "previous" && !this.previous.length) return;
    const cursor =
      direction === "next"
        ? last!.page.nextCursor!
        : direction === "previous"
        ? this.previous[this.previous.length - 1]
        : undefined;
    this.busy = true;
    this.publish(direction);
    try {
      const page = await this.api.listExecutionPage({
        ...this.filters,
        limit: EXECUTION_PAGE_SIZE,
        cursor,
      });
      if (!this.active) return;
      if (page.nextCursor && page.nextCursor === cursor)
        throw new Error("Execution cursor did not advance.");
      this.failure = null;
      this.failedDirection = null;
      this.updatedAt = Date.now();
      if (direction === "head") {
        this.pages = [{ cursor, page }];
        this.previous = [];
      } else if (direction === "next") {
        this.pages.push({ cursor, page });
        if (this.pages.length > EXECUTION_CACHE_PAGES)
          this.previous.push(this.pages.shift()!.cursor);
      } else {
        this.previous.pop();
        this.pages.unshift({ cursor, page });
        this.pages.length = Math.min(this.pages.length, EXECUTION_CACHE_PAGES);
      }
    } catch (error) {
      if (this.active) {
        this.failedDirection = direction;
        this.failure =
          error instanceof Error ? error.message : "Could not load executions.";
        this.onError(error);
      }
    } finally {
      this.busy = false;
      this.publish();
    }
  }

  retry = (): Promise<void> => this.request(this.failedDirection ?? "head");
  loadMore = (): Promise<void> => this.request("next");
  loadPrevious = (): Promise<void> => this.request("previous");
  refreshHead = (): Promise<void> => this.request("head");
  // Freeze history while browsing it: polling must not shift or replace the scroll window.
  poll = (): Promise<void> =>
    this.pages.length <= 1 && !this.previous.length
      ? this.request("head")
      : Promise.resolve();
}

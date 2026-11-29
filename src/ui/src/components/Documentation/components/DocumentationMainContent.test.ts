/** @jest-environment jsdom */

import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { DocumentationMainContent } from "./DocumentationMainContent";
import {
  DEFAULT_ELEMENT_TABLE_VIEW,
  type ElementTableView,
} from "./elementTable.utils";
import { getDocumentationIcon } from "../config/documentationIcons";

jest.mock("./TaskCard", () => ({ TaskCard: () => null }));
jest.mock("./ResourceCard", () => ({ ResourceCard: () => null }));
jest.mock("./MiddlewareCard", () => ({ MiddlewareCard: () => null }));
jest.mock("./EventCard", () => ({ EventCard: () => null }));
jest.mock("./HookCard", () => ({ HookCard: () => null }));
jest.mock("./TagCard", () => ({ TagCard: () => null }));
jest.mock("./ErrorCard", () => ({ ErrorCard: () => null }));
jest.mock("./AsyncContextCard", () => ({ AsyncContextCard: () => null }));
jest.mock("./DiagnosticsPanel", () => ({ DiagnosticsPanel: () => null }));
jest.mock("./LivePanel", () => ({
  LivePanel: ({ onReady }: { onReady: () => void }) => {
    React.useEffect(onReady, [onReady]);
    return React.createElement("div", null, "Live activity");
  },
}));
let markTelemetryReady: (() => void) | undefined;
jest.mock("./TelemetryPanel", () => ({
  TelemetryPanel: ({ onReady }: { onReady: () => void }) => {
    markTelemetryReady = onReady;
    return React.createElement("div", null, "Task APM panel");
  },
}));
jest.mock("./LogsPanel", () => ({
  LogsPanel: () => React.createElement("div", null, "Focused logs panel"),
}));
const elementTableMock = jest.fn(() => null);
jest.mock("./ElementTable", () => ({
  ElementTable: (props: any) => elementTableMock(props),
}));
jest.mock("./DocsSection", () => ({ DocsSection: () => null }));
jest.mock("./TopologyPanel", () => ({ TopologyPanel: () => null }));
const executeModalMock = jest.fn(() => null);
jest.mock("./ExecuteModal", () => ({
  __esModule: true,
  default: (props: any) => executeModalMock(props),
}));
const shellModalMock = jest.fn(() => null);
jest.mock("./ShellModal", () => ({
  __esModule: true,
  default: (props: any) => shellModalMock(props),
}));

function createIntrospectorStub() {
  return {
    getRoot: () => ({
      id: "app.root",
      meta: {
        title: "Runner Application Documentation",
        description: "Test description",
      },
    }),
    getRunOptions: () => ({
      mode: "default",
      debug: false,
      debugMode: "off",
      logsEnabled: true,
      logsPrintThreshold: "info",
      lifecycleMode: "serial",
      dryRun: false,
      lazy: false,
      errorBoundary: true,
      shutdownHooks: true,
      hasOnUnhandledError: false,
      logsPrintStrategy: "immediate",
      logsBuffer: true,
      executionContext: {
        enabled: true,
        cycleDetection: true,
      },
      dispose: {
        totalBudgetMs: 5000,
        drainingBudgetMs: 1000,
        cooldownWindowMs: 250,
      },
    }),
    getTask: () => null,
    getResource: () => null,
    getEvent: () => null,
    getHook: () => null,
    getMiddleware: () => null,
    getError: () => null,
    getAsyncContext: () => null,
    getTag: () => null,
  } as any;
}

describe("DocumentationMainContent", () => {
  beforeEach(() => {
    window.location.hash = "#overview";
    Element.prototype.scrollIntoView = jest.fn();
  });

  it("renders a visible stats label in the overview header", () => {
    const openStats = jest.fn();

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        openStats,
        tasks: [],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "overview",
            label: "Overview",
            icon: "📋",
            count: null,
            hasContent: true,
          },
        ],
      })
    );

    const button = screen.getByRole("button", {
      name: "Open Performance Stats",
    });

    expect(screen.getByText("Stats")).toBeTruthy();

    fireEvent.click(button);

    expect(openStats).toHaveBeenCalledTimes(1);
  });

  it("opens the runtime shell from the overview header", () => {
    const listener = jest.fn();
    window.addEventListener("docs:open-shell", listener);

    try {
      render(
        React.createElement(DocumentationMainContent, {
          introspector: createIntrospectorStub(),
          sidebarWidth: 0,
          openStats: jest.fn(),
          tasks: [],
          resources: [],
          events: [],
          hooks: [],
          middlewares: [],
          errors: [],
          asyncContexts: [],
          tags: [],
          topologyConnections: 0,
          sections: [
            {
              id: "overview",
              label: "Overview",
              icon: "📋",
              count: null,
              hasContent: true,
            },
          ],
        })
      );

      fireEvent.click(
        screen.getByRole("button", { name: "Open Runtime Shell" })
      );

      expect(listener).toHaveBeenCalledTimes(1);
      const event = listener.mock.calls[0][0] as CustomEvent<{
        resourceId: string | null;
      }>;
      expect(event.detail).toEqual({ resourceId: null });
    } finally {
      window.removeEventListener("docs:open-shell", listener);
    }
  });

  it("disables task and event actions in catalog mode", () => {
    window.location.hash = "#tasks";
    elementTableMock.mockClear();

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        mode: "catalog",
        sidebarWidth: 0,
        tasks: [{ id: "app.tasks.hello" }],
        resources: [],
        events: [{ id: "app.events.hello" }],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "tasks",
            label: "Tasks",
            icon: getDocumentationIcon("tasks"),
            count: 1,
            hasContent: true,
          },
          {
            id: "events",
            label: "Events",
            icon: getDocumentationIcon("events"),
            count: 1,
            hasContent: true,
          },
        ],
      })
    );

    expect(elementTableMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "tasks",
        enableActions: undefined,
      })
    );
  });

  it("does not render the live section in catalog mode", () => {
    window.location.hash = "#live";

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        mode: "catalog",
        sidebarWidth: 0,
        tasks: [],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "live",
            label: "Live",
            icon: "📡",
            count: null,
            hasContent: true,
          },
        ],
      })
    );

    expect(screen.queryByText("📡 Live Telemetry")).toBeNull();
  });

  it("hides the stats button in catalog mode", () => {
    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        mode: "catalog",
        sidebarWidth: 0,
        tasks: [],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "overview",
            label: "Overview",
            icon: "📋",
            count: null,
            hasContent: true,
          },
        ],
      })
    );

    expect(
      screen.queryByRole("button", { name: "Open Performance Stats" })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Open Runtime Shell" })
    ).toBeNull();
  });

  it("animates the hero header only while overview is active", () => {
    const { rerender } = render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: [],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "overview",
            label: "Overview",
            icon: "📋",
            count: null,
            hasContent: true,
          },
          {
            id: "tasks",
            label: "Tasks",
            icon: getDocumentationIcon("tasks"),
            count: 0,
            hasContent: true,
          },
        ],
      })
    );

    expect(document.querySelector(".docs-header--animated")).not.toBeNull();

    window.location.hash = "#tasks";
    fireEvent(window, new HashChangeEvent("hashchange"));

    rerender(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: [],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "overview",
            label: "Overview",
            icon: "📋",
            count: null,
            hasContent: true,
          },
          {
            id: "tasks",
            label: "Tasks",
            icon: getDocumentationIcon("tasks"),
            count: 0,
            hasContent: true,
          },
        ],
      })
    );

    expect(document.querySelector(".docs-header--animated")).toBeNull();
  });

  it("renders a focused detail view for an element hash instead of the list", () => {
    window.location.hash = "#element-app.tasks.hello";
    elementTableMock.mockClear();

    const taskCardMock = jest.fn(() => null);
    jest.requireMock("./TaskCard").TaskCard = taskCardMock;

    render(
      React.createElement(DocumentationMainContent, {
        introspector: {
          ...createIntrospectorStub(),
          getTask: (id: string) => (id === "app.tasks.hello" ? { id } : null),
        },
        sidebarWidth: 0,
        tasks: [{ id: "app.tasks.hello" }],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "tasks",
            label: "Tasks",
            icon: getDocumentationIcon("tasks"),
            count: 1,
            hasContent: true,
          },
        ],
      })
    );

    expect(screen.getByText("Back to Tasks")).toBeTruthy();
    expect(screen.getByText("app.tasks.hello")).toBeTruthy();
    expect(elementTableMock).not.toHaveBeenCalled();
    expect(taskCardMock).toHaveBeenCalledTimes(1);
    expect(taskCardMock.mock.calls[0][0].task).toEqual(
      expect.objectContaining({ id: "app.tasks.hello" })
    );

    fireEvent.click(screen.getByText("Back to Tasks"));
    expect(window.location.hash).toBe("#tasks");
  });

  it.each([
    ["resources", "app.db", "getResource", "./ResourceCard", "ResourceCard"],
    ["events", "app.events.changed", "getEvent", "./EventCard", "EventCard"],
    ["hooks", "app.hooks.onChange", "getHook", "./HookCard", "HookCard"],
    [
      "middlewares",
      "app.middleware.auth",
      "getMiddleware",
      "./MiddlewareCard",
      "MiddlewareCard",
    ],
    ["errors", "app.errors.invalid", "getError", "./ErrorCard", "ErrorCard"],
    [
      "asyncContexts",
      "app.contexts.identity",
      "getAsyncContext",
      "./AsyncContextCard",
      "AsyncContextCard",
    ],
    ["tags", "app.tags.api", "getTag", "./TagCard", "TagCard"],
  ])(
    "resolves %s detail views through the introspector fallback",
    (sectionId, elementId, getter, cardPath, cardName) => {
      window.location.hash = `#element-${elementId}`;
      elementTableMock.mockClear();

      const cardMock = jest.fn(() => null);
      jest.requireMock(cardPath)[cardName] = cardMock;

      const introspector = createIntrospectorStub() as Record<string, any>;
      introspector[getter] = (id: string) => (id === elementId ? { id } : null);

      render(
        React.createElement(DocumentationMainContent, {
          introspector,
          sidebarWidth: 0,
          tasks: [],
          resources: [],
          events: [],
          hooks: [],
          middlewares: [],
          errors: [],
          asyncContexts: [],
          tags: [],
          topologyConnections: 0,
          sections: [
            {
              id: sectionId,
              label: sectionId,
              icon: "x",
              count: 1,
              hasContent: true,
            },
          ],
        })
      );

      expect(elementTableMock).not.toHaveBeenCalled();
      expect(cardMock).toHaveBeenCalledTimes(1);
    }
  );

  it("falls back to the list when the element hash is unknown", () => {
    window.location.hash = "#element-nope";
    elementTableMock.mockClear();

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: [{ id: "app.tasks.hello" }],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "tasks",
            label: "Tasks",
            icon: getDocumentationIcon("tasks"),
            count: 1,
            hasContent: true,
          },
        ],
      })
    );

    // Unknown element ids resolve to the overview section.
    expect(screen.queryByText(/Back to/)).toBeNull();
  });

  it("swaps tab content in place without a hash jump", async () => {
    window.location.hash = "#overview";
    const selectListener = jest.fn();
    window.addEventListener("docs:select-section", selectListener);

    try {
      render(
        React.createElement(DocumentationMainContent, {
          introspector: createIntrospectorStub(),
          sidebarWidth: 0,
          tasks: [],
          resources: [],
          events: [],
          hooks: [],
          middlewares: [],
          errors: [],
          asyncContexts: [],
          tags: [],
          topologyConnections: 0,
          sections: [
            {
              id: "overview",
              label: "Overview",
              icon: "📋",
              count: null,
              hasContent: true,
            },
            {
              id: "diagnostics",
              label: "Diagnostics",
              icon: "🔍",
              count: null,
              hasContent: true,
            },
          ],
        })
      );

      const scrollSpy = Element.prototype.scrollIntoView as jest.Mock;
      scrollSpy.mockClear();

      fireEvent.click(screen.getByRole("tab", { name: /Diagnostics/ }));

      // URL stays shareable via replaceState while content swaps in place.
      expect(window.location.hash).toBe("#diagnostics");
      expect(document.querySelector("#diagnostics")).not.toBeNull();
      expect(document.querySelector("#overview")).toBeNull();
      expect(selectListener).toHaveBeenCalledTimes(1);

      // Let the deferred scroll pass (rAF + 80ms timeout) run: tab clicks
      // must not move the viewport.
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(scrollSpy).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("docs:select-section", selectListener);
    }
  });

  it("opens the execute modal for list-level Run/Emit actions", () => {
    window.location.hash = "#events";
    executeModalMock.mockClear();
    shellModalMock.mockClear();

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: [{ id: "app.tasks.hello", inputSchema: "{}" }],
        resources: [],
        events: [
          {
            id: "app.events.hello",
            meta: { title: "Hello" },
            payloadSchema: "{}",
          },
        ],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "events",
            label: "Events",
            icon: getDocumentationIcon("events"),
            count: 1,
            hasContent: true,
          },
        ],
      })
    );

    expect(executeModalMock).not.toHaveBeenCalled();

    // List view has no detail card mounted, so MainContent owns the modal.
    act(() => {
      window.dispatchEvent(
        new CustomEvent("docs:execute-element", {
          detail: { type: "event", id: "app.events.hello" },
        })
      );
    });

    expect(executeModalMock).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: true,
        title: "Hello",
        schemaString: "{}",
      })
    );
    expect(shellModalMock).not.toHaveBeenCalled();
  });

  it("opens the shell modal for list-level Shell actions", () => {
    window.location.hash = "#resources";
    executeModalMock.mockClear();
    shellModalMock.mockClear();

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: [],
        resources: [{ id: "app.resources.db" }],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "resources",
            label: "Resources",
            icon: getDocumentationIcon("resources"),
            count: 1,
            hasContent: true,
          },
        ],
      })
    );

    act(() => {
      window.dispatchEvent(
        new CustomEvent("docs:execute-element", {
          detail: { type: "resource", id: "app.resources.db" },
        })
      );
    });

    expect(shellModalMock).toHaveBeenCalledWith(
      expect.objectContaining({ isOpen: true, resourceId: "app.resources.db" })
    );
    expect(executeModalMock).not.toHaveBeenCalled();
  });

  it("ignores execute actions for unknown ids", () => {
    window.location.hash = "#events";
    executeModalMock.mockClear();
    shellModalMock.mockClear();

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: [],
        resources: [],
        events: [{ id: "app.events.hello" }],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "events",
            label: "Events",
            icon: getDocumentationIcon("events"),
            count: 1,
            hasContent: true,
          },
        ],
      })
    );

    act(() => {
      window.dispatchEvent(
        new CustomEvent("docs:execute-element", {
          detail: { type: "event", id: "app.events.nope" },
        })
      );
    });

    expect(executeModalMock).not.toHaveBeenCalled();
    expect(shellModalMock).not.toHaveBeenCalled();
  });

  it("pages the detail view to neighboring elements with a counter", () => {
    window.location.hash = "#element-app.tasks.two";

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: [
          { id: "app.tasks.one" },
          { id: "app.tasks.two" },
          { id: "app.tasks.three" },
        ],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "tasks",
            label: "Tasks",
            icon: getDocumentationIcon("tasks"),
            count: 3,
            hasContent: true,
          },
        ],
      })
    );

    expect(
      screen
        .getByRole("link", { name: "View previous element" })
        .getAttribute("href")
    ).toBe("#element-app.tasks.one");
    expect(
      screen
        .getByRole("link", { name: "View next element" })
        .getAttribute("href")
    ).toBe("#element-app.tasks.three");
    expect(screen.getByText("2 of 3")).toBeTruthy();
  });

  it("cycles the detail pager from last to first and back", () => {
    const tasks = [{ id: "app.tasks.one" }, { id: "app.tasks.two" }];
    const sections = [
      {
        id: "tasks",
        label: "Tasks",
        icon: getDocumentationIcon("tasks"),
        count: 2,
        hasContent: true,
      },
    ];

    window.location.hash = "#element-app.tasks.two";
    const { unmount } = render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks,
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections,
      })
    );
    expect(
      screen
        .getByRole("link", { name: "View next element" })
        .getAttribute("href")
    ).toBe("#element-app.tasks.one");
    unmount();

    window.location.hash = "#element-app.tasks.one";
    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks,
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections,
      })
    );
    expect(
      screen
        .getByRole("link", { name: "View previous element" })
        .getAttribute("href")
    ).toBe("#element-app.tasks.two");
  });

  it("pages a filtered-out detail to the list edges without a counter", () => {
    window.location.hash = "#element-app.tasks.hidden";

    render(
      React.createElement(DocumentationMainContent, {
        introspector: {
          ...createIntrospectorStub(),
          getTask: (id: string) => (id === "app.tasks.hidden" ? { id } : null),
        },
        sidebarWidth: 0,
        tasks: [{ id: "app.tasks.one" }, { id: "app.tasks.two" }],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "tasks",
            label: "Tasks",
            icon: getDocumentationIcon("tasks"),
            count: 2,
            hasContent: true,
          },
        ],
      })
    );

    expect(
      screen
        .getByRole("link", { name: "View previous element" })
        .getAttribute("href")
    ).toBe("#element-app.tasks.two");
    expect(
      screen
        .getByRole("link", { name: "View next element" })
        .getAttribute("href")
    ).toBe("#element-app.tasks.one");
    expect(screen.queryByText(/of 2/)).toBeNull();
  });

  it("jumps to the top of the detail card when paging", () => {
    window.location.hash = "#element-app.tasks.one";

    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: [{ id: "app.tasks.one" }, { id: "app.tasks.two" }],
        resources: [],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: [
          {
            id: "tasks",
            label: "Tasks",
            icon: getDocumentationIcon("tasks"),
            count: 2,
            hasContent: true,
          },
        ],
      })
    );

    const scrollSpy = Element.prototype.scrollIntoView as jest.Mock;
    scrollSpy.mockClear();

    fireEvent.click(screen.getByRole("link", { name: "View next element" }));

    // (jsdom never navigates on anchor clicks; the href targets are
    // covered above and the real jump is verified in the browser.)
    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: "instant",
      block: "start",
    });
    expect(scrollSpy.mock.instances[0]).toBe(
      document.querySelector(".docs-detail")
    );
  });
});

describe("DocumentationMainContent table order and pager", () => {
  const tableSections = [
    {
      id: "tasks",
      label: "Tasks",
      icon: getDocumentationIcon("tasks"),
      count: 4,
      hasContent: true,
    },
    {
      id: "resources",
      label: "Resources",
      icon: getDocumentationIcon("resources"),
      count: 1,
      hasContent: true,
    },
  ];
  // Source order a, b, c, d; title order b, d, c, a.
  const tasks = [
    { id: "app.tasks.a", meta: { title: "Delta" } },
    { id: "app.tasks.b", meta: { title: "Alpha" } },
    { id: "app.tasks.c", meta: { title: "Charlie" } },
    { id: "app.tasks.d", meta: { title: "Bravo" } },
  ];
  const titleSortedView: ElementTableView = {
    ...DEFAULT_ELEMENT_TABLE_VIEW,
    sort: { key: "title", direction: "asc" },
  };

  const renderTables = (taskList: Array<{ id: string }> = tasks) =>
    render(
      React.createElement(DocumentationMainContent, {
        introspector: createIntrospectorStub(),
        sidebarWidth: 0,
        tasks: taskList,
        resources: [{ id: "app.resources.db" }],
        events: [],
        hooks: [],
        middlewares: [],
        errors: [],
        asyncContexts: [],
        tags: [],
        topologyConnections: 0,
        sections: tableSections,
      })
    );

  const navigateTo = (hash: string) =>
    act(() => {
      window.location.hash = hash;
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

  const lastTableProps = () => {
    const calls = elementTableMock.mock.calls as unknown as Array<
      [
        {
          id: string;
          view: ElementTableView;
          onViewChange: (view: ElementTableView) => void;
        }
      ]
    >;
    return calls[calls.length - 1][0];
  };

  const pagerHref = (name: string) =>
    screen.getByRole("link", { name }).getAttribute("href");

  beforeEach(() => {
    elementTableMock.mockClear();
    Element.prototype.scrollIntoView = jest.fn();
  });

  it("hides the pager when the list holds only the shown element", () => {
    window.location.hash = "#element-app.tasks.a";
    renderTables([{ id: "app.tasks.a" }]);

    expect(screen.getByText("Back to Tasks")).toBeTruthy();
    expect(
      screen.queryByRole("navigation", { name: "Walk through elements" })
    ).toBeNull();
  });

  it("pages in the table's sorted order and keeps it for Back to list", () => {
    window.location.hash = "#tasks";
    renderTables();

    act(() => lastTableProps().onViewChange(titleSortedView));
    navigateTo("#element-app.tasks.c");

    // Title order b, d, c, a: c sits between d and a.
    expect(pagerHref("View previous element")).toBe("#element-app.tasks.d");
    expect(pagerHref("View next element")).toBe("#element-app.tasks.a");
    expect(screen.getByText("3 of 4")).toBeTruthy();

    navigateTo("#tasks");
    expect(lastTableProps().view).toEqual(titleSortedView);
  });

  it("pages only through rows the table search leaves visible", () => {
    window.location.hash = "#tasks";
    renderTables();

    act(() =>
      lastTableProps().onViewChange({
        ...DEFAULT_ELEMENT_TABLE_VIEW,
        filters: { ...DEFAULT_ELEMENT_TABLE_VIEW.filters, title: "r" },
      })
    );
    // "r" keeps Charlie and Bravo (c, d); "alpha" keeps Alpha alone.
    navigateTo("#element-app.tasks.c");
    expect(screen.getByText("1 of 2")).toBeTruthy();
    expect(pagerHref("View next element")).toBe("#element-app.tasks.d");

    navigateTo("#tasks");
    act(() =>
      lastTableProps().onViewChange({
        ...DEFAULT_ELEMENT_TABLE_VIEW,
        filters: { ...DEFAULT_ELEMENT_TABLE_VIEW.filters, title: "alpha" },
      })
    );
    navigateTo("#element-app.tasks.b");
    expect(
      screen.queryByRole("navigation", { name: "Walk through elements" })
    ).toBeNull();
  });

  it("starts another section's table fresh", () => {
    window.location.hash = "#tasks";
    renderTables();

    act(() => lastTableProps().onViewChange(titleSortedView));
    expect(lastTableProps().view).toEqual(titleSortedView);

    navigateTo("#resources");
    expect(lastTableProps()).toEqual(
      expect.objectContaining({
        id: "resources",
        view: DEFAULT_ELEMENT_TABLE_VIEW,
      })
    );

    navigateTo("#tasks");
    expect(lastTableProps().view).toEqual(DEFAULT_ELEMENT_TABLE_VIEW);
  });
});

it.each([
  ["telemetry", "Telemetry", "Task APM panel"],
  ["logs", "Logs", "Focused logs panel"],
])("opens the %s tab from its hash", (id, label, content) => {
  window.location.hash = `#${id}`;
  Element.prototype.scrollIntoView = jest.fn();
  render(
    React.createElement(DocumentationMainContent, {
      introspector: createIntrospectorStub(),
      sidebarWidth: 0,
      tasks: [],
      resources: [],
      events: [],
      hooks: [],
      middlewares: [],
      errors: [],
      asyncContexts: [],
      tags: [],
      topologyConnections: 0,
      sections: [
        {
          id,
          label,
          icon: getDocumentationIcon(id),
          count: null,
          hasContent: true,
        },
      ],
    })
  );
  expect(
    screen.getByRole("tab", { name: label }).getAttribute("aria-selected")
  ).toBe("true");
  expect(screen.getByText(content)).toBeTruthy();
});

it("keeps Live visible until Telemetry is ready and restores it without remounting", () => {
  window.history.replaceState(null, "", "#live");
  render(
    React.createElement(DocumentationMainContent, {
      introspector: createIntrospectorStub(),
      sidebarWidth: 0,
      tasks: [],
      resources: [],
      events: [],
      hooks: [],
      middlewares: [],
      errors: [],
      asyncContexts: [],
      tags: [],
      topologyConnections: 0,
      sections: ["Live", "Telemetry"].map((label) => ({
        id: label.toLowerCase(),
        label,
        icon: getDocumentationIcon(label.toLowerCase()),
        count: null,
        hasContent: true,
      })),
    })
  );
  const live = screen.getByText("Live activity").closest("section");
  expect(live?.hidden).toBe(false);

  fireEvent.click(screen.getByRole("tab", { name: "Telemetry" }));
  expect(live?.hidden).toBe(false);
  expect(
    screen.getByRole("status", { name: "Loading Telemetry" })
  ).toBeTruthy();
  expect(screen.getByText("Task APM panel").closest("section")?.hidden).toBe(
    true
  );

  act(() => markTelemetryReady?.());
  expect(live?.hidden).toBe(true);
  expect(
    screen.queryByRole("status", { name: "Loading Telemetry" })
  ).toBeNull();
  expect(screen.getByText("Task APM panel").closest("section")?.hidden).toBe(
    false
  );

  fireEvent.click(screen.getByRole("tab", { name: "Live" }));
  expect(screen.getByText("Live activity").closest("section")).toBe(live);
  expect(live?.hidden).toBe(false);
});

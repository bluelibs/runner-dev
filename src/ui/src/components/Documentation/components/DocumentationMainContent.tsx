import React from "react";
import { Introspector } from "../../../../../resources/models/Introspector";
import { TaskCard } from "./TaskCard";
import { ResourceCard } from "./ResourceCard";
import { MiddlewareCard } from "./MiddlewareCard";
import { EventCard } from "./EventCard";
import { HookCard } from "./HookCard";
import { TagCard } from "./TagCard";
import { ErrorCard } from "./ErrorCard";
import { AsyncContextCard } from "./AsyncContextCard";
import { DiagnosticsPanel } from "./DiagnosticsPanel";
import { TelemetryPanel } from "./TelemetryPanel";
import { LogsPanel } from "./LogsPanel";
import { LivePanel } from "./LivePanel";
import { TabLoadingIndicator } from "./TabLoadingIndicator";
import { ElementTable } from "./ElementTable";
import {
  DEFAULT_ELEMENT_TABLE_VIEW,
  getVisibleTableElements,
  type ElementTableView,
} from "./elementTable.utils";
import { buildDetailPager } from "./detailPager.utils";
import { DocsSection } from "./DocsSection";
import { TopologyPanel } from "./TopologyPanel";
import type {
  DocsContentPayload,
  DocumentationMode,
} from "../../../../../resources/docsPayload";
import { getDocumentationIcon } from "../config/documentationIcons";
import { useRetainedTabs } from "../hooks/useRetainedTabs";
import { DocIcon } from "./common/DocIcon";
import ExecuteModal from "./ExecuteModal";
import ShellModal from "./ShellModal";
import { formatId } from "../utils/formatting";
import { invokeEventById, invokeTaskById } from "../utils/invokeElement";

const ELEMENT_SECTION_IDS = new Set([
  "tasks",
  "resources",
  "events",
  "hooks",
  "middlewares",
  "errors",
  "asyncContexts",
  "tags",
]);

function parseElementIdFromHash(hash: string): string | null {
  const rawHash = hash.startsWith("#") ? hash.slice(1) : hash;
  let cleanHash = rawHash;
  try {
    cleanHash = decodeURIComponent(rawHash);
  } catch {
    cleanHash = rawHash;
  }
  if (!cleanHash.startsWith("element-")) return null;
  return cleanHash.slice("element-".length);
}

export interface DocumentationMainContentProps {
  introspector: Introspector;
  mode?: DocumentationMode;
  sidebarWidth: number;
  chatWidth?: number;
  isChatOpen?: boolean;
  chatPushesLeft?: boolean;
  // Control for the inline stats panel
  openStats?: () => void;
  isStatsOpen?: boolean;
  closeStats?: () => void;
  suspendRendering?: boolean;
  tasks: any[];
  resources: any[];
  events: any[];
  hooks: any[];
  middlewares: any[];
  errors: any[];
  asyncContexts: any[];
  tags: any[];
  docsContent?: DocsContentPayload;
  topologyConnections: number;
  sections: Array<{
    id: string;
    label: string;
    icon: string;
    count: number | null;
    hasContent: boolean;
  }>;
}

export const DocumentationMainContent: React.FC<
  DocumentationMainContentProps
> = ({
  introspector,
  mode = "live",
  sidebarWidth,
  chatWidth,
  isChatOpen,
  chatPushesLeft,
  openStats,
  isStatsOpen: _isStatsOpen,
  closeStats: _closeStats,
  suspendRendering = false,
  tasks,
  resources,
  events,
  hooks,
  middlewares,
  errors,
  asyncContexts,
  tags,
  docsContent,
  topologyConnections,
  sections,
}) => {
  const mainContentRef = React.useRef<HTMLDivElement>(null);
  const rootResource = introspector.getRoot();
  const runOptions = introspector.getRunOptions();
  const disposeOptions = runOptions.dispose;
  const executionContext = runOptions.executionContext;
  const formatBooleanOption = (value: boolean | null | undefined) => {
    if (typeof value === "boolean") return value ? "enabled" : "disabled";
    return "unknown";
  };
  const rootTitle =
    rootResource?.meta?.title || "Runner Application Documentation";
  const rootDescription =
    rootResource?.meta?.description ||
    "Complete overview of your application's architecture and components";

  const resolveSectionFromHash = React.useCallback(
    (hash: string): string => {
      const availableSections = new Set(sections.map((section) => section.id));
      const rawHash = hash.startsWith("#") ? hash.slice(1) : hash;
      const cleanHash = (() => {
        try {
          return decodeURIComponent(rawHash);
        } catch {
          return rawHash;
        }
      })();
      const pickSection = (sectionId: string): string =>
        availableSections.has(sectionId)
          ? sectionId
          : availableSections.has("overview")
          ? "overview"
          : sections[0]?.id || "overview";

      if (!cleanHash || cleanHash === "top" || cleanHash === "overview-stats") {
        return pickSection("overview");
      }

      if (cleanHash.startsWith("topology")) return pickSection("topology");

      if (availableSections.has(cleanHash)) return cleanHash;

      if (cleanHash.startsWith("element-")) {
        const elementId = cleanHash.slice("element-".length);
        if (introspector.getTask(elementId)) return pickSection("tasks");
        if (introspector.getResource(elementId))
          return pickSection("resources");
        if (introspector.getEvent(elementId)) return pickSection("events");
        if (introspector.getHook(elementId)) return pickSection("hooks");
        if (introspector.getMiddleware(elementId))
          return pickSection("middlewares");
        if (introspector.getError(elementId)) return pickSection("errors");
        if (introspector.getAsyncContext(elementId))
          return pickSection("asyncContexts");
        if (introspector.getTag(elementId)) return pickSection("tags");
      }

      return pickSection("overview");
    },
    [sections, introspector]
  );

  const scrollToHashTarget = React.useCallback(() => {
    const hash = window.location.hash;
    if (!hash || hash.length <= 1) return;

    const targetId = (() => {
      try {
        const decoded = decodeURIComponent(hash.slice(1));
        return decoded.startsWith("topology") ? "topology" : decoded;
      } catch {
        const fallback = hash.slice(1);
        return fallback.startsWith("topology") ? "topology" : fallback;
      }
    })();

    const target = document.getElementById(targetId);
    target?.scrollIntoView({ behavior: "instant", block: "start" });
  }, []);

  const handleOpenShell = React.useCallback(() => {
    window.dispatchEvent(
      new CustomEvent("docs:open-shell", { detail: { resourceId: null } })
    );
  }, []);

  // List-level Run/Emit/Shell actions dispatch `docs:execute-element`, but
  // the detail cards that used to listen are not mounted in list view —
  // so this level owns the modals and opens them directly by id.
  const [executeTarget, setExecuteTarget] = React.useState<{
    type: "task" | "event" | "resource";
    id: string;
  } | null>(null);

  React.useEffect(() => {
    if (mode === "catalog") return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ type: string; id: string }>).detail;
      if (!detail || typeof detail.id !== "string") return;
      if (
        detail.type !== "task" &&
        detail.type !== "event" &&
        detail.type !== "resource"
      ) {
        return;
      }
      const found =
        detail.type === "task"
          ? tasks.some((task) => task.id === detail.id)
          : detail.type === "event"
          ? events.some((event) => event.id === detail.id)
          : resources.some((resource) => resource.id === detail.id);
      if (found) setExecuteTarget({ type: detail.type, id: detail.id });
    };
    window.addEventListener("docs:execute-element", handler);
    return () => window.removeEventListener("docs:execute-element", handler);
  }, [mode, tasks, events, resources]);

  const executeTask =
    executeTarget?.type === "task"
      ? tasks.find((task) => task.id === executeTarget.id) ?? null
      : null;
  const executeEvent =
    executeTarget?.type === "event"
      ? events.find((event) => event.id === executeTarget.id) ?? null
      : null;

  const [activeSection, setActiveSection] = React.useState<string>(() =>
    resolveSectionFromHash(
      typeof window !== "undefined" ? window.location.hash : "#overview"
    )
  );
  const runtimeSection =
    mode !== "catalog" &&
    (activeSection === "live" || activeSection === "telemetry")
      ? activeSection
      : null;
  const runtimeTabs = useRetainedTabs(runtimeSection);
  const markRuntimeReady = runtimeTabs.markReady;
  const onLiveReady = React.useCallback(
    () => markRuntimeReady("live"),
    [markRuntimeReady]
  );
  const onTelemetryReady = React.useCallback(
    () => markRuntimeReady("telemetry"),
    [markRuntimeReady]
  );
  const [selectedElementId, setSelectedElementId] = React.useState<
    string | null
  >(() =>
    parseElementIdFromHash(
      typeof window !== "undefined" ? window.location.hash : ""
    )
  );

  // Table sort/search lives here, not in ElementTable (which unmounts while
  // a detail card shows), so the detail pager walks the rows in the order
  // the reader saw them and "Back to list" restores them. Another section
  // starts from a fresh table (state adjusted during render, React's
  // documented pattern for resetting state on a prop change).
  const [tableView, setTableView] = React.useState<ElementTableView>(
    DEFAULT_ELEMENT_TABLE_VIEW
  );
  const [tableViewSection, setTableViewSection] = React.useState(activeSection);
  if (tableViewSection !== activeSection) {
    setTableViewSection(activeSection);
    setTableView(DEFAULT_ELEMENT_TABLE_VIEW);
  }
  const tableViewProps = { view: tableView, onViewChange: setTableView };

  // Tab clicks swap the section in place without a hash jump; this flag
  // tells the scroll-into-view pass below to stand down for that switch.
  const suppressHashScrollRef = React.useRef(false);

  React.useEffect(() => {
    const updateFromHash = () => {
      suppressHashScrollRef.current = false;
      setActiveSection(resolveSectionFromHash(window.location.hash));
      setSelectedElementId(parseElementIdFromHash(window.location.hash));
    };

    window.addEventListener("hashchange", updateFromHash);
    updateFromHash();
    return () => window.removeEventListener("hashchange", updateFromHash);
  }, [resolveSectionFromHash]);

  React.useEffect(() => {
    if (suppressHashScrollRef.current || runtimeTabs.switching) return;
    const frameId = window.requestAnimationFrame(() => {
      scrollToHashTarget();
    });

    const timeoutId = window.setTimeout(() => {
      scrollToHashTarget();
    }, 80);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
    };
  }, [activeSection, runtimeTabs.switching, scrollToHashTarget]);

  const handleTabClick = React.useCallback(
    (sectionId: string) => {
      // Clicking the active tab is a no-op (same as re-assigning one hash).
      if (sectionId === activeSection) return;
      // Tabs swap content in place without a hash assignment, which would
      // yank the scroll position.
      // replaceState keeps the URL shareable without firing hashchange.
      suppressHashScrollRef.current = true;
      setActiveSection(sectionId);
      setSelectedElementId(null);
      try {
        window.history.replaceState(null, "", `#${sectionId}`);
      } catch {
        /* non-browser or restricted contexts keep in-memory state only */
      }
      window.dispatchEvent(
        new CustomEvent<string>("docs:select-section", { detail: sectionId })
      );
    },
    [activeSection]
  );

  const handleBackToList = React.useCallback(() => {
    window.location.hash = `#${activeSection}`;
  }, [activeSection]);

  // The detail section node survives card swaps, so paging can jump
  // straight to its top: most cards render no `element-…` anchor id
  // for the browser (or the hash-scroll pass) to find.
  const detailSectionRef = React.useRef<HTMLElement>(null);
  const handlePagerNavigate = React.useCallback(() => {
    detailSectionRef.current?.scrollIntoView({
      behavior: "instant",
      block: "start",
    });
  }, []);

  // Focused detail lookup: prefer the filtered list, fall back to the
  // introspector so deep links render even when filters hide the element.
  const detailElement = React.useMemo(() => {
    if (!selectedElementId || !ELEMENT_SECTION_IDS.has(activeSection)) {
      return null;
    }
    const findIn = <T extends { id: string }>(list: T[]): T | undefined =>
      list.find((item) => item.id === selectedElementId);
    switch (activeSection) {
      case "tasks":
        return findIn(tasks) ?? introspector.getTask(selectedElementId) ?? null;
      case "resources":
        return (
          findIn(resources) ??
          introspector.getResource(selectedElementId) ??
          null
        );
      case "events":
        return (
          findIn(events) ?? introspector.getEvent(selectedElementId) ?? null
        );
      case "hooks":
        return findIn(hooks) ?? introspector.getHook(selectedElementId) ?? null;
      case "middlewares":
        return (
          findIn(middlewares) ??
          introspector.getMiddleware(selectedElementId) ??
          null
        );
      case "errors":
        return (
          findIn(errors) ?? introspector.getError(selectedElementId) ?? null
        );
      case "asyncContexts":
        return (
          findIn(asyncContexts) ??
          introspector.getAsyncContext(selectedElementId) ??
          null
        );
      case "tags":
        return findIn(tags) ?? introspector.getTag(selectedElementId) ?? null;
      default:
        return null;
    }
  }, [
    activeSection,
    selectedElementId,
    tasks,
    resources,
    events,
    hooks,
    middlewares,
    errors,
    asyncContexts,
    tags,
    introspector,
  ]);

  // Ordered neighbors for the detail pager: readers cycle through the
  // section's rows as the table showed them (same sort and search) instead
  // of going back and forth to the list.
  const detailPager = React.useMemo(() => {
    if (!detailElement) return null;
    const listForSection = (): Array<{ id: string }> => {
      switch (activeSection) {
        case "tasks":
          return tasks;
        case "resources":
          return resources;
        case "events":
          return events;
        case "hooks":
          return hooks;
        case "middlewares":
          return middlewares;
        case "errors":
          return errors;
        case "asyncContexts":
          return asyncContexts;
        case "tags":
          return tags;
        default:
          return [];
      }
    };
    const visibleRows = getVisibleTableElements(listForSection(), tableView, {
      middlewareTypeFilters: activeSection === "middlewares",
    });
    return buildDetailPager(visibleRows, selectedElementId);
  }, [
    detailElement,
    activeSection,
    selectedElementId,
    tableView,
    tasks,
    resources,
    events,
    hooks,
    middlewares,
    errors,
    asyncContexts,
    tags,
  ]);

  const renderDetailCard = () => {
    if (!detailElement) return null;
    switch (activeSection) {
      case "tasks":
        return (
          <TaskCard
            task={detailElement}
            introspector={introspector}
            mode={mode}
          />
        );
      case "resources":
        return (
          <ResourceCard resource={detailElement} introspector={introspector} />
        );
      case "events":
        return (
          <EventCard
            event={detailElement}
            introspector={introspector}
            mode={mode}
          />
        );
      case "hooks":
        return <HookCard hook={detailElement} introspector={introspector} />;
      case "middlewares":
        return (
          <MiddlewareCard
            middleware={detailElement}
            introspector={introspector}
          />
        );
      case "errors":
        return <ErrorCard error={detailElement} introspector={introspector} />;
      case "asyncContexts":
        return (
          <AsyncContextCard
            asyncContext={detailElement}
            introspector={introspector}
          />
        );
      case "tags":
        return <TagCard tag={detailElement} introspector={introspector} />;
      default:
        return null;
    }
  };

  const activeSectionLabel =
    sections.find((section) => section.id === activeSection)?.label ??
    activeSection;

  return (
    <div
      ref={mainContentRef}
      className={`docs-main-content ${
        suspendRendering ? "docs-main-content--suspended" : ""
      }`}
      style={{
        marginLeft: `${
          sidebarWidth + (chatPushesLeft && isChatOpen ? chatWidth || 0 : 0)
        }px`,
        marginRight: undefined,
      }}
    >
      {suspendRendering && <div className="docs-main-overlay" />}
      <div className="docs-content-container">
        <header
          id="top"
          className={`docs-header ${
            activeSection === "overview" ? "docs-header--animated" : ""
          }`}
        >
          <h1>{rootTitle}</h1>
          <p>{rootDescription}</p>
        </header>

        <div className="docs-section-tabs" role="tablist" aria-label="Sections">
          {sections
            .filter((section) => !ELEMENT_SECTION_IDS.has(section.id))
            .map((section) => (
              <button
                key={section.id}
                type="button"
                role="tab"
                aria-selected={activeSection === section.id}
                className={`docs-section-tab ${
                  activeSection === section.id ? "docs-section-tab--active" : ""
                }`}
                onClick={() => handleTabClick(section.id)}
              >
                <span className="docs-section-tab__icon">
                  <DocIcon name={section.icon} size={14} />
                </span>
                <span className="docs-section-tab__label">{section.label}</span>
                {section.count !== null && (
                  <span className="docs-section-tab__count">
                    {section.count}
                  </span>
                )}
              </button>
            ))}
        </div>

        {mode !== "catalog" && runtimeTabs.visited.size > 0 && (
          <div className="docs-tab-content docs-runtime-content">
            {runtimeTabs.switching && (
              <TabLoadingIndicator
                label={
                  activeSection === "live"
                    ? "Loading Live"
                    : "Loading Telemetry"
                }
              />
            )}
            {runtimeTabs.visited.has("live") && (
              <section
                id="live"
                className="docs-section"
                hidden={runtimeTabs.visible !== "live"}
              >
                <LivePanel
                  detailed
                  introspector={introspector}
                  enabled={runtimeSection === "live"}
                  visible={runtimeTabs.visible === "live"}
                  onReady={onLiveReady}
                />
              </section>
            )}
            {runtimeTabs.visited.has("telemetry") && (
              <section
                id="telemetry"
                className="docs-section"
                hidden={runtimeTabs.visible !== "telemetry"}
              >
                <TelemetryPanel
                  enabled={runtimeSection === "telemetry"}
                  visible={runtimeTabs.visible === "telemetry"}
                  onReady={onTelemetryReady}
                />
              </section>
            )}
          </div>
        )}
        {mode !== "catalog" && activeSection === "logs" && (
          <section id="logs" className="docs-section">
            <LogsPanel introspector={introspector} />
          </section>
        )}

        {activeSection === "diagnostics" && (
          <section id="diagnostics" className="docs-section">
            <h2>
              <DocIcon
                name="diagnostics"
                size={18}
                className="doc-icon--accent"
              />{" "}
              Diagnostics
            </h2>
            <DiagnosticsPanel introspector={introspector} detailed />
          </section>
        )}

        {activeSection === "overview" && (
          <section id="overview" className="docs-section">
            <div className="overview-header">
              <h2>
                <DocIcon
                  name="overview"
                  size={18}
                  className="doc-icon--accent"
                />{" "}
                Overview
              </h2>
              {mode !== "catalog" && (
                <div className="overview-header__actions">
                  <button
                    type="button"
                    onClick={handleOpenShell}
                    aria-label="Open Runtime Shell"
                    title="Open Runtime Shell (Ctrl+`)"
                    className="clean-button overview-header__shell-button"
                  >
                    <span aria-hidden="true">
                      <DocIcon name="terminal" size={14} />
                    </span>
                    <span>Shell</span>
                  </button>
                  <button
                    type="button"
                    onClick={openStats}
                    aria-label="Open Performance Stats"
                    title="Open Performance Stats"
                    className="clean-button overview-header__stats-button"
                  >
                    <span aria-hidden="true">
                      <DocIcon name="chart" size={14} />
                    </span>
                    <span>Stats</span>
                  </button>
                </div>
              )}
            </div>
            <div className="overview-grid">
              <a href="#tasks" className="card card--tasks">
                <h3>Tasks</h3>
                <div className="count">{tasks.length}</div>
              </a>
              <a href="#resources" className="card card--resources">
                <h3>Resources</h3>
                <div className="count">{resources.length}</div>
              </a>
              <a href="#events" className="card card--events">
                <h3>Events</h3>
                <div className="count">{events.length}</div>
              </a>
              <a href="#middlewares" className="card card--middlewares">
                <h3>Middleware</h3>
                <div className="count">{middlewares.length}</div>
              </a>
              <a href="#hooks" className="card card--hooks">
                <h3>Hooks</h3>
                <div className="count">{hooks.length}</div>
              </a>
              {errors.length > 0 && (
                <a href="#errors" className="card card--errors">
                  <h3>Errors</h3>
                  <div className="count">{errors.length}</div>
                </a>
              )}
              {asyncContexts.length > 0 && (
                <a href="#asyncContexts" className="card card--async-contexts">
                  <h3>Async Contexts</h3>
                  <div className="count">{asyncContexts.length}</div>
                </a>
              )}
              <a href="#tags" className="card card--tags">
                <h3>Tags</h3>
                <div className="count">{tags.length}</div>
              </a>
              <a href="#topology" className="card card--topology">
                <h3>Topology</h3>
                <div className="count">{topologyConnections}</div>
              </a>
            </div>

            <div className="overview-run-info">
              <h3>Run Info</h3>
              <div className="overview-run-info__grid">
                <div className="overview-run-info__item overview-run-info__item--root">
                  <span className="overview-run-info__label">Root</span>
                  <a
                    href={`#element-${rootResource?.id}`}
                    className="overview-run-info__value overview-run-info__link"
                    title={rootResource?.id}
                  >
                    {rootResource?.meta?.title || rootResource?.id || "—"}
                  </a>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">Mode</span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${runOptions.mode}`}
                  >
                    {runOptions.mode}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">Debug</span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${
                      runOptions.debugMode || (runOptions.debug ? "on" : "off")
                    }`}
                  >
                    {runOptions.debugMode || (runOptions.debug ? "on" : "off")}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">Logs</span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${
                      runOptions.logsEnabled
                        ? runOptions.logsPrintThreshold || "enabled"
                        : "disabled"
                    }`}
                  >
                    {runOptions.logsEnabled
                      ? runOptions.logsPrintThreshold || "enabled"
                      : "disabled"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">Lifecycle</span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${runOptions.lifecycleMode}`}
                  >
                    {runOptions.lifecycleMode}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">
                    Dispose Total
                  </span>
                  <span className="overview-run-info__value">
                    {typeof disposeOptions.totalBudgetMs === "number"
                      ? `${disposeOptions.totalBudgetMs}ms`
                      : "unknown"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">
                    ⌛ Dispose Drain
                  </span>
                  <span className="overview-run-info__value">
                    {typeof disposeOptions.drainingBudgetMs === "number"
                      ? `${disposeOptions.drainingBudgetMs}ms`
                      : "unknown"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">
                    Cooldown Window
                  </span>
                  <span className="overview-run-info__value">
                    {typeof disposeOptions.cooldownWindowMs === "number"
                      ? `${disposeOptions.cooldownWindowMs}ms`
                      : "unknown"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">Dry Run</span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${
                      runOptions.dryRun ? "yes" : "no"
                    }`}
                  >
                    {runOptions.dryRun ? "yes" : "no"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">Lazy</span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${
                      runOptions.lazy ? "yes" : "no"
                    }`}
                  >
                    {runOptions.lazy ? "yes" : "no"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">
                    Error Boundary
                  </span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${formatBooleanOption(
                      runOptions.errorBoundary
                    )}`}
                  >
                    {formatBooleanOption(runOptions.errorBoundary)}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">
                    Shutdown Hooks
                  </span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${formatBooleanOption(
                      runOptions.shutdownHooks
                    )}`}
                  >
                    {formatBooleanOption(runOptions.shutdownHooks)}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">
                    Execution Context
                  </span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${
                      executionContext.enabled ? "enabled" : "disabled"
                    }`}
                  >
                    {executionContext.enabled ? "enabled" : "disabled"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">
                    Cycle Detection
                  </span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${formatBooleanOption(
                      executionContext.cycleDetection
                    )}`}
                  >
                    {formatBooleanOption(executionContext.cycleDetection)}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">
                    Unhandled Handler
                  </span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${
                      runOptions.hasOnUnhandledError ? "present" : "missing"
                    }`}
                  >
                    {runOptions.hasOnUnhandledError ? "present" : "missing"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">Log Strategy</span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${
                      runOptions.logsPrintStrategy || "unknown"
                    }`}
                  >
                    {runOptions.logsPrintStrategy || "unknown"}
                  </span>
                </div>
                <div className="overview-run-info__item">
                  <span className="overview-run-info__label">Log Buffer</span>
                  <span
                    className={`overview-run-info__badge overview-run-info__badge--${
                      runOptions.logsBuffer ? "enabled" : "disabled"
                    }`}
                  >
                    {runOptions.logsBuffer ? "enabled" : "disabled"}
                  </span>
                </div>
              </div>
            </div>

            {docsContent && (
              <div className="overview-support-block">
                <DocsSection
                  docsContent={docsContent}
                  id="docs-support"
                  title="Docs & Support"
                  description="Reference guides for Runner, plus quick ways to report issues or reach the creator."
                  actions={
                    <>
                      <a
                        href="https://github.com/bluelibs/runner/issues/new"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="overview-support-block__action overview-support-block__action--issue"
                      >
                        Submit an Issue
                      </a>
                      <a
                        href="mailto:theodor@bluelibs.com"
                        className="overview-support-block__action overview-support-block__action--contact"
                      >
                        Support
                      </a>
                    </>
                  }
                />
              </div>
            )}
          </section>
        )}

        {activeSection === "topology" && (
          <TopologyPanel
            introspector={introspector}
            tasks={tasks}
            resources={resources}
            events={events}
            hooks={hooks}
            middlewares={middlewares}
            errors={errors}
            asyncContexts={asyncContexts}
            tags={tags}
          />
        )}

        {/* Inline stats panel is no longer rendered here; overlay is handled by parent */}

        {detailElement ? (
          <section ref={detailSectionRef} className="docs-section docs-detail">
            <div className="docs-detail__nav">
              <button
                type="button"
                className="docs-detail__back"
                onClick={handleBackToList}
                title="Back to list (Esc)"
              >
                <DocIcon name="arrow-left" size={14} />
                <span>Back to {activeSectionLabel}</span>
              </button>
              <span className="docs-detail__id" title={selectedElementId ?? ""}>
                {selectedElementId}
              </span>
            </div>
            {renderDetailCard()}
            {detailPager && (
              <nav
                className="docs-detail__pager"
                aria-label="Walk through elements"
              >
                <a
                  href={`#element-${detailPager.previous.id}`}
                  className="docs-detail__back"
                  title={detailPager.previous.id}
                  aria-label="View previous element"
                  onClick={handlePagerNavigate}
                >
                  <DocIcon name="arrow-left" size={14} />
                  <span>Previous</span>
                </a>
                {detailPager.position !== null && (
                  <span className="docs-detail__position">
                    {detailPager.position} of {detailPager.total}
                  </span>
                )}
                <a
                  href={`#element-${detailPager.next.id}`}
                  className="docs-detail__back"
                  title={detailPager.next.id}
                  aria-label="View next element"
                  onClick={handlePagerNavigate}
                >
                  <span>Next</span>
                  <DocIcon name="arrow-right" size={14} />
                </a>
              </nav>
            )}
          </section>
        ) : (
          <>
            {activeSection === "tasks" && tasks.length > 0 && (
              <ElementTable
                elements={tasks}
                resources={resources}
                {...tableViewProps}
                title="Tasks Overview"
                icon={getDocumentationIcon("tasks")}
                id="tasks"
                enableActions={mode === "catalog" ? undefined : "task"}
                onAction={(el) => {
                  if (mode === "catalog") return;
                  // Ask the TaskCard to open its Run modal via a custom event
                  window.dispatchEvent(
                    new CustomEvent("docs:execute-element", {
                      detail: { type: "task", id: el.id },
                    })
                  );
                }}
              />
            )}

            {activeSection === "resources" && resources.length > 0 && (
              <ElementTable
                elements={resources}
                resources={resources}
                {...tableViewProps}
                title="Resources Overview"
                icon={getDocumentationIcon("resources")}
                id="resources"
                enableActions={mode === "catalog" ? undefined : "resource"}
                onAction={(el) => {
                  if (mode === "catalog") return;
                  // Ask the ResourceCard to open its Shell modal via a custom event
                  window.dispatchEvent(
                    new CustomEvent("docs:execute-element", {
                      detail: { type: "resource", id: el.id },
                    })
                  );
                }}
              />
            )}

            {activeSection === "events" && events.length > 0 && (
              <ElementTable
                elements={events}
                resources={resources}
                {...tableViewProps}
                title="Events Overview"
                icon={getDocumentationIcon("events")}
                id="events"
                enableActions={mode === "catalog" ? undefined : "event"}
                onAction={(el) => {
                  if (mode === "catalog") return;
                  // Ask the EventCard to open its Emit modal via a custom event
                  window.dispatchEvent(
                    new CustomEvent("docs:execute-element", {
                      detail: { type: "event", id: el.id },
                    })
                  );
                }}
              />
            )}

            {activeSection === "hooks" && hooks.length > 0 && (
              <ElementTable
                elements={hooks}
                resources={resources}
                {...tableViewProps}
                title="Hooks Overview"
                icon={getDocumentationIcon("hooks")}
                id="hooks"
              />
            )}

            {activeSection === "errors" && errors.length > 0 && (
              <ElementTable
                elements={errors}
                resources={resources}
                {...tableViewProps}
                title="Errors Overview"
                icon={getDocumentationIcon("errors")}
                id="errors"
              />
            )}

            {activeSection === "asyncContexts" && asyncContexts.length > 0 && (
              <ElementTable
                elements={asyncContexts}
                resources={resources}
                {...tableViewProps}
                title="Async Contexts Overview"
                icon={getDocumentationIcon("asyncContexts")}
                id="asyncContexts"
              />
            )}

            {activeSection === "middlewares" && middlewares.length > 0 && (
              <ElementTable
                elements={middlewares}
                resources={resources}
                {...tableViewProps}
                title="Middleware Overview"
                icon={getDocumentationIcon("middlewares")}
                id="middlewares"
                middlewareTypeFilters
              />
            )}

            {activeSection === "tags" && tags.length > 0 && (
              <ElementTable
                elements={tags}
                resources={resources}
                {...tableViewProps}
                title="Tags Overview"
                icon={getDocumentationIcon("tags")}
                id="tags"
              />
            )}
          </>
        )}
        {mode !== "catalog" && executeTask && (
          <ExecuteModal
            isOpen
            title={executeTask.meta?.title || formatId(executeTask.id)}
            schemaString={executeTask.inputSchema}
            onClose={() => setExecuteTarget(null)}
            onInvoke={({ inputJson }) =>
              invokeTaskById(executeTask.id, inputJson)
            }
          />
        )}
        {mode !== "catalog" && executeEvent && (
          <ExecuteModal
            isOpen
            title={executeEvent.meta?.title || formatId(executeEvent.id)}
            schemaString={executeEvent.payloadSchema}
            onClose={() => setExecuteTarget(null)}
            onInvoke={({ inputJson }) =>
              invokeEventById(executeEvent.id, inputJson)
            }
          />
        )}
        {mode !== "catalog" && executeTarget?.type === "resource" && (
          <ShellModal
            key={executeTarget.id}
            isOpen
            onClose={() => setExecuteTarget(null)}
            resourceId={executeTarget.id}
          />
        )}
      </div>
    </div>
  );
};

import React, { useCallback, useState } from "react";
import { ApmPanel } from "./live/ApmPanel";
import { DocIcon } from "./common/DocIcon";
import { DEFAULT_POLL_INTERVAL_MS } from "../hooks/useLiveStream";
import { useRetainedTabs } from "../hooks/useRetainedTabs";

import { ErrorTracker } from "./live/ErrorTracker";
import { exportHistory } from "./live/telemetryExport";
import { TelemetryExportButton } from "./live/TelemetryExportButton";
import { TabLoadingIndicator } from "./TabLoadingIndicator";

export function TelemetryPanel({
  enabled = true,
  visible = true,
  onReady,
}: {
  enabled?: boolean;
  visible?: boolean;
  onReady?: () => void;
}) {
  const [active, setActive] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [view, setView] = useState<"performance" | "errors">("performance");
  const tabs = useRetainedTabs(view);
  const markReady = tabs.markReady;
  const onPerformanceReady = useCallback(() => {
    markReady("performance");
    onReady?.();
  }, [markReady, onReady]);
  const onTrackerReady = useCallback(() => {
    markReady("errors");
    onReady?.();
  }, [markReady, onReady]);
  const updates = {
    active,
    refreshKey,
    pollInterval: DEFAULT_POLL_INTERVAL_MS,
  };
  return (
    <div className="live-panel">
      <div className="live-header">
        <h2>
          <DocIcon name="chart" size={18} className="doc-icon--accent" />{" "}
          Telemetry
        </h2>
        <div className="live-controls telemetry-controls">
          <TelemetryExportButton
            label="Export telemetry JSON"
            onExport={exportHistory}
          />
          <button className="clean-button" onClick={() => setActive(!active)}>
            {active ? "⏸ Pause" : "▶ Resume"} Updates
          </button>
          <button
            className="clean-button"
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            Refresh
          </button>
        </div>
      </div>
      <div className="telemetry-views" role="group" aria-label="Telemetry view">
        <button
          aria-pressed={view === "performance"}
          onClick={() => setView("performance")}
        >
          <DocIcon name="chart" size={15} /> Performance
        </button>
        <button
          aria-pressed={view === "errors"}
          onClick={() => setView("errors")}
        >
          <DocIcon name="error" size={15} /> Error tracker
        </button>
      </div>
      <div className="docs-tab-content">
        {tabs.switching && (
          <TabLoadingIndicator
            label={
              view === "errors"
                ? "Loading error tracker"
                : "Loading performance"
            }
          />
        )}
        {tabs.visited.has("performance") && (
          <div hidden={tabs.visible !== "performance"}>
            <ApmPanel
              {...updates}
              enabled={enabled && view === "performance"}
              visible={visible && tabs.visible === "performance"}
              onReady={onPerformanceReady}
            />
          </div>
        )}
        {tabs.visited.has("errors") && (
          <div hidden={tabs.visible !== "errors"}>
            <ErrorTracker
              {...updates}
              enabled={enabled && view === "errors"}
              visible={visible && tabs.visible === "errors"}
              onReady={onTrackerReady}
            />
          </div>
        )}
      </div>
    </div>
  );
}

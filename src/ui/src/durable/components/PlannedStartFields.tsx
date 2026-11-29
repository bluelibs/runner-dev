import { useState } from "react";
import type { PlannedStartTime } from "../../../../durable/shared/types";

export function PlannedStartFields({
  onChange,
}: {
  onChange: (timing: PlannedStartTime | null) => void;
}) {
  const [mode, setMode] = useState("at");
  const [value, setValue] = useState("");
  function changeValue(next: string) {
    setValue(next);
    if (mode === "at") {
      const at = new Date(next);
      onChange(at.getTime() > Date.now() ? { at: at.toISOString() } : null);
    } else {
      const delay = Number(next) * 60_000;
      onChange(
        next.trim() !== "" && Number.isSafeInteger(delay) && delay > 0
          ? { delay }
          : null
      );
    }
  }
  return (
    <div className="field-row">
      <label className="field">
        <span className="field-label">Run once</span>
        <select
          className="select"
          value={mode}
          onChange={(event) => {
            setMode(event.target.value);
            setValue("");
            onChange(null);
          }}
        >
          <option value="at">At a specific time</option>
          <option value="delay">After a delay</option>
        </select>
      </label>
      <label className="field">
        <span className="field-label">
          {mode === "at" ? "Start time (local)" : "Delay in minutes"}
        </span>
        <input
          className="text-input"
          type={mode === "at" ? "datetime-local" : "number"}
          min={mode === "delay" ? 0 : undefined}
          step={mode === "delay" ? "any" : undefined}
          value={value}
          onChange={(event) => changeValue(event.target.value)}
        />
      </label>
    </div>
  );
}

import type { KeyboardEvent, ReactNode } from "react";

const tabs = [
  { id: "upcoming", label: "Upcoming starts" },
  { id: "recurring", label: "Recurring schedules" },
] as const;

export type ScheduleTab = (typeof tabs)[number]["id"];

export function ScheduleTabs({
  active,
  onSelect,
  panels,
}: {
  active: ScheduleTab;
  onSelect: (tab: ScheduleTab) => void;
  panels: Record<ScheduleTab, { count: number | null; content: ReactNode }>;
}) {
  function onKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    tab: ScheduleTab
  ) {
    let next: ScheduleTab;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        next = tab === "upcoming" ? "recurring" : "upcoming";
        break;
      case "Home":
        next = "upcoming";
        break;
      case "End":
        next = "recurring";
        break;
      default:
        return;
    }
    event.preventDefault();
    onSelect(next);
    document.getElementById(`schedule-tab-${next}`)?.focus();
  }

  return (
    <>
      <div className="schedule-tabs" role="tablist" aria-label="Schedule lists">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`schedule-tab-${id}`}
            aria-selected={active === id}
            aria-controls={`schedule-panel-${id}`}
            tabIndex={active === id ? 0 : -1}
            onClick={() => onSelect(id)}
            onKeyDown={(event) => onKeyDown(event, id)}
          >
            {label}{" "}
            <span className="schedule-tab-count">
              {panels[id].count ?? "—"}
            </span>
          </button>
        ))}
      </div>
      {tabs.map(({ id }) => (
        <section
          key={id}
          role="tabpanel"
          id={`schedule-panel-${id}`}
          aria-labelledby={`schedule-tab-${id}`}
          hidden={active !== id}
        >
          {panels[id].content}
        </section>
      ))}
    </>
  );
}

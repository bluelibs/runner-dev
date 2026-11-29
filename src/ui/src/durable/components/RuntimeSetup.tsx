import type {
  DurableRuntimeBackend,
  DurableRuntimeDescriptor,
} from "../../../../durable/shared/runtime";
import { Modal } from "./Modal";

const BACKENDS: Record<
  DurableRuntimeBackend,
  { name: string; detail: string }
> = {
  sqlite: {
    name: "SQLite",
    detail: "Embedded database opened by the runtime.",
  },
  postgres: {
    name: "PostgreSQL",
    detail: "The runtime uses a PostgreSQL client to reach its database.",
  },
  redis: {
    name: "Redis",
    detail: "The runtime uses a Redis client to reach its store.",
  },
  "persistent-memory": {
    name: "File-backed memory",
    detail: "In-process state backed by a file.",
  },
  memory: {
    name: "Memory",
    detail: "State lives in the application process and is lost on restart.",
  },
  custom: {
    name: "Custom store",
    detail: "The application manages the storage connection.",
  },
};

export function RuntimeSetup({
  runtimes,
  selectedId,
  onClose,
}: {
  runtimes: DurableRuntimeDescriptor[];
  selectedId: string;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Setup"
      subtitle="How Studio reaches your application's durable runtimes and stores."
      onClose={onClose}
    >
      <div className="runtime-setup">
        <div className="runtime-setup-api">
          <div>
            <span>Durable Studio</span>
            <small>Browser</small>
          </div>
          <span className="runtime-setup-arrow" aria-hidden="true">
            →
          </span>
          <div>
            <span>Runner Dev REST API</span>
            <code>{window.location.origin}/durable/api</code>
          </div>
        </div>
        <section aria-labelledby="runtime-setup-runtimes">
          <h3 id="runtime-setup-runtimes">Application runtimes</h3>
          <p>
            The API routes requests using each runtime's <code>runtimeId</code>.
          </p>
          <ul className="runtime-setup-list">
            {runtimes.map((runtime) => {
              const backend = runtime.backend && BACKENDS[runtime.backend];
              const selected = runtime.id === selectedId;
              return (
                <li
                  className="runtime-setup-row"
                  key={runtime.id}
                  aria-current={selected || undefined}
                >
                  <div>
                    <strong>{runtime.title}</strong>
                    {runtime.id !== runtime.title && <code>{runtime.id}</code>}
                    {selected && (
                      <span className="runtime-setup-selected">Selected</span>
                    )}
                  </div>
                  <span className="runtime-setup-arrow" aria-hidden="true">
                    →
                  </span>
                  <div>
                    <span className="runtime-setup-label">Persistence</span>
                    <strong>{backend?.name ?? "Backend unreported"}</strong>
                    {backend && <small>{backend.detail}</small>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </Modal>
  );
}

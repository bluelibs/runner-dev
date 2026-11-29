# Changelog

Notable changes to `@bluelibs/runner-dev`. Versions are chosen when a release ships; until then, changes collect under "Unreleased".

## 6.13.0 — 2026-11-29

- Durable Overview and Executions keep their current results visible while new filters load. Open filtered history from Overview insights or the **Live**, **Failed**, and **Stuck** sidebar shortcuts. **Latest activity** loads older runs as you scroll.
- **Setup** shows how Durable Studio connects to each discovered runtime and which storage backend that runtime reports.
- **Upcoming starts** and **Recurring schedules** have separate count tabs. Open one-time timer details or select **View runs** to inspect a recurring schedule and browse its retained history in pages of up to 25 runs.
- Switching between **Live** and **Telemetry**, or between **Performance** and **Error tracker**, keeps the current view visible while the next one loads. Visited views retain their results and resume refreshing on return.
- Docs element tables render more rows as you scroll. Search and sorting still cover the complete catalog. The local preview includes a larger task catalog and a multi-page schedule history.

## 6.12.0 — 2026-11-28

- Topology replaces its diagrams with a searchable relationship browser. Browse elements by registration owner, follow incoming and outgoing relationships, and share a link to a downstream impact path up to four steps deep.
- Select a workflow in the Durable catalog to open its executions across all versions in the selected runtime. Studio clears previous execution filters so they cannot hide matching runs.
- In **Durable → Schedules**, use **Plan a run** to start a workflow version once at a local time or after a delay. **Upcoming starts** shows pending one-time runs alongside the next tick of active recurring schedules in time order.
- Applications now define recurring schedules. Move any cron or interval creation calls from `POST /durable/api/schedules` to the application's `durable.ensureSchedule()`. Studio still supports editing, pausing, resuming, and deleting existing recurring schedules. The POST endpoint accepts one-time starts with `at` or `delay`.

## 6.11.1 — 2026-11-27

- Telemetry, log searches, and Durable catalog and schedule views show skeletons while data loads. Correlated traces open immediately, and background refreshes keep the current results visible.

## 6.11.0 — 2026-11-27

- Search retained logs by message, source, level, correlation ID, and structured data. Open **Errors · grouped** from the log filter or **Telemetry → Error tracker** to inspect duplicate counts, individual occurrences, and correlated traces.
- Copy an investigation prompt for a selected occurrence, or export filtered logs, issues, traces, performance summaries, and retained telemetry as JSON.
- Store live history in Redis, ClickHouse, or PostgreSQL alongside the existing memory and SQLite options. The tracker reports recording failures while application tasks, hooks, and events continue running.
- Browse registered workflow versions and durable events in **Durable → Workflow catalog**. Search names, keys, and descriptions before the first execution.
- Open a cron or interval schedule in **Durable → Schedules** to see its retained runs and inspect an execution. Cron rows show the expression and configured time zone.

## 6.10.0 — 2026-11-27

### Added

- **Runner 6.10 Durable Studio support:**
  - **Storage backend discovery & badges:** Detects `SqliteStore` (`SQLITE`), `PostgresStore` (`POSTGRES`), `RedisStore` (`REDIS`), `PersistentMemoryStore` (`FILE MEMORY`), `MemoryStore` (`MEMORY`), and custom stores (`CUSTOM`), advertising `command`, `reset`, and `replay` capabilities dynamically alongside `pause`/`resume`/`restart`/`state`.
  - **Multi-version workflows:** Allows multiple workflow `version` tasks under one shared `key`, shows `vN` / `Nv` badges across the overview, sidebar, execution list, schedules, and detail headers, and adds a `Version` selector with per-version presets in `StartModal` and `ScheduleModal`.
  - **Tracked workflow commands:** Added `POST /durable/api/executions/:id/commands` and the `Send command` modal (`CommandModal`) with schema validation, optional `idempotencyKey`, and graceful queued/pending feedback on paused runs.
  - **Ordered history, checkpoint branching & replay export:** Incorporates `store.listExecutionHistory()` (`command`, `state`, `continue`, nested `parentStepId` steps, and `stateAfter` snapshots) into timelines, adds `POST /durable/api/executions/:id/reset` with `ResetDialog` / inline `Reset before` buttons and clickable `Branched from` lineage banners, and adds `GET /durable/api/executions/:id/replay` fixture export.
  - **Two-stage retention visibility:** Displays history/receipt retention policies and collection timestamps in the Data tab, marks collected executions with `History collected` guardrails, and preserves completion receipts and results.
- **Docs UI durable metadata:** Added durable workflow `Version: vN` rendering to `TaskCard` and `DURABLE` badge + bridge key/compensation metadata to `EventCard` (`tags.durableEvent`).
- **Upgraded local durable preview (`npm run play:durable`):** Serves both an in-memory SQLite durable runtime (`operations-sqlite`) and a memory runtime (`finance-memory`) with multi-version workflows, live commands, checkpoint reset branches, paused/sleeping/failed runs, and a history-collected retention example using `timers: { pollIntervalMs }`.

### Changed

- Scaffolded `runner-dev new` projects target `@bluelibs/runner` `^6.10.0` and `@bluelibs/runner-dev` `^6.10.0` (while `@bluelibs/runner-dev` retains `^6.6.0` peer compatibility).
- Durable Studio `StartExecution`, `CreateSchedule`, and `Restart` pass resolved task definitions for versioned workflow compatibility, allow restarting `continued_as_new` chains whose tip is terminal/paused, and map Runner durable conflict/invariant errors to HTTP `409` / `400`.

### Fixed

- Durable Studio keeps the last successful data visible when a feed fails and lets operators retry each feed independently. Stalled reads time out after 30 seconds. A failed refresh after a successful write reports a read error.
- Schedule forms retain drafts after rejected saves, let operators retry a failed cadence preview in place, and ask for confirmation before deletion.
- Execution actions guard against duplicate submissions and stale selections. Browser Back and Forward restore the selected runtime, view, execution, and filters. The overview shows available schedule metrics during a history outage and counts each execution needing attention once. Dialogs restore keyboard focus, and workflow navigation collapses on narrow screens.

- Avoided duplicate durable workflow key errors in `discoverRuntimes` when multiple immutable versions share a workflow `key`.
- Fixed Windows fallback reading `COMPACT_GUIDE.md` in `readRunnerDevCompactGuide` and Windows git symlink stub handling in `scripts/pack-npm-skills.mjs`.
- Terminal executions without a recorded result now show their final status in the Data tab.

## 6.9.2 — 2026-11-12

### Fixed

- Clear dependency audit findings in the repository and generated projects, including runtime HTTP parsing, MCP, schema validation and development tooling. Use patched glob tooling and a reviewed Jest configuration merger without suppressing findings.
- Upgrade runtime validation to Zod 4 while preserving Zod 3 and Zod 4 schema exports and HTTP 400 responses for consumer validation failures. Keep Apollo Server at 5.5.1 so consumer installs can resolve patched GraphQL utilities.
- Keep the previous durable execution detail and active tab visible while switching executions; disable detail controls until the selected execution loads.
- Identify Redis and ClickHouse APM storage separately while preserving persistence status.
- Generate new projects with `@bluelibs/runner-dev` `^6.9.2`.

## 6.9.1 — 2026-10-15

### Fixed

- Restore CI coverage thresholds with durable dashboard interaction, pagination and API contract tests.
- Update the MCP SDK and vulnerable runtime/tooling dependencies. Pin a reviewed braces depth-guard derivative and use scoped coverage-tooling overrides to remove unpatched dependency chains without suppressing audit findings.
- Require Node.js 22.15+ for the patched GraphQL dependency chain and align generated project requirements.
- Work that starts through a handle opened during a task or hook (an HTTP listener from a `ready` hook, a timer, a poller) no longer inherits that run's APM parent, root and correlation id once the run has finished. Such work opens its own chain and APM counts it as direct; before, every request served by a listener started in a `ready` hook was attributed to `system.events.ready` under one correlation id.

## 6.9.0 — 2026-10-07

### Added

- **Opt-in task and hook APM** through `dev.with({ apm: true })`, with separate task/hook performance views, retained-window percentiles, direct/nested filtering and failure trace drill-down. APM stays disabled by default; the Logs tab separates log inspection from performance metrics.
- **APM persistence and retention** with SQLite, ClickHouse, Redis and custom resource providers. Count, byte and date retention apply to stored samples and dashboard queries; remote adapters use bounded batches and expose queue/write failures. Redis uses optional `ioredis`; ClickHouse uses the native HTTP client.
- **Durable Workflows dashboard** at `/durable`, discovered from the application's existing runtimes. It supports workflow and execution inspection, signals, schedules and supported operator actions behind the existing HTTP authentication and Host guards. Static catalogs do not expose this live dashboard.
- **The docs UI works on phones.** At 768px and below the sidebar becomes a slide-in drawer behind a top bar with menu and search buttons; it closes when you navigate, tap outside it or press `Esc`. The layout is pure CSS, so server-rendered pages are correct before hydration and desktop is unchanged.
- Below 560px, overview tables stack into one card per element (title, usage, full id, description), element card headers stack their actions under the title, the Diagnostics tabs become a swipeable row, and the overview tiles sit two per row.

### Changed

- Newly generated projects depend on `@bluelibs/runner-dev` `^6.9.0`.
- **Large docs graphs stay compact.** Config, context, tag and middleware display values replace embedded Runner definitions with `{ $runner, id }` references, preserving configured settings. Shared operator graphs no longer expand repeatedly inside root configuration. Display previews stop at 10,000 values, 40 levels and 128,000 string characters with explicit `[Truncated]` markers; registered elements are never capped.
- Docs payloads and static catalogs omit duplicated tag element bodies. Hydration rebuilds all tag relations from the complete element lists; older catalogs remain readable and GraphQL keeps its existing tag relation shape.
- `/docs/data` coalesces concurrent requests and reuses one prepared response for five seconds per current namespace. Hot swaps and coverage changes appear after that window. Failed builds retry normally.
- Eligible HTTP responses, including GraphQL and Durable API JSON, negotiate compression by default above 1 KiB with fast settings. SSE stays uncompressed for immediate event delivery; non-compressible and `no-transform` responses are skipped. Docs JSON, JavaScript and CSS negotiate gzip, reuse compressed responses and support private ETag revalidation. Reverse proxies must forward encoding and conditional request headers to benefit from these transport optimizations.
- **SQLite telemetry runs in worker threads.** Both APM samples and live logs, emissions, errors and runs use bounded queues with worker-owned connections and atomic batches. Recording accepts snapshots before their disk commit; graceful disposal drains them, while abrupt termination may lose the pending batch. Queue overflow and write failures remain visible. SQL, lock waits, restoration and retention no longer run on the application thread.
- **Direct SQLite adapter callers must await `load()` and `close()`.** `sqlitePersistence({ file })` now exposes async restoration, `flush()` for disk acknowledgement, and `status()` with pending entries/errors. Runner-managed resources handle this automatically. Custom `LivePersistence.load()` may return a snapshot or a promise; `append()` still accepts synchronously and returns `undefined`.

### Fixed

- The main content area included its padding on top of the viewport height, so jumping to a section scrolled a hidden outer container and slid the page up under the top edge.
- Diagnostics items with long dotted ids no longer stretch past their card.
- On narrow screens the topology "Fit" now shows the whole graph: compact canvases use insets that match their controls and can zoom out to 0.25 (desktop keeps 0.55), and the canvas is capped at 60% of the viewport so the page can still be scrolled past it.
- The sidebar's visibility-filter popover opens below the search row when there is no room to its right, instead of off-screen.

## 6.8.0 — 2026-09-30

Changes since 6.7.0. This release adds password protection for the DevTools HTTP surface (required in production), optional persistence of live telemetry across restarts, and host system information in the Live panel.

### Security (breaking in production)

- **Production requires an HTTP password.** With a resolved Runner mode of `prod` (including `run(app, { mode: "prod" })`) or `NODE_ENV=production`, startup fails when `RUNNER_DEV_HTTP_PASSWORD` is missing, before Apollo starts or an HTTP port is bound. Set the variable, or stop registering `dev` in production. An empty or whitespace-only value fails in every mode; outside production, an unset variable leaves authentication disabled as before.
- **`RUNNER_DEV_HTTP_PASSWORD` protects every route with HTTP Basic authentication:** docs and assets, GraphQL, Voyager, the live stream and HTTP-tagged tasks. The username is `runner`. The password is read once at startup, kept outside resource configuration and never injected into the UI or the exported catalog; restart the server to rotate it. Basic authentication does not encrypt credentials, so use HTTPS through a reverse proxy or a secure tunnel for remote access.
- Password-protected browser requests must come from the same origin (including the port); cross-site requests are rejected before any task runs. Twenty failed credential attempts block the connecting IP for up to one minute with `429` and `Retry-After` (clients behind one proxy share that limit).
- The password grants the full DevTools surface allowed by the code-execution gate; it does not make production read-only.

### Added

- **Telemetry persistence.** `dev.with({ persistence })` and `resources.live.with({ persistence })` keep logs, emissions, errors and runs across restarts. `persistence` takes a resource definition or its `.with(...)` entry, which runner-dev registers and injects like Runner's cache providers. History is restored before queries or live streams are served, each category keeps at most `maxEntries` rows, and sequences resume above the highest committed one. Without `persistence`, telemetry stays in memory as before.
- **Built-in SQLite provider:** `resources.sqlitePersistence.with({ file })` (also exported as `sqlitePersistenceResource`), and `sqlitePersistence({ file })` for custom wiring. It uses Node's built-in `node:sqlite`, loaded only when enabled, so there is no new npm dependency; it needs Node.js 22.13+ or 24+ (22.5–22.12 with `--experimental-sqlite`). Writes are synchronous and transactional, and open or write failures throw instead of falling back to memory.
- **Custom persistence adapters:** a resource that returns a `LivePersistence` store with synchronous `load({ maxEntries })` and `append(record, { maxEntries })`. Invalid provider values and invalid restored data fail startup.
- Type exports from the package entry: `LivePersistence`, `LivePersistenceOptions`, `LivePersistenceSnapshot`, `LivePersistedEntry`, `LivePersistenceSource`, `LivePersistenceResource`, `LivePersistenceResourceDefinition`, `SQLitePersistence`, `SQLitePersistenceOptions`, `LiveConfig` and `DevConfig`.
- `live { systemInfo { cpuModel logicalCores totalMemory platform architecture nodeVersion } }`: the server host's CPU, core count, RAM, platform and Node.js version. The docs UI Live panel shows it above the process-health metrics. It describes the host, so container limits may be lower than the totals shown.
- CLI and MCP clients reach a password-protected server with `HEADERS='{"Authorization":"Basic <base64 of runner:password>"}'`; missing or wrong credentials return `401`.

### Changed

- Projects generated by `runner-dev new` depend on `@bluelibs/runner-dev` `^6.8.0`.

## 6.7.0 — 2026-09-28

Changes since 6.6.0. This release makes the dev server safe by default: code execution is opt-in, the server listens on loopback and checks the Host header against DNS rebinding on every bind, and every code run is time-bounded. It also stops live telemetry from skipping retained entries at page cuts and fixes a set of introspection and docs UI issues.

Already merged to `main` since 6.6.0 and included here:

- **Introspection correctness sweep (#13):** crash fixes for cyclic resource exports and id-less register/overrides entries, correct GraphQL type resolution for tags, tasks, hooks and middleware, `Float` run timestamps, and oldest-first paging under a live cursor.
- **Runtime shell (#14):** a REPL in the docs UI and a `shell` mutation, with per-resource shells (`r` is the live resource value), a global shell with full `runtime` access, captured `console` output, and side-effect-free completion through `shellComplete`.
- **Docs UI polish:** `⌘K` command palette, `?` shortcut overlay, `g` section jumps, list-level Run/Emit/Shell actions, a detail pager, private-element tags under table titles, and topology light/dark fixes.
- **Search-first tables:** the ID search is focused on arrival, the column searches sit back to back in Tab order, and ID/Title filters are fuzzy.
- **Blast-radius lens:** the topology blast view follows dependents only, lists affected nodes by depth, and shows contract partners (emitters, throwers, providers) without expanding them.

### Security (breaking)

- **Code execution fails closed.** In 6.6.0, `eval` ran whenever `NODE_ENV` was not `production`, and `swapTask`, `evalInput` and `editFile` were not gated at all. Now a single gate covers `eval`, `shell`, `shellComplete`, `swapTask`, `editFile`, and `invokeTask`/`invokeEvent` with `evalInput: true`. It is open only when the server starts with `RUNNER_DEV_EVAL=1`, or with `NODE_ENV` exactly `development` or `test`. When it is closed, these calls return `success: false` with `<Feature> is disabled in this environment. Set RUNNER_DEV_EVAL=1 or NODE_ENV=development on the server to enable it.` (`shellComplete` returns no options). `editFile` is gated because a written source file runs as soon as a watcher reloads it.
- **Loopback by default.** Without a `host`, the server now listens on `127.0.0.1`; 6.6.0 listened on every interface.
- **Host header check on every bind.** Requests whose `Host` header is a DNS name other than `localhost`, the configured `host` or an `allowedHosts` entry (or that have no Host header) get `403` with a GraphQL-shaped error. IP addresses always pass. This blocks DNS-rebinding attacks from web pages on every route, including `http`-tagged task routes, and also when the server listens on `0.0.0.0`: a published Docker port is reachable on the developer's own `127.0.0.1`, where a rebinding page strikes.
- **Deliberate exposure is explicit and logged.** A non-loopback `host` (for example `"0.0.0.0"`) exposes the server on the network. If the address it actually binds is not loopback and the code-execution gate is also open, the server logs a warning at startup (a loopback spelling such as `127.1` does not warn).
- **Path traversal in the docs UI asset route (also present in 6.6.0).** The `.js` route joined the raw request path onto the UI directory, and Express does not normalize `..` segments, so a raw request such as `GET /../secret.js` could return any `.js` file on disk. Requests outside the UI directory are now rejected. Combined with 6.6.0's all-interfaces bind, this was reachable from the network; upgrading is recommended.
- **Bounded code runs.** `shell` and `eval` time out after `RUNNER_DEV_SHELL_TIMEOUT_MS` (default 30000 ms; a whole number from 1 to 2147483647, and an invalid value fails the run before any code executes). Results are capped at 256 KB (262144 characters) with a `… [truncated N chars]` marker. For `shell`, the budget also covers initializing a lazy `resourceId` (under `run(app, { lazy: true })`), so a resource whose init never settles cannot hold the request open. A timed-out run returns an error, but the code keeps running because JavaScript cannot cancel it, and a synchronous infinite loop still blocks the server.

### Breaking changes and migration notes

- **An unset `NODE_ENV` now disables code execution.** This covers plain `node dist/main.js`, `tsx watch` (including a generated project's `npm run dev`) and this repository's `npm run play`. Start the server with `RUNNER_DEV_EVAL=1` or `NODE_ENV=development` to use the shell, file editing, `swapTask`, `eval` or `evalInput`. Check with `query { codeExecutionEnabled }`.
- **The server binds to `127.0.0.1` by default.** For Docker port mapping, a remote dev box or a LAN, set the host explicitly: `dev.with({ host: "0.0.0.0" })`, or `resources.server.with({ host: "0.0.0.0" })` if you register the resources yourself. There is no authentication, so only do this on a trusted network.
- **DNS names in the `Host` header get `403` unless allowed.** Hosts-file aliases, LAN names, Docker Compose service names, `*.localhost` names and services such as `127.0.0.1.nip.io` are refused. Use `localhost` or an IP address, or list the name: `dev.with({ allowedHosts: ["devbox.lan"] })` (exact hostnames only: a scheme, port, wildcard such as `*.lan`, leading dot or userinfo fails at `.with()`, on `dev` and on `resources.server` alike, so list each subdomain on its own). A Unicode name such as `bücher.lan` matches the punycode form browsers send.
- **`last` combined with a cursor returns the oldest entries after the cursor.** In 6.6.0, `last: N` always returned the most recent N, even with `afterTimestamp`. Now, with `afterTimestamp` or `afterSequence`, it returns the oldest N after the cursor so paging never skips a retained entry; without a cursor it still returns the most recent N. A query such as `runs(afterTimestamp: 0, last: 5)` now returns the 5 oldest runs. Drop the cursor to get the latest ones.
- **`Task.runs` and `Hook.runs` take `afterTimestamp: Float`** (it was `Int`, which overflows for millisecond timestamps). Operations that declare the variable as `Int` now fail validation; declare it as `Float`.
- **Exported TypeScript types:** `LogEntry`, `EmissionEntry`, `ErrorEntry` and `RunRecord` now require `sequence: number`, so code that builds these objects itself (custom `Live` stubs or fakes) must supply it. `LogLevel` gains `"critical"`, so exhaustive `switch` statements over it need a new case. `ISwapManager` (the type of `CustomGraphQLContext.swapManager` and of `resources.swapManager`'s value) now requires `shell(code, resourceId?)` and `completeShell(code, position, resourceId?)`, so hand-written swap-manager stubs or overrides must implement them. `ElementKind` gains `"TAG"` (#13), so exhaustive `switch` statements or `Record<ElementKind, …>` maps over it need a new entry.
- **Node.js 22+.** `package.json` now declares `engines.node: ">=22"`, matching `@bluelibs/runner` 6.6 and `npm-skills`. Projects generated by `runner-dev new` declare `"^22.12.0 || >=24.0.0"` (it was `^20.19.0 || ^22.12.0 || >=24.0.0`), because the generated Vitest/Vite toolchain needs 22.12+.
- **`typescript` is an optional peer dependency (`*`).** In 6.6.0 the package entry imported it eagerly although it was only a devDependency, so loading runner-dev without TypeScript installed failed. It now loads lazily, and only `swapTask`, `eval` and `shell` need it. Without it they return `Install typescript 5 or 6 to use swapTask, eval and shell: ... Run: npm install --save-dev typescript@6`. This message (and the TypeScript 7 incompatibility one) is returned as is, not behind the `Compilation failed:` prefix used for errors in the submitted code. TypeScript 7's package entry has no `transpileModule`, so with TypeScript 7 installed those features report it as incompatible and suggest `typescript@6`. The peer range is `*` on purpose: npm checks optional peers against the installed version, and any other range also excludes prereleases, so a bounded range would make npm refuse (ERESOLVE) to install runner-dev next to TypeScript 7, TypeScript 4.x, `typescript@next` or a pinned beta or RC, even in projects that never use these features. Compatibility is checked when a compile feature runs instead, so npm installs runner-dev next to any TypeScript, as it did with 6.6.0 (which declared no `typescript` peer).
- **`maxEntries` must be an integer.** `dev.with({ maxEntries })` must be a positive integer and fails at `.with()` with a message naming the setting. `live.with({ maxEntries })` must be a non-negative integer, otherwise initialization throws a `RangeError`. The default is 10000 entries per live category (earlier README text said 1000).
- **Dependencies trimmed.** `lru-cache`, `busboy` and `@types/graphql` were removed. `react`, `react-dom`, `prismjs`, `@bluelibs/smart` and `@types/prismjs` moved to devDependencies, since they are only bundled into the prebuilt UI. Projects that relied on runner-dev to install them must depend on them directly. The unused `dist/utils/react-ssr` module is gone.
- **Hand-built definitions:** `register`/`overrides` entries without a string `id` are now skipped, in static lists as well as in function results (a static list with `null` or an id-less entry used to throw; `{ id: 7 }` used to be stringified). Runner itself rejects these shapes at `run()`, so only hand-built definitions are affected.

### Added

- `sequence: Float!` on `LogEntry`, `EmissionEntry`, `ErrorEntry` and `RunRecord`: strictly increasing across all four categories, never reused, and seeded from the wall clock so it keeps increasing across restarts. `afterSequence: Float` (exclusive) on `live { logs, emissions, errors, runs }` and on `Task.runs` / `Hook.runs`, and `Live.get*({ afterSequence })` in TypeScript. Paging with `afterSequence` never skips a retained entry, even when several share one millisecond. Retention still applies: each category keeps its latest `maxEntries` entries, and an entry evicted before it is read is skipped without a signal.
- `allowedHosts` on `dev.with(...)` and `resources.server.with(...)`: DNS names the Host header check accepts besides `localhost`, IP addresses and the configured `host`. Both validate the entries at `.with()` (see Breaking changes).
- `query { codeExecutionEnabled }` reports the code-execution gate (`shellEnabled` reports the same value).
- `origin` (`"local"` or `"subtree"`) and `subtreeOwnerId` on `ResourceMiddlewareUsage` and `MiddlewareResourceUsage`, matching the task-middleware usage types. An owner's own subtree resource middleware is reported on the owner with `origin: "subtree"`.
- `critical` in `LogLevelEnum` and the `LogLevel` type. Runner's logger emits it, and before this change a `critical` log made `live { logs { level } }` fail with an enum serialization error.
- `RUNNER_DEV_SHELL_TIMEOUT_MS` environment variable for `shell` and `eval` run limits.
- Type exports from the package entry: `ShellResult`, `ShellCompletion`, `ShellCompletionOption`, `LiveCursorOptions`, `LiveEntryStamp`, `LogQueryOptions`, `EmissionQueryOptions`, `ErrorQueryOptions`, `RunQueryOptions`, `ErrorSourceKind`, `RunNodeKind`, `LiveRecordKind`, `ResolvedMiddlewareUsage` and `LiveStreamRegistry` (the server resource's context type). The exported `Middleware` model type declares `emits?: string[] | null` (the middleware's own event dependencies; the value was always present at runtime).
- Docs UI: resource cards show middleware provenance like task cards do, with a `Subtree Policy` badge (tooltip `Applied by subtree policy from <owner>`) and a `Source:` link to the owning resource.
- Docs UI: with the gate closed, the source viewer opens read-only and says how to enable editing, and the shell shows the same hint (`RUNNER_DEV_EVAL=1` or `NODE_ENV=development`).
- Docs UI blast lens: a `Hidden by filters` stat, a `Contract partners` count shown apart from `Affected`, true group counts with `N hidden by filters` notes, and a fullscreen subtitle such as `Blast radius · 4 affected (2 hidden by filters) within 3 hops · 2 contract partners`.
- Docs UI tables: sort buttons are reachable from the keyboard (one Tab stop on the ID column; ArrowLeft/ArrowRight, Home and End move between columns; Enter/Space sorts).
- `npm run check:runtime-deps`, run in CI and in `prepack`: it fails when `dist` requires a package that is not a dependency or peer, or when loading the package entry pulls in an optional peer such as `typescript`.
- From #14 (runtime shell): the `shell(code, resourceId)` mutation, the `shellComplete(code, position, resourceId)` and `shellEnabled` queries, and the shell modal (completion as you type, history, `Enter` to run, `Shift+Enter` for a new line, `` Ctrl+`  `` for the global shell).
- From the docs UI polish: the `⌘K` command palette, the `?` shortcut overlay, `g` section jumps, `/` to focus the sidebar filter, `Esc` back navigation, and the detail pager.

### Fixed

- Live telemetry lost entries: SSE bursts larger than a page, and `afterTimestamp` paging, skipped entries that shared a millisecond at a page cut. The stream now keeps one sequence cursor per category and delivers bursts in full and in order, as long as they are still retained when the push runs (a burst larger than `maxEntries` within one push window is cut to the newest `maxEntries`).
- Shutting down the server (`runtime.dispose()`, Ctrl+C) hung for as long as any `/live/stream` client stayed connected, such as a docs tab showing the Live panel, and the stream's timers kept firing meanwhile (also present in 6.6.0). Shutdown now ends open streams and stops their timers first. A stream requested while the server is already closing gets an empty response with `Connection: close`, so neither its connection nor an `EventSource` reconnecting on it keeps shutdown waiting. Any other connection still open 3 seconds after the server stopped listening (a request that never finishes arriving, or keeps being reused) is cut, so no client can hold up shutdown longer than that.
- The SSE stream ignored socket backpressure. It now pauses telemetry, health and heartbeat frames while the socket buffer is full and resumes on `drain`.
- The docs UI Live panel's polling fallback shared one timestamp cursor across categories. It now keeps a sequence cursor per category, shared with SSE, so polling continues where the stream stopped, and SSE reconnect replays no longer duplicate rows.
- Resource middleware `emits` was always empty in 6.6.0. It now lists the events emitted by the resources the middleware wraps, and not those of tasks or hooks that merely depend on a wrapped resource.
- Task middleware provenance (also in 6.6.0): the `identityChecker` gates a subtree `tasks.identity` requirement adds were reported as local middleware with no owner, and could be credited to another owner listing `identityChecker` in its `tasks.middleware`; each gate is now attributed to the owner that required it. When Runner rejects a subtree/local middleware conflict, the fallback list of the task's own middleware was labelled as subtree-applied; it is now all `local`, for resources too.
- Resource middleware lacked subtree provenance. Conditional subtree entries (`{ use, when }`) are now reported by their middleware id instead of `[object Object]`.
- Boundary surfaces re-walked cyclic export graphs exponentially; each strongly connected component is now resolved once. Cyclic resource exports no longer throw (#13).
- #13: tags resolve as `Tag` (not `Hook`) in live and snapshot GraphQL; tasks and hooks are told apart consistently; `Event.listenedToBy` follows the specific-only hooks contract; middleware `isTypeOf` checks use the type discriminator; `register`/`overrides` functions receive the real store mode.
- Shell: a trailing `// comment` broke expression auto-return; captured console lines longer than the budget disappeared instead of being cut; `console.dir`, `table`, `trace`, `assert` and `count` bypassed capture; completion walked into Proxies (it now lists nothing for them and fires no traps).
- Docs UI middleware rows: a task whose stack holds `identityChecker` twice (one gate per owner requiring identity) rendered duplicate React keys, so moving to another element with the detail pager could leave a stale identity-gate row, with the previous owner as its source, on the new card.
- Docs UI tables: the autofocused search swallowed keyboard shortcuts after keyboard navigation (it now autofocuses only after pointer navigation or on a fresh load); the fuzzy ID/Title filter matched characters scattered across a whole id (short tokens now need a substring match, and 3+ character tokens a tight subsequence); the detail pager ignored the table's sort and filters and showed a "1 of 1" pager linking an element back to itself.
- Docs UI blast lens: `Affected` left out nodes hidden by filters and counted contract partners; a tag's blast radius omitted the elements carrying the tag; a node first reached as a contract partner was never expanded when a real downstream edge reached it later. A `#topology/<kind>/<id>` link naming the focus by a short id (resolved by suffix) never marked or centered the focus and, when a cycle led back to it, laid it out as a child of its own neighbor and selected that neighbor; the focus id is now resolved to the canonical id first.
- Generated projects (`runner-dev new`, including those from 6.6.0) stopped installing once Vitest 5 and Vite 8.3 were published: npm 10 and 11 crash with `Cannot read properties of null (reading 'edgesOut')` while resolving Vite's optional `@vitejs/devtools` peer chain, which reaches `vitest@*` and pulls in plugins for a different Vitest major. The scaffold now uses `vitest ^5.0.1` with a matching `overrides` entry that keeps every Vitest edge on the project's own range, and `@types/node ^22.12.0` (Vitest 5 requires 22+, and it matches the generated `engines`). Existing 6.6.0 projects can apply the same `overrides` entry.
- Packaging: the published skill told agents to read `./references/README.md`, which never shipped because npm drops symlinks (also in 6.6.0); `npm pack` now copies it in like `readmes/`. A pack that failed or was interrupted after copying left both copies in place of the tracked symlinks; every build now restores the links first, and refuses to delete a copy that was edited. The package also ships `CHANGELOG.md`, and the README links to the changelog and contributing guide by absolute URL, so they resolve from `node_modules` and from the skill copy.
- Docs: MCP tool names are underscore-style (`graphql_query`, not `graphql.query`) and `graphql_schema_sdl` is listed; the docs UI URL is `/docs` (the root redirects to Voyager); the hot-swapping setup example now registers the `graphql` resource the server depends on; the logger example uses `resources.logger` (Runner 6.6 no longer exports `globals`); the `eval` example no longer shows arguments the mutation never had.

### Changed

- The `last`, `afterTimestamp` and `afterSequence` argument descriptions state the window semantics (see Breaking changes).
- Shell and eval timeouts read `<Shell|Eval> execution timed out after N ms. The code may still be running on the server: JavaScript cannot cancel it. Set RUNNER_DEV_SHELL_TIMEOUT_MS to allow longer runs.` A shell whose lazy `resourceId` did not finish initializing in time gets the same text after `Resource '<id>' did not finish initializing.`
- Blast lens numbers: `Affected` is Direct + Transitive only, contract partners are counted separately, and hidden nodes are counted. Tag blast radii grow because tag carriers are included.
- Docs tables keep their sort and search when you open an element and go back, and reset when you switch sections.
- The live store uses a ring buffer with O(1) inserts and binary search to the sequence cursor, so queries no longer copy the whole store.
- The docs UI `.js` asset cache is keyed by the resolved file, so different spellings of one path share an entry.
- The served docs UI calls the API on the origin it was loaded from. The server used to bake `http://localhost:<port>` (or the configured host) into the UI scripts, which broke the UI for browsers on another machine and behind a remapped Docker port. The `API_URL` environment variable still overrides the API base, and the server no longer writes `process.env.API_URL`.

### Internal

- CI runs lint, typecheck, `npm run test:ci` (build, then Jest with `--coverage`) and `npm run check:runtime-deps` on Node 22 and 24. Audits run once, on Node 22. The TypeDoc Pages deploy is a separate job with the only write permissions, running on pushes to `main` after the tests pass. Actions are on `checkout@v4` / `setup-node@v4`.
- Coverage thresholds are enforced for the first time, as a ratchet toward 100%: statements 57, branches 44, functions 54, lines 58. Test files no longer count as uncovered source.
- The jsdom Jest project runs every `src/ui/**/*.test.tsx`; before, `TopologyCanvas.test.tsx` never ran. A guard test fails when a test file is matched by no Jest project or by two.
- `prepack` runs `npm run clean` before building, so stale `dist` files cannot be packed.
- Removed the empty `symbolMetadata` placeholders and the unused `src/utils/react-ssr.tsx`.

### Known issues

- Events emitted only by a middleware are missing from `Event.emittedBy` / `emittedByResolved` and may be reported as unemitted.
- Not gated, by design: queries (including `fileContents`, which returns the source files of registered elements) and `invokeTask`/`invokeEvent` with plain JSON input. With a non-loopback `host`, anyone who can reach the port can use them. `editFile` paths are not restricted beyond the gate.
- The docs UI Live panel's `evalInput` toggle does not check the gate first; with the gate closed, the server answers with the disabled error.

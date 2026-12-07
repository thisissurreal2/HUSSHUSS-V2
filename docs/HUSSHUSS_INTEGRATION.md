# HUSSHUSS integration on openGym

> **Superseded:** this is the historical Stage 2 integration audit. The current objective is a standalone openGym-based HUSSHUSS application; follow [STANDALONE_PERSONAL_USE.md](STANDALONE_PERSONAL_USE.md). The multi-application and shared-program roadmap below is retained only as history and is not current implementation scope or authorization to copy legacy code/data.

Status: local, unpublished fork baseline. This document records the earlier integration exploration; it does not authorize copying HUSSHUSS source or personal data into this repository.

## Fork baseline

- Upstream: [DuarteSantos8/openGym](https://github.com/DuarteSantos8/openGym), release tag `v1.4.6`, commit `97f0c91925106f505838e22e7cdc9ce49a323deb` (verified against the release).
- Local branch: `codex/husshuss-opengym`, based on that tag. The HUSSHUSS parent branch remains separate and unchanged.
- This fork changes only app identity text in the document title, PWA manifest, and wordmark. The original AGPL logo mark and attribution remain; exercise media and other upstream assets have not been modified or extracted. License and third-party attribution stay in the repository notices.
- HUSSHUSS records and the encrypted backup file in the parent workspace were not opened or used.

## Rights and source boundaries

openGym's application code is GNU AGPL v3.0. If this modified app is provided over a network, AGPL source-offer terms apply to users of that service. Keep the upstream `LICENSE`, `NOTICE.md`, and relevant dependency notices with every distribution. The upstream release also includes an app-store exception for certain platform terms; it is limited to the rights stated in the notice.

The HUSSHUSS repository has no root `LICENSE` or other grant permitting this fork to copy its existing code or assets. Its files are therefore not treated as AGPL-compatible contributions just because they will live in an AGPL repository. Before moving any HUSSHUSS implementation into this tree, obtain documented authority from the relevant rights holder to include and license those parts under AGPL (or another reviewed compatible arrangement). If that authority is not available, the safe route is a separately maintained adapter or a clean reimplementation from documented behavior, without copying protected expression or assets. No HUSSHUSS code or asset has been copied here.

Third-party terms requiring particular care:

- `NOTICE.md` says exercise stills and animations are Gym visual media, outside the AGPL. Only unmodified 180 px media may remain in a genuinely non-commercial openGym fork under the stated notice; commercial use or other reuse needs a direct Gym visual licence. Keep the notice and do not extract, hotlink, resize, or use these media for AI work.
- The notice identifies some legacy exercise text as ExerciseDB-derived MIT content, MuscleMap geometry as MIT, `lean-qr` as MIT, and `jsQR` and the barcode scanner as Apache-2.0. Preserve their license notices and provenance.
- A local inventory of 257 frontend lockfile package entries reports normalized license metadata for 132: MIT (89), Apache-2.0 (24), MPL-2.0 (12), BSD-3-Clause (3), BSD-2-Clause (2), ISC (2); 125 entries have an unspecified or non-normalized `license` field. This is not a legal clearance: review package-level license files and native/platform transitive dependencies before redistribution. The upstream notice separately calls out Garmin's proprietary SDK for certain platform builds.
- The openGym `CLA.md` grants the maintainer broad relicensing rights over submitted contributions. Only contribute work whose author has authority to grant those rights.

References: [openGym v1.4.6 release](https://github.com/DuarteSantos8/openGym/releases/tag/v1.4.6), [LICENSE](https://github.com/DuarteSantos8/openGym/blob/v1.4.6/LICENSE), [NOTICE.md](https://github.com/DuarteSantos8/openGym/blob/v1.4.6/NOTICE.md), [GNU AGPL v3](https://www.gnu.org/licenses/agpl-3.0.html), [GNU AGPL FAQ](https://www.gnu.org/licenses/gpl-faq.html).

## What exists in openGym

The checked-out v1.4.6 source provides a searchable catalogue of 5,600+ exercises; routines and weekly schedules; multi-week programmes; workout logging with last-session values, warm-up and work sets, drop sets, rest-pause, timed exercises and per-exercise rests; exercise substitutions; training history; volume and estimated 1RM views; body measurements; mobile and desktop web/PWA behavior; and optional self-hosted sync. It also has local-first mobile builds and offline support. The upstream README and source remain the definitive scope reference; this list is not a claim that every feature was individually exercised in this audit.

The current programme model is useful but not yet the requested multi-active-program model. A programme has weeks, workouts, schedules and progression settings; the UI's start operation says that its schedule takes over the plan, and the current programme status is singular. Preserve that behavior until a deliberate multi-program scheduling design and migration are implemented. Do not silently stack sessions or advance a user through a programme.

## HUSSHUSS feature and data map

| HUSSHUSS capability / data | openGym fit | Integration treatment |
|---|---|---|
| Strength routines, program → week → workout → exercise targets | Strong overlap with openGym routines and weekly programmes | Map stable source IDs and targets through an import adapter. Preserve week/workout identity, ordering, notes, rest, and unilateral flag. Do not overwrite the user's current plan. |
| Workout logs and active session | Strong overlap with openGym's session/history model | Preserve source record ID, timestamps, units, completed/partial state, exercise snapshots, per-set completion, left/right reps, and substitutions. Resolve duplicate IDs explicitly. |
| Exercise catalogue and custom exercises | Overlap, with different catalogue identifiers and content rights | Match only by explicit mapping or reviewable user selection. Keep unmatched legacy entries as preserved custom/archived records, not silently dropped. Do not copy catalogue prose, images, or videos without rights. |
| Warm-up/cooldown completion and recovery adjustment | Partial overlap with workout and readiness tools | Keep the user's opt-in adjustment context and safeguards. Never convert readiness into mandatory training or automatic progression. |
| IsoTeFle | Specialized module: scheduled isometric, mobility and flexibility work; sides/parts, holds, load/resistance, rounds, pauses and partial logs | Retain its dedicated workflow and records. Gradually expose it through Programs/Train and shared history/calendar, while keeping its existing runner until a feature-equivalent replacement is verified. |
| Calisthenics Journey | Specialized skill baselines and practices, observations, practice quality and self-reported path reviews | Preserve its journal semantics. Do not turn it into readiness scoring, achievement pressure or an automatic skill prescription. |
| Jin Gu sessions | Specialized sessions with duration/reps, sides, timed holds, partial completion, light practice and discomfort report | Keep its safety text, partial-session behavior, light-practice choice and discomfort record. Do not flatten into generic sets if that loses context. |
| Recovery, injury-related safeguards, discomfort and readiness history | Partial overlap; semantics differ | Keep every existing safeguard as explicit data and user-controlled UX. Validate wording and behavior before consolidating. |
| Encrypted HUSSHUSS backup | Different format and encryption envelope from openGym backup/server storage | Treat as a separate import/export format. Never rewrite the source backup. Add a user-triggered import with preview, validation, and rollback only after synthetic round-trip tests. |

The existing HUSSHUSS schema already has `programId`, `programWeekId`, and `programWorkoutId` on active and completed strength sessions, plus program definitions/enrollments stored with the app data. IsoTeFle, Calisthenics Journey, Jin Gu, readiness, recovery, and workout history have separate validated records. HUSSHUSS stores its primary snapshot through IndexedDB-backed helpers and exports versioned backups, including an AES-256-GCM encrypted envelope (PBKDF2-SHA-256, 600,000 iterations). These contracts must be treated as compatibility surfaces, not replaced during a visual or navigation pass.

## Storage and migration safeguards

1. **No automatic access:** migration begins only after the user explicitly selects a HUSSHUSS backup and enters its passphrase. This audit did not access any personal backup or IndexedDB data.
2. **Preflight:** validate format/version, size limits, decrypt locally, and show record/program counts and unsupported items before writing. Never transmit source records to a service.
3. **Mapping:** retain original IDs in a `legacySource` namespace and use a deterministic ID map. Preserve timestamps, units, numeric precision, completed/partial statuses, set sides, notes, safety flags and source snapshots. Make conflicts visible.
4. **Reversible import:** write new records through supported store/import APIs, not direct database edits. Create a restore point first; keep source records intact; offer cancel and an exportable rollback copy.
5. **Verification:** use generated synthetic backups for format, decryption, migration, duplicate, malformed-input, interrupted-import and rollback tests. Include representative IsoTeFle holds/sides, calisthenics units, Jin Gu partial sessions and recovery flags.
6. **Compatibility:** test old HUSSHUSS backup versions and existing openGym backups independently. Never change either backup envelope or delete a source field as a prerequisite to migration.

## Run and data modes

| Mode | Data and offline behavior | Trade-off |
|---|---|---|
| Browser guest | Stored on that browser/device; usable without an account and may work offline | No server sync; a browser guest must not be described as cross-device backup. Use the app's supported export/backup controls. |
| Self-hosted web/API | Docker Compose stores accounts and workout state in the configured data directory and syncs signed-in clients; web client keeps offline behavior | No paid hosting is required, but the user supplies and maintains an always-on host and backups. `http://localhost` works on the host; passkeys on a phone require HTTPS on a hostname. |
| Native mobile, local | Device-local storage with a durable app-private mirror and OS share-sheet backup | Offline and no server needed; records are not shared with desktop unless connected to a compatible server. |
| Native mobile, paired | Phone syncs with the user's self-hosted instance and queues offline changes | Requires self-hosted API reachability; pairing uses a short-lived code. |

Recommended evaluation path: start with local web/dev for interface work using synthetic data. For multi-device evaluation, use a user-managed self-hosted instance with a newly configured, empty data directory and verified backups. Do not point the API at the HUSSHUSS workspace or any existing data directory. Avoid paid cloud hosting and optional hosted services for this project. At audit time Docker was unavailable in the environment, so the Compose deployment was not launched.

## Product direction

Use one HUSSHUSS app shell with **Today**, **Programs**, **Train**, **History**, and **Progress** as primary destinations, plus settings. Show multiple active programs on a shared Today and calendar only after the underlying schedule supports multiple enrollments; the current openGym single-running-program behavior is not sufficient. Program-specific records remain owned by their program, while search, history and analytics can aggregate compatible exercise/session data with source labels.

- **Mobile:** compact bottom navigation, one prominent next action on Today, distinct program cards, thumb-friendly logging controls, clear rest timer state, previous-session values beside current inputs, and persistent save/finish actions. Keep program-specific runners discoverable from Train.
- **Desktop:** same information architecture with a wider calendar/history workspace and persistent contextual navigation; no separate app experience for IsoTeFle or Calisthenics Journey.
- **Scheduling:** users choose, pause, move and skip sessions. A shared calendar may show conflicts but does not add sessions or auto-progress programs.
- **Progression:** show recorded trends and proposed targets with explicit user control. No automatic load increases or pressure-based streak/reward mechanics.
- **Accessibility:** semantic controls and labels, keyboard access, visible focus, reduced-motion respect, adequate contrast, large touch targets and screen-reader announcements for timers/save states.

## Staged roadmap

Complexity is relative to this repository and assumes no rights dispute or data loss; size ranges are engineering estimates, not commitments.

| Batch | Scope and exit criteria | Complexity |
|---|---|---|
| 0. Rights and distribution decision | Confirm HUSSHUSS ownership/relicense authority for any code/assets; review Gym visual use if distribution scope can be commercial; set intended self-hosted/native distribution terms. No code movement until approved. | Small technically; external legal/ownership dependency |
| 1. Fork foundation (current) | Pin upstream tag, isolated branch, light HUSSHUSS identity, preserve AGPL/NOTICE and upstream feature engines; create this integration map. No HUSSHUSS data/code imports. | Small (completed baseline) |
| 2. Product shell and entry points | HUSSHUSS Today/Programs/Train navigation; keep existing strength, IsoTeFle, Calisthenics and Jin Gu runners reachable; responsive and accessibility pass. | Medium |
| 3. Synthetic migration adapter | Versioned parser/preview/mapping/rollback for synthetic HUSSHUSS exports; no live personal backup. Verify encrypted formats separately and keep source IDs. | Large |
| 4. Unified program catalog and schedule model | Multiple active enrollments with user-owned schedules and conflicts; preserve openGym existing records and old single-active behavior in a non-destructive upgrade. Custom program creation/editing only after model tests. | Large |
| 5. Shared library and session primitives | Add common exercise metadata, compatible set/rep/load/duration/side units and substitutions; retain specialized IsoTeFle, Calisthenics and Jin Gu semantics until parity is demonstrated. | Large |
| 6. Unified history, calendar and analytics | Cross-program session summaries and calendar with source context; calculate volume/PR/estimated 1RM only for supported comparable data. | Medium–large |
| 7. Import pilot and resilience | User-confirmed import behind a recoverable flow; offline, backup/restore and regression validation on copies; pilot only after rights and synthetic tests pass. | Large |

## Verification record and limits

At the time this foundation was prepared:

- Frontend production build: passed (707 modules); upstream warns about several large bundles and ineffective dynamic imports.
- Frontend typecheck: passed.
- Focused tests: 4 files, 274 tests passed (Programmes, Workout, and two routine-edit suites).
- Full frontend and API suites were attempted but manually interrupted after long runs and observed failures; they are not green and need a controlled follow-up. Do not infer that the branding changes caused those failures.
- Vite reported ready at `127.0.0.1:5175`, but the desktop browser could not load loopback (connection timeout), so rendered mobile/desktop visual verification remains outstanding.
- Docker was not installed, so no API/container self-host smoke test was possible.
- The upstream frontend build emits large-chunk and dynamic-import warnings; track bundle size separately from the fork branding work.

Before any release or integration batch, require: all existing applicable tests; schema/restore tests for legacy IndexedDB and encrypted backups; offline read/write and timer recovery checks; mobile and desktop viewport review; screen-reader/keyboard checks; explicit verification that no existing record is lost or rewritten; dependency and asset license review; and a clean fork branch diff. No production deployment or upstream push is authorized by this work.

## Stage 2 baseline stabilization

### Test and build results

- Frontend production build passed after the fork identity changes: 707 modules. Vite reports large chunks (largest about 2.09 MB) and ineffective dynamic imports; these are upstream performance work, not a new regression established by this audit.
- Frontend typecheck and `npm run check:native-localizations` passed.
- The four core program/workout/routine-edit suites passed again: 274/274 tests.
- A selected 10-file frontend failure cluster reported 157 passed and 36 failed. After removing the fork-only “About this fork” settings row, the settings suite reported 43 passed and 6 failed; the remaining failures are an upstream selector assertion and seasonal-theme search expectations. The added row had made five search tests fail, so it was removed to retain the native settings surface.
- Failure clusters in the unchanged v1.4.6 files include stale generated app icons; mobile bundle checks; Safari color-mix fallback; a system-emoji source scan; seasonal lazy-theme source scans; Android asset-pack checks; API-base/nginx configuration checks; native widget source-pattern checks; and the settings assertions above. These files and tests were compared with the pinned upstream revision and are unchanged there. The four mobile bundle fixture failures have a confirmed Windows path-separator cause: the test strips `dir + '/'`, but `path.join()` returns backslash paths on Windows. No assertions were weakened and no failing tests were disabled.
- The full frontend suite covers 962 test files. A correctly bounded Vitest run was still traversing files after more than 10 minutes and was stopped; it is incomplete, not a pass.
- The API suite exited 1. At least five cases failed; the original complete output was truncated. Three permission cases were rerun individually and their cause is confirmed as Windows permission semantics: the `db.json` backup mode was 0666 rather than the POSIX 0600 expectation; the health probe returned 200 because chmod-created read-only mode did not prevent writes; media directory mode was 0666 rather than POSIX 0700. These are platform assumptions in upstream tests, not API behavior regressions. Two other observed cases were `OIDC_ONLY: no passkey sign-ups, no passkey sign-in for members, admins keep theirs` and `logout: the provider logout address only with OIDC_LOGOUT, and admin status`; they still need isolated reruns with complete output. API implementation files are unchanged from v1.4.6.
- The repository has no frontend lint script. No test or assertion was removed to create a green result.

### Browser and personal-use operation

- Vite started successfully on `127.0.0.1:5183` with strict port binding. A fresh Chrome tab was created without touching the existing HUSSHUSS browser tab, but Chrome returned `ERR_CONNECTION_TIMED_OUT`. The isolated command shell also could not connect to that loopback listener. This environment therefore prevented rendered desktop/mobile inspection and synthetic UI flows; this is an execution-environment limit, not evidence that the app itself is broken. Manual browser verification is still required.
- In the standard non-demo web build, the guest path is allowed when no server explicitly disables it; the frontend persists application state in browser `localStorage` under `gym_state_v1`. This supports a personal one-browser/device mode without an account or API. It is not cross-device sync and browser storage can be cleared. Use the app's existing backup/export and restore controls.
- `VITE_DEMO=1` seeds example history and is a separate demo mode; it is not required for personal guest use. Do not use seeded examples as proof of persistence or backups.
- The web service worker is registered only on HTTPS and precaches the application shell. Source inspection supports an HTTPS static-host guest mode with no paid API or server, but offline reopen, offline writes, restore, and iPhone Add to Home Screen were not empirically verified here. Do not treat them as release-verified. A static HTTPS host can serve the guest app; accounts, cross-device sync, and server storage require the optional API/self-host mode. No deployment was performed.
- Docker and local TLS helper tools were unavailable, so no self-hosted API or installed-PWA offline smoke test was run.

Manual browser follow-up: from PowerShell, run `Set-Location C:\Users\daniel\Downloads\HUSSHUSSAPP\openGym\frontend` followed by `npm run dev -- --host 127.0.0.1 --port 5183 --strictPort`, then open `http://127.0.0.1:5183/` in a browser that shares the same host network namespace. Use a fresh profile and synthetic routine/workout only. Check desktop and a narrow mobile viewport; create and complete a sample session, reload and confirm it appears in History, and exercise the supported export/restore flow with a synthetic backup. For offline/PWA checks, serve a production build over HTTPS (not the HTTP dev server), install/open the PWA, visit the required screens once online, then use browser offline mode to verify shell reopening, a logged session, reconnection/sync behavior, and timer recovery. Do not use live records. The Vite command above must be run in the user's browser-accessible environment; this agent's browser could not reach its isolated process.

### Program model and integration boundary

- Multiple active programs were not implemented. The existing seam is `frontend/src/lib/programmes.js` and `frontend/src/views/Programmes.jsx`; current state has a singular `S.programme`, and starting one program applies its schedule to global `S.week`/`S.rotation`. Replacing this now would risk established plan semantics while the baseline suite is not green.
- Smallest compatible follow-up: add a versioned enrollment map keyed by existing programme IDs, each with its own status, week/cycle position and user-owned schedule; read legacy `S.programme` and global plan as a legacy enrollment without rewriting old history. Derive Today/calendar entries across active enrollments without mutating the global plan. Pass the selected enrollment context through `frontend/src/lib/session-start.js`; advance only that enrollment after the user completes/confirms the session. Show schedule conflicts for user choice, with no workload stacking or silent progression. Keep old backup fields round-trippable and add migration, mixed-version restore, pause/resume, history-link, sync-merge, and rollback tests before enabling writes.
- Native integration seams: program catalog/editor (`lib/programmes.js`, `views/Programmes.jsx`); schedule/Today (`views/Plan.jsx`); session launch (`lib/session-start.js`); state and backup (`store/useStore.js` plus existing backup modules); history (`lib/history.js`); and offline shell (`public/sw.js`, `main.jsx`). These are investigation points, not changes to session engines.
- IsoTeFle, Calisthenics Journey, Jin Gu, readiness/safety and encrypted backup remain separate HUSSHUSS contracts. Keep their existing runners/records and safeguards; later integrate through documented adapters and shared navigation/history only after the relevant rights holder confirms permission to contribute or license HUSSHUSS implementation/assets. No HUSSHUSS code, media or personal records were copied or opened.

### Repository organization and next steps

The openGym checkout remains a nested, untracked repository in the HUSSHUSS parent workspace. Do not stage it from the parent. Long term, keep `HUSSHUSSAPP` and a separately cloned openGym fork as sibling repositories, with independent remotes and branches; moving it should be a deliberate operation that preserves the `.git` directory and both histories. No relocation was made.

Next sequence: (1) reproduce each API failure individually and capture full output on a supported environment; (2) run the browser/PWA checks in a browser that can reach the local server, using synthetic data; (3) get documented HUSSHUSS contribution/relicensing authority before code reuse; (4) implement and test the non-destructive enrollment model; then (5) add adapters for specialized training and backup import. Stage 2 stops before program-schema writes, data migration, deployment or any real-data operation.

# Human performance · Phase 1

Open **Stats → More → Tools → Reaction**. The visual choice prototype is optional. It gives no workout, programme, progression or streak credit. A running workout, circuit or active timer takes priority. Leaving a block discards the unfinished result.

## Protocol

Choose Practice or Assessment and match one unscored left arrow to establish the input. Use the same input throughout. The fixed visual choice protocol v1 shuffles six left and six right cues. Each follows a random 800–1,999 ms wait. Choose the matching physical button or arrow key within 2 seconds. Feedback lasts about 550 ms.

The monotonic clock starts just after the cue DOM update in an animation frame. First responses before the cue, incorrect choices and timeouts reduce accuracy. Focus loss, hiding, changing input or pausing interrupts timing. A frame gap over 100 ms while drawing or responding to a cue invalidates it. Resume repeats that trial. Only correct responses contribute to the median. The interquartile range needs at least four. App timings include display and input latency and have no external calibration.

The gap check used to force pauses during feedback after the response. Local automated WebKit testing reproduced 103–133 ms gaps during that interval. A delayed feedback frame now leaves the completed score unchanged. Before cue onset, a stalled wait is discarded, counted as interrupted and randomized again, up to twice before pausing. Tests cover the 100 ms cutoff, the full new wait, feedback stalls and correct-response scoring. Desktop WebKit emulation does not establish frequency on iPhone hardware.

## Profile and recovery

- Practice and raw trials stay in memory. Only completed assessments save, in a genuine guest profile. No account sync, new storage key, startup migration, sensor permission or external dependency.
- The optional `assessments` field in the existing profile contains a version and up to 100 summaries. The latest five appear in Tools. A full collection stops new saves until the user backs up and clears history. Clearing requires confirmation. Existing backup files keep their copies.
- Comparisons use protocol, version, input and screen class (short side below 600 CSS pixels or larger). This is a coarse grouping. After a restore from a different device, numbers may not be comparable.
- JSON and ZIP use the existing backup paths. Replace restores the profile as exported, including the absence of assessments in older backups. Export before replacing. A device merge combines summaries by ID and refuses incompatible or oversized combinations. An unreadable field stays recoverable in a full export and is read-only. Older clients have no assessment editor. Keep an up-to-date backup before rolling back.
- The profile edit stamp carries an explicit clear through ordinary tab merges. An assessment write refuses stale tab state. A storage refusal leaves the previous profile intact and the result available for retry on the review screen.

## Local checks

The integrated web 1.4.7 build passed 1,438 selected tests in 71 files. Isolated WebKit and Edge touch sessions each finished 12 correct responses with zero pauses and restored history after reload. The controlled 300 ms delay tests event handling only. The last tap can also generate a click over the newly mounted retry button, so the view consumes that click while preserving fresh taps and keyboard activation.

On 17 December 2026, 808 tests passed in 33 selected files on Node 26.13.1. Typecheck, native localization and the guest production build passed. The generated service worker includes the Reaction JS and CSS. Existing React test scheduling, Node storage and Vite bundle warnings remain. This run did not cover the full suite or the Pages Node 22.23.2 runtime.

Run the [baseline checks](HUMAN_PERFORMANCE_PHASE_0.md#verified-baseline) and these additional tests from `frontend`.

```powershell
node node_modules/vitest/vitest.mjs run --maxWorkers=4 src/lib/visual-choice.test.js src/store/assessment-history.test.jsx src/views/Reaction.test.jsx src/lib/backup-media.test.js src/lib/backup-sane.test.js src/store/useStore.sync.test.jsx src/store/useStore.stale-sync.test.jsx
```

Before release, test standalone iPhone touch input, focus interruptions, cold offline launch, updates and backup recovery on an isolated synthetic profile. Validate timings against an independent reference before drawing performance conclusions. Audio, cameras, no-go trials, adaptive difficulty and ML are outside this prototype.

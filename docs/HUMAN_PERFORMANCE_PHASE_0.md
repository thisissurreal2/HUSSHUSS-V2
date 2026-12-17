# HUSSHUSS V2 | Human performance feasibility and roadmap

Phase 0 • 17 December 2026 • Decision draft against `d568d9978`

The test correction, Phase 1 and the initial visual choice prototype were approved. See [Phase 1](HUMAN_PERFORMANCE_PHASE_1.md) for the implementation and verification boundary. The baseline below describes the earlier build.

## Recommendation

Keep the openGym web app. Start with one optional **Reaction** entry in **Stats → More → Tools**. The first release should answer one question well — on the same setup, are correct responses getting faster without more mistakes? Make fixed assessments repeatable before adding adaptive practice. Then introduce a laptop camera for a single lateral movement task. Require evidence of timing quality before starting boxing recognition.

Keep training and inference separate. Train experimental models locally in Python, deploy a small validated model to the browser only if it improves on simple rules. No new server, mandatory login, navigation tab, generated video or personal recording is needed for the first release. This document proposes future work. No product changes, migrations or deployment were made.

## Verified baseline

| Area | Evidence and limits |
|---|---|
| Repository | Clean nested checkout. Read-only GitHub query confirmed `thisissurreal2/HUSSHUSS-V2` default HEAD and `codex/husshuss-opengym` both equal local `d568d9978bee6ecfd2c6b34d60d2a68a0489ad07`. Remote `husshuss-v2` points to the fork. `origin` points to upstream openGym. |
| Fork | 10 commits and 40 changed files since openGym 1.4.6 (`97f0c9192`). Branding, guest entry, source link configuration, documentation, ignore rules, Node pin and removal of upstream demo publishing. The legacy importer was reverted. Core workout, programme, store and API code match the base. |
| Live deployment | Public [Pages site](https://husshuss-v2.pages.dev/) returned HTTP 200, HUSSHUSS title and a standalone manifest with relative start and scope. Entry filename `index-CPlZcU7X.js` matches the local production build. Worker stamp `cb4ce03e78` differs from local `74ea290216`. The stamp hashes built HTML, not Git history. The exact deployed commit, byte parity and dashboard variables remain unconfirmed. The old personal-use runbook's “not yet deployed” and migration notes are stale. |
| Stack | React 19, React Router 7 HashRouter, Zustand 5, Vite 8, optional Capacitor and self-hosted API. Guest data is origin-local under `gym_state_v1`. Demo is selected only by `VITE_DEMO=1`. No browser pose runtime found. |
| Laptop | Windows host reports Ryzen 9 7940HS, Radeon 780M and RTX 4050 Laptop GPU. NVIDIA reports 6,141 MiB total VRAM, driver 621.01. Budget around 4 GiB for experiments to leave headroom. Browser GPU selection, available RAM, camera modes, thermal limits and local inference speed remain unmeasured. |
| Audit scope | Public static resources, repository, installed dependencies, local build and synthetic tests. No camera activation, personal data access, generated content or live changes. A follow-up approval service credit failure prevented the live byte comparison and RAM/camera inventory. |

### Regression report

| Check | Result |
|---|---|
| Frontend | **738 passed, 1 failed in 26 files** in 30.89 s. Vitest 4.1.12, four workers. 958 test files found under `frontend/src`. This is a targeted baseline. |
| Camera failure | [PhotoCamera.test.jsx line 47](../frontend/src/components/PhotoCamera.test.jsx#L47) expects the old openGym permission message. The component renders HUSSHUSS. The failing assertion prevents the rest of that file-picker case from running. Correct the expected product name in a separate test-only patch, retain the fallback and cleanup assertions, then repeat the baseline. |
| Type and localization | TypeScript and native localization checks passed. Some tests emitted Node localStorage and React act warnings. |
| Production | Local Node 26.13.1, npm 11.20.0, Vite 8.3.5. Build passed with chunk size and dynamic import warnings. Staged 6,554 stills and 6,554 clips. 13,356 files, 244,165,399 bytes total, largest 2,091,233 bytes. [Pages Free limits](https://developers.cloudflare.com/pages/platform/limits/) allow 20,000 files and 25 MiB each. 6,644 files remain before the count limit. |
| Coverage boundaries | Exercise search, programmes, routine editing, workout UI and completion, history, Stats, Tools, guest entry, legacy state, backup round trips and service-worker logic have selected passing tests. These do not establish real iPhone offline behavior, live user flows or camera accuracy. Historical Settings, platform, packaging and API issues in [the prior audit](HUSSHUSS_INTEGRATION.md) remain unverified. No full-suite pass claimed. |

Reproduce from `frontend` with installed lockfile dependencies. The configured Pages target is Node 22.23.2 per `.nvmrc`. Repeat on that version before release. These commands build locally. They do not publish.

```powershell
$env:VITE_DEMO = '0'
$env:VITE_UPDATE_REPO = 'thisissurreal2/HUSSHUSS-V2'
npm.cmd run typecheck
npm.cmd run check:native-localizations
node node_modules/vitest/vitest.mjs run --maxWorkers=4 --reporter=default src/lib/guest.test.js src/views/Login.password.test.jsx src/views/Library.test.jsx src/lib/exercises.test.js src/views/Programmes.test.jsx src/lib/programmes.test.js src/views/RoutineEdit.replace.test.jsx src/views/RoutineEdit.progression.test.jsx src/views/Workout.test.jsx src/lib/finish-workout.test.js src/lib/history.test.js src/sheets.history.test.jsx src/views/Stats.redesign.test.jsx src/views/Stats.test.js src/views/Tools.test.jsx src/components/PhotoCamera.test.jsx src/lib/camera-capture.test.js src/store/backup-roundtrip.property.test.jsx src/sheets.backups.test.jsx src/legacy-state.test.jsx src/lib/sw.test.js src/lib/sw-offline-launch.test.js src/lib/sw-lazy.test.js src/lib/sw-media.test.js src/lib/sw-subpath.test.js src/lib/brand-copy.test.js
npm.cmd run build
if ($LASTEXITCODE -eq 0) { node ../scripts/catalogue/stage-media.mjs dist }
```

## Product integration

- **Start.** Reuse [Stats](../frontend/src/views/Stats.jsx), [Tools](../frontend/src/views/Tools.jsx) and the existing card, row, button and sheet components. Add one lazy route under `/tools/reaction` so Tools remains under Stats. Keep ordinary workout start and the main tabs unchanged. No prompts on Home. Reuse translation, text size, reduced motion, contrast and RTL conventions.
- **Run.** Choose Assessment or Practice, check the input, try an unscored cue, then start. Show a single cue, progress, pause and exit. Use shapes and text alongside color, large touch areas and keyboard controls. Offer a visual alternative to audio and camera-free practice. Separate each modality's results. Block simultaneous timing with active workouts or rest alerts without altering the workout.
- **Review.** Show correct response median, accuracy with counts, variability and invalid trials. Compare against the last matching assessment with a date and sample size. Explain absent baselines and poor tracking. Offer retry or done. Enable a compact personal history only once recovery and deletion work. No extra daily obligations.
- **Calendar.** [Activities](../frontend/src/lib/activities.js) already supports running, swimming, football and fight sports. Reuse it for actual sessions. Link an assessment by ID only if the user chooses. Never duplicate activity duration, streaks or programme credit. [Programmes](../frontend/src/lib/programmes.js) has a single running schedule. Keep performance practice independent of its queue, week and progression.
- **Optionality.** [Modules](../frontend/src/lib/modules.js) defaults most missing keys to on. Use a deliberate opt-in for camera and personalized suggestions. A hidden component is insufficient to prevent loading or data sharing.

### Data boundary

Keep an assessment distinct from a workout. First prototype in memory. For persistence, propose a bounded, optional, versioned collection of summaries in the existing profile, subject to the checks below. A missing collection means no assessments. Zero writes at upgrade. Each completed assessment has an immutable ID, UTC time and local day, protocol/version, mode, input and device class, difficulty, trial counts by outcome, correct-time median and IQR, timing quality, optional model/calibration version and optional activity ID. Keep practice and assessment labels explicit. Retain raw trials in memory only by default.

[useStore](../frontend/src/store/useStore.js) persists a shared profile. Large samples would compete with workout storage. [Sync merging](../frontend/src/lib/sync-merge.js) has field-specific conflict rules. A new field needs an explicit merge and deletion policy. [Backup validation](../frontend/src/lib/backup-sane.js) and [media export](../frontend/src/lib/backup-media.js) need coverage for old JSON, ZIP, malformed rows, newer versions, restored timestamps, duplicate imports and quota failure. Before persistence, round-trip synthetic old/new profiles through export, fresh import and restart. Preserve all legacy fields. If older clients lose new results, disclose that and block incompatible writes. Keep server-backed saving disabled until sync, account isolation and consent are tested.

Do not pass camera frames or research samples to [workout media sync](../frontend/src/lib/media-sync.js), analytics, the Coach, backups or Higgsfield. A future research dataset needs separate explicit consent, a local folder outside Git, pseudonymous IDs, documented retention and deletion. Landmarks can still be sensitive. Laptop and iPhone guest stores are independent. A full backup restore can replace other records. Cross-device summaries need a previewed, deduplicated transfer or approved sync before claiming a shared history.

## Measurement before scoring

**Immediate.** Use a deterministic trial controller with randomized, recorded foreperiods, balanced left/right choices and occasional no-go cues. Keep an unchanging benchmark distinct from practice. Compare fixed-length blocks only under the same protocol, input, display/audio route and device. Study [jsPsych](https://github.com/jspsych/jsPsych) for trial design and response handling. Its MIT-licensed code is an optional reference. Avoid a second UI framework for the first few trials.

| Signal | How to estimate it | What can invalidate it |
|---|---|---|
| Visual | Use the render-frame timestamp near cue draw, then the first qualifying keydown or pointerdown on a common monotonic clock. Record frame intervals. | Display scan-out and input delay remain. A 60 Hz display has a 16.7 ms frame interval. A timer callback alone cannot establish visible onset. |
| Audio | Preload and unlock Web Audio through a user gesture. Schedule the cue and map audio time to the performance clock with [getOutputTimestamp](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp) where available. | Bluetooth, audio route changes, suspension and unavailable output timestamps. Label poor timing as practice only. |
| Physical | Separate cue-to-first-sustained-motion from cue-to-target arrival. Estimate onset between the final stationary and first moving frames. Use frame timestamps, visibility and measured frame gaps. | At 30 fps the nominal interval is 33.3 ms, at 60 fps 16.7 ms. These are sampling intervals, not total error bounds. Exposure, buffering and dropped frames add uncertainty. Inference completion time is a separate diagnostic. |

Count early, wrong, missed, correct-go, false-alarm and correct-withhold outcomes separately. Exclude technical interruptions from scored denominators and show their count. Never assign a speed to a correct no-go. Report accuracy per class to expose guessing. Use median and interquartile range of correct go trials. Suppress rankings for sparse data. Discard or repeat trials interrupted by hidden tabs, focus loss, overlapping inputs or timing stalls. Never subtract an assumed universal delay. [Bridges et al.](https://peerj.com/articles/9414/) found variation across browser and OS combinations.

**Validation.** Compare a small set of controlled trials against independent high-speed video of cue and response or a light sensor and contact switch. For sound, capture the emitted signal with a synchronized physical reference. Measure median bias, absolute error at the 95th percentile, dropped trials and limits of agreement per setup. Account for the reference's own resolution. Before external validation, show approximate app timings only. Repeat assessments on separate days after familiarization, estimate within-person typical error and require a replicated change beyond ordinary variation at similar accuracy before a milestone. See [Hopkins on reliability](https://pubmed.ncbi.nlm.nih.gov/10907753/).

**Practice.** Start with a transparent staircase. As a pilot, after two accurate blocks at ≥90% with few false starts offer one smaller response window. Below 75% offer a larger one. Otherwise hold. Bound the window, vary only one parameter and let the user decline or reset. These are proposed tuning values. Freeze all parameters for assessments. A faster app task is evidence about that task. Test transfer separately using an unfamiliar, independently scored field task with a retained follow-up and a comparison condition. [General transfer evidence is weak](https://pubmed.ncbi.nlm.nih.gov/38907178/) and [team-sport transfer can be limited](https://pubmed.ncbi.nlm.nih.gov/39457791/).

## Camera architecture and ML choices

| Option | Decision and reason |
|---|---|
| PWA plus dedicated worker | **First choice.** Preserve Pages, origin, offline shell and iPhone. Only load inference after explicit entry. Keep all camera work local. Hardware and browser differences require measurement. |
| Optional local Python | Use offline for labels, training and benchmark replay. Consider live inference only if browser performance fails a defined gate and Python wins end to end. A loopback service adds installation, origin security, private-network access, transport and maintenance costs. No default listener. |
| Desktop companion | Defer until a measured need for capture timestamps, device APIs or sustained throughput outweighs packaging, updates and a separate data boundary. |
| Remote inference | Exclude from the baseline due to latency, privacy, recurring cost and offline requirements. |

**Laptop pipeline.** Reuse permission and stream cleanup patterns from [PhotoCamera](../frontend/src/components/PhotoCamera.jsx). Request video only after Start. Calibrate framing, lighting, mirroring, left/right, neutral position and idle jitter. Start with a torso shift into one of two visible zones. Use [video-frame callbacks](https://web.dev/articles/requestvideoframecallback-rvfc) where available, one in-flight frame and latest-frame replacement. Transfer a downscaled image to a worker, dispose buffers, track confidence and normalize coordinates by torso scale. Use hysteresis and sustained crossings. Reject occlusion, ambiguous side, other people, frame gaps and drift. Stop tracks and workers on exit, denial, backgrounding and errors. Keep permission-free modes available.

**Offline constraint.** [The build](../frontend/scripts/sw-stamp.mjs) enumerates lazy JS/CSS for precaching. Code splitting alone can still download a large vision runtime to every phone. Keep optional runtime, weights and video out of the default install list. Use versioned, same-origin files with integrity checks, size disclosure, opt-in caching, offline availability checks and eviction recovery. Measure transferred bytes on a fresh guest visit. Never depend on a live CDN. Test a real iPhone in standalone mode for memory, orientation, heat and sustained frame rate before enabling scored camera tasks there.

| Candidate | Fit and decision rule |
|---|---|
| [MediaPipe Pose Landmarker Lite](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web) | First challenger for 33 landmarks including feet. Benchmark single-person inference in a worker. Depth is estimated. [MediaPipe code](https://github.com/google-ai-edge/mediapipe) is Apache-2.0. |
| [MoveNet Lightning and Thunder](https://blog.tensorflow.org/2021/05/next-generation-pose-detection-with-movenet-and-tensorflowjs.html) via [TensorFlow.js models](https://github.com/tensorflow/tfjs-models) | 17 points. Compare Lightning for speed and Thunder for accuracy. [Google's Pixel 5 TFLite benchmark](https://blog.tensorflow.org/2021/08/pose-estimation-and-classification-on-edge-devices-with-MoveNet-and-TensorFlow-Lite.html) reports FP16 GPU inference of 25 and 45 ms respectively. Those measurements do not predict this laptop's browser performance. Models repository code is Apache-2.0. |
| [OpenCV](https://github.com/opencv/opencv) and plain JS | Frame differencing and region motion form a low-cost baseline. OpenCV is useful for offline optical flow and calibration. Avoid shipping its full runtime for a simple threshold. Current code Apache-2.0. |
| [PyTorch](https://github.com/pytorch/pytorch/blob/main/LICENSE) → [ONNX](https://docs.pytorch.org/tutorials/beginner/onnx/export_simple_model_to_onnx_tutorial.html) | Train small classifiers on cached landmark windows locally. Start with CPU baselines and small CUDA batches. Compare native ONNX Runtime against PyTorch on identical sequences, then check browser parity. PyTorch has BSD-style and bundled notices. |
| [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/) | Use WASM as the compatibility baseline and feature-detect WebGPU. Check [browser and operator coverage](https://onnxruntime.ai/docs/get-started/with-javascript/web.html), warm-up and GPU transfer overhead. [Runtime code](https://github.com/microsoft/onnxruntime) is MIT. Ship one winning path per task. |

**Proposed benchmark gate.** Replay the same rights-cleared clips and synthetic landmark fixtures for every candidate. Then run an opt-in live check. Compare plugged-in and battery operation, log actual adapter, backend, input resolution, cold start, peak RAM/VRAM, sustained fps, p50/p95 frame age, UI stalls, rejected trials, false starts and timing error. Try 640×480 and 1280×720 capture, keeping model input fixed. Run three timed repetitions per configuration and a 10-minute heat check. For coarse movement practice initially target ≥20 usable frames/s, p95 frame-to-feedback ≤100 ms and ≥90% correct side on held-out trials with ≥90% coverage. These are engineering gates, not measured results or evidence of accurate reaction timing. Suppress scores on failure. Choose the lightest candidate that passes, including plain motion if it suffices. Review each exact weight, runtime and dataset license before bundling.

## Boxing, datasets and validation

Start with solo shadowboxing event detection from one fixed view. Label neutral, left extension, right extension, return, lateral step, other and unobservable. Calibrate stance before assigning lead/rear. Compare counts, intervals, consistency and visible return to a personal reference. Treat classification, normalized image-plane speed, guard position, balance proxies and similarity as experimental. A single camera cannot establish contact, force, joint loading, true depth or overall technique quality. Leave ambiguous events unscored. Coaching requires instructor review and supervised practice remains essential.

| Resource | Appropriate use and limit |
|---|---|
| [Single-camera boxing paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC11353713/) and [Olympic boxing clips](https://www.kaggle.com/datasets/piotrstefaskiue/olympic-boxing-punch-classification-video-dataset) | Study imbalance, occlusion and annotation. The paper reports much worse punch F1 than non-punch F1. Competition footage differs from solo laptop capture. Confirm clip rights before training or redistribution. |
| [Penn Action](https://github.com/dreamdragon/PennAction/blob/master/README) and [SoccerNet](https://www.soccer-net.org/data) | General action and pose pipeline checks, then football event research. Some SoccerNet videos require an NDA. Neither establishes personal skill or permission to include clips in the PWA. |
| [MMPose](https://github.com/open-mmlab/mmpose) and [MMAction2](https://github.com/open-mmlab/mmaction2) | Apache-2.0 research references for pose and temporal action recognition. Compare offline with lightweight baselines. Check individual checkpoint and dataset terms separately. |
| Consented local sessions | Primary target-domain evidence. Vary days, distance, clothes, light, stance, pace and camera. Include idle motion, reaching, adjusting clothing and missed cues. A single person's study supports only that person's conditions. |

1. Define events and timestamps before collection. Keep a manifest of source, permission, participant pseudonym, session, camera, clip family, protocol, model and label version. Two reviewers independently mark onset, peak and return on a subset. Quantify timing disagreement and class agreement, adjudicate ambiguous examples and preserve unknowns.
2. Split people, sessions and original recordings **before** windowing or augmentation. Group overlapping clips, alternate views and derivatives. Hold out later sessions for personalization and unseen people for generalization. Fit normalization and thresholds only on training data. Tune on validation, freeze the model and evaluate once on untouched real data.
3. Compare state rules, template alignment and logistic regression against a small causal [temporal convolutional network](https://arxiv.org/abs/1803.01271) and LSTM. Use a compact transformer only if longer context gives a reproducible gain after accounting for latency. Keep missing-point masks and timestamps. Avoid future-frame leakage and count detection lookahead in latency.
4. Report per-class precision/recall, macro F1, event matching within a declared tolerance, false events per minute, count error, onset bias, abstention and coverage. Bootstrap by session or participant. Check left/right, clothing, lighting and device breakdowns. Promote only on held-out improvement at acceptable latency. Keep a rollback model and a no-model fallback.
5. Start personalization with robust rolling medians and explicit data-quality flags. Compare forecasts with the last observation and rolling median using chronological evaluation and prediction intervals. Require out-of-sample improvement before showing forecasts. Only fuse pose, cue and optional self-reports if ablations justify it. Atypical measurements prompt rechecking conditions. Avoid injury predictions.

## Higgsfield production workflow

The connected integration exposed model discovery, balance, cost estimates, projects and review states, motion transfer, video/image generation, editing and 3D tools. No HUSSHUSS-named project matched the workspace search. **No jobs, uploads or credit consumption.** Account-specific entitlements belong outside the public repository. Recheck availability and quote each exact request immediately before seeking approval. No runtime key or service dependency.

| Use | Choice |
|---|---|
| Visual, audio, choice and no-go | Browser-drawn cues and scheduled sound. Precise randomization and replay matter more than realism. |
| Anticipation and virtual partner | Start with procedural cues, then compare reviewed prerecorded clips to controllable 3D motion. Preload and randomize from a balanced library with unseen variants and catch trials. Record clip ID, orientation, first informative frame, decision point and acceptable response. Anchor to presented frames, invalidate stalls. Score pre-event predictions separately from post-cue response time. |
| Demonstrations or optional illustrations | Reuse approved assets first. For a genuine visual gap, quote a short text-only concept or a motion transfer using separately cleared inputs. Review anatomy, continuity, physical plausibility, timing and instructional accuracy frame by frame with a qualified instructor. Reject misleading motion. Keep the standard openGym UI. |
| Synthetic ML data | **Exclude Higgsfield output and derived landmarks from model training.** [Terms §§4.4 and 5.2(iv)](https://higgsfield.ai/terms) generally allow commercial output use but restrict training and knowledge transfer, including derived data. The exception for own inputs on the service does not clear generated clips. Require written authorization for this use. Instead test independently licensed procedural motion with a real-only versus real-plus-synthetic ablation against the same real holdout. Never derive technique ground truth from generated motion. |

For each candidate, record purpose, input rights, vendor/model/version, quote, approval, actual credits, asset hash, review decision, reviewer and date, cue annotations and distribution rights. Check model-specific terms and likeness, music, trademark and input rights before release. Keep approved assets replaceable by ID. Never upload camera footage without explicit consent. Keep [Gym visual media](../NOTICE.md) unmodified within the qualifying noncommercial fork, outside all AI inputs and generated derivatives. Preserve AGPL source access, attribution, [media notice](../catalogue/media/NOTICE.md) and build instructions for each public version.

## Delivery sequence and approval gates

Estimates are engineering days for one developer after scope approval. They exclude recruitment, review, field validation and data collection time. All phases target zero mandatory recurring spend using existing hardware and hosting. Optional sensors, instructor time, commercial assets or generation require a separate quote and approval. Each phase includes regression, accessibility, offline and resource checks.

| Phase | Effort and prerequisite | Deliverable, principal risk and exit condition |
|---|---|---|
| 0 · Baseline | Current audit | Resolve the camera expectation in a test-only follow-up. Repeat the selected suite on pinned Node and verify a synthetic guest on a separate test origin before release. |
| 1 · Foundation | 3–5 days after approval | One Tools entry, versioned protocol and summary, in-memory prototype then persistence. Prove old/new backup round trips, idempotency, quota safety, deletion and no change to active workouts, programme or existing metrics. |
| 2 · Reaction | 6–10 days after 1 | Visual, auditory, choice and inhibition trials with fixed assessments and optional adaptive practice. Replay known event timelines, check no duplicate responses, interruption handling and honest uncertainty. Require independent timing validation before precision claims. |
| 3 · Movement | 7–12 days after 2 | Laptop calibration and left/right movement. Benchmark rules vs two pose candidates. Meet the camera gate, verify no frame egress or leaks and confirm offline fallback. Defer high-speed scoring if timing is poor. |
| 4 · Boxing | 10–20 days plus labeled data after 3 | Solo event detector and guided rounds. Predeclare class and coverage targets with a reviewer. Beat the rules baseline on held-out real sessions, publish confusion and error rates, withhold unsupported feedback. |
| 5 · Partner | 6–12 days after 3, boxing requires 4 | Procedural partner first, reviewed clips optional. Require replayable cue timing, balanced unseen scenarios, handling of dropped frames and no dependence on live generation. Check whether the user learned clip identities. |
| 6 · Personal models | 10–20 days after longitudinal data | Compare causal models to transparent baselines with forward validation. Keep rules if gains disappear. User confirms any schedule changes. |
| 7 · Profile | 4–8 days after repeatability evidence | One Stats detail view with personal baselines, trend, uncertainty and voluntary goals. Require repeated performance change without accuracy loss. No universal score or rank. Can precede 6 if fixed assessments are already reliable. |
| 8 · Shared calendar | 5–10 days after 1 and 7 | Link activities, assessments and programmes without double counting. Prove cancellation, editing, time-zone handling, recovery opt-out and safe cross-device import before promising shared records. Expand sports one validated protocol at a time. |
| 9 · Release validation | 4–8 days per candidate | Check cold/offline launch, service-worker update, new and restored guest profiles, device heat, asset budgets and iPhone accessibility. Roll back code without erasing records. Repeat field tests before any sporting-transfer claim. |

### What the profile can responsibly show

Start with comparable lift records and estimated 1RM, measured time/distance at a consistent task, and correct-choice speed with accuracy. Later consider a standardized jump outcome, timed change-of-direction course, target errors, controlled balance duration and repeatable range-of-motion checks. Report the task and units. Track tendon-related work as logged exposure. Separate voluntary composure ratings from task errors and avoid inferring general intelligence, tendon condition or combat proficiency.

Display morning, evening and sport sessions in chronological order. Show duration and optional perceived effort beside existing [daily form](../frontend/src/lib/daily-form.js), with external work and subjective response kept distinct ([training load consensus](https://pubmed.ncbi.nlm.nih.gov/28463642/)). Preserve rest, skip and reschedule. Never stack sessions, advance loads or penalize rest automatically.

**Decision requested.** Approve the test-only correction and Phase 1 plus a fixed visual-choice prototype from Phase 2 as the next bounded increment. Defer camera dependencies, personal data collection, generated media and any rollout until the corresponding gates are met.

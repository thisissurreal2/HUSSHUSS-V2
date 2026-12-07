import { EXIDX, registerCustom } from './exercises.js'
import { normalizeMeasurementEntry } from './measurements.js'

export const LEGACY_MAX_BYTES = 50_000_000
export const LEGACY_FORMAT = 'husshuss-backup'
export const LEGACY_SNAPSHOT_KEY = 'husshuss.legacy-import-snapshot.v1'
const ENCRYPTED_FORMAT = 'husshuss-encrypted-backup'
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v, max = 4000) => typeof v === 'string' && v.length <= max
const norm = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const safeId = (kind, id) => {
  let a = 2166136261, b = 2246822519
  for (const c of `${kind}:${id}`) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b ^ c.charCodeAt(0), 3266489917) }
  return `legacy-${kind}-${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`
}

function bytesFromBase64(s) {
  if (typeof s !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s)) throw Error('Malformed encrypted backup.')
  const bin = atob(s)
  return Uint8Array.from(bin, c => c.charCodeAt(0))
}

async function decryptEnvelope(envelope, passphrase) {
  if (!obj(envelope) || envelope.format !== ENCRYPTED_FORMAT || envelope.version !== 1 || envelope.cipher !== 'AES-256-GCM' || envelope.kdf !== 'PBKDF2-SHA-256'
    || !Number.isInteger(envelope.iterations) || envelope.iterations < 100000 || envelope.iterations > 1000000
    || typeof envelope.salt !== 'string' || typeof envelope.iv !== 'string' || typeof envelope.ciphertext !== 'string') throw Error('This encrypted HUSSHUSS backup is malformed or unsupported.')
  const salt = bytesFromBase64(envelope.salt), iv = bytesFromBase64(envelope.iv), data = bytesFromBase64(envelope.ciphertext)
  if (salt.length !== 16 || iv.length !== 12 || data.length < 16) throw Error('This encrypted HUSSHUSS backup is malformed or unsupported.')
  if (typeof passphrase !== 'string' || !passphrase.length) throw Error('Enter the passphrase for this encrypted backup.')
  if (passphrase.length > 1024) throw Error('The passphrase is too long.')
  if (!globalThis.crypto?.subtle) throw Error('Secure browser cryptography is unavailable. Open this app over HTTPS or localhost.')
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: envelope.iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  const aad = encoder.encode(`${ENCRYPTED_FORMAT}\n1\nAES-256-GCM\nPBKDF2-SHA-256\n${envelope.iterations}\n${envelope.salt}\n${envelope.iv}`)
  try {
    return decoder.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, data))
  } catch { throw Error('The passphrase is incorrect or the encrypted backup has been altered.') }
}

function isRecordSet(s) {
  return obj(s) && (s.weightKg === null || Number.isFinite(s.weightKg) && s.weightKg >= 0 && s.weightKg <= 1000)
    && (s.reps === null || Number.isInteger(s.reps) && s.reps > 0 && s.reps <= 500)
    && typeof s.completed === 'boolean'
}
function validateBundle(bundle) {
  if (!obj(bundle) || bundle.format !== LEGACY_FORMAT || ![1, 2].includes(bundle.version) || !obj(bundle.data) || !obj(bundle.data.workouts)) throw Error('This is not a supported plaintext HUSSHUSS backup (versions 1 and 2 are supported).')
  const app = bundle.data.workouts
  if (![1, 2].includes(app.version) || !Array.isArray(app.history) || app.history.length > 100000) throw Error('The HUSSHUSS workout data is malformed or unsupported.')
  for (const w of app.history) {
    if (!obj(w) || typeof w.id !== 'string' || !w.id || w.id.length > 128 || typeof w.workoutName !== 'string' || !Number.isFinite(w.startedAt) || !Number.isFinite(w.completedAt) || w.completedAt < w.startedAt
      || !Number.isFinite(w.durationSeconds) || w.durationSeconds < 0 || !Array.isArray(w.exercises) || w.exercises.length < 1 || w.exercises.length > 20
      || w.exercises.some(e => !obj(e) || typeof e.exerciseId !== 'string' || !text(e.name, 120) || !text(e.instructions, 2000)
        || !Number.isInteger(e.targetSets) || e.targetSets < 1 || e.targetSets > 20 || !text(e.targetReps, 80) || e.completed !== true
        || !Array.isArray(e.sets) || e.sets.length < 1 || e.sets.length > 20 || e.sets.some(s => !isRecordSet(s)))) throw Error('A workout record is malformed. No data has been changed.')
  }
  if (app.routines !== undefined && (!Array.isArray(app.routines) || app.routines.some(r => !obj(r) || typeof r.id !== 'string' || !text(r.name, 120) || !Array.isArray(r.exercises) || r.exercises.length > 20 || r.exercises.some(e => !obj(e) || typeof e.exerciseId !== 'string' || !text(e.name, 120))))) throw Error('A routine record is malformed.')
  if (app.programData !== undefined && (!obj(app.programData) || !Array.isArray(app.programData.programs) || !Array.isArray(app.programData.customExercises)
    || app.programData.programs.some(p => !obj(p) || typeof p.id !== 'string' || !Array.isArray(p.weeks) || p.weeks.some(w => !obj(w) || !Array.isArray(w.workouts) || w.workouts.some(d => !obj(d) || !Array.isArray(d.exercises) || d.exercises.some(e => !obj(e) || typeof e.exerciseId !== 'string' || !text(e.name, 120)))) )
    || app.programData.customExercises.some(e => !obj(e) || typeof e.id !== 'string' || !text(e.name, 120)))) throw Error('The program data is malformed.')
  if (bundle.data.measurements != null && (!obj(bundle.data.measurements) || !Array.isArray(bundle.data.measurements.sessions) || bundle.data.measurements.sessions.length > 100000
    || bundle.data.measurements.version !== 1
    || bundle.data.measurements.sessions.some(m => !obj(m) || typeof m.id !== 'string' || typeof m.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(m.date)
      || !Number.isFinite(m.createdAt) || !Number.isFinite(m.updatedAt) || !obj(m.values)
      || Object.values(m.values).some(v => v !== null && (!Number.isFinite(v) || v <= 0 || v > 500))))) throw Error('The body-measurement data is malformed.')
  if (bundle.data.athletic != null && !obj(bundle.data.athletic)) throw Error('The athletic assessment data is malformed.')
  return bundle
}

export async function parseLegacyHusshussFile(file, passphrase = '') {
  if (!file || !Number.isFinite(file.size) || file.size > LEGACY_MAX_BYTES) throw Error('The selected backup exceeds the 50 MB import limit.')
  let source = await file.text()
  if (encoder.encode(source).byteLength > LEGACY_MAX_BYTES) throw Error('The selected backup exceeds the 50 MB import limit.')
  let parsed
  try { parsed = JSON.parse(source) } catch { throw Error('The selected file is not valid JSON.') }
  if (obj(parsed) && parsed.format === ENCRYPTED_FORMAT) {
    source = await decryptEnvelope(parsed, passphrase)
    try { parsed = JSON.parse(source) } catch { throw Error('The decrypted backup is not valid UTF-8 JSON.') }
  }
  return validateBundle(parsed)
}

function exerciseIndex() {
  const byName = new Map()
  for (const ex of Object.values(EXIDX)) {
    for (const name of [ex.n, ...(Array.isArray(ex.aliases) ? ex.aliases : [])]) {
      const key = norm(name)
      if (!key) continue
      const list = byName.get(key) || []
      list.push(ex.id)
      byName.set(key, list)
    }
  }
  return byName
}
const INDEX = exerciseIndex()
const LEGACY_IDS = {
  'dumbbell-bench-press': 'Dumbbell Bench Press', 'seated-shoulder-press': 'Seated Shoulder Press',
  'cable-fly': 'Cable Fly', 'goblet-squat': 'Goblet Squat', 'lat-pulldown': 'Lat Pulldown',
  'chest-supported-row': 'Chest-Supported Row', 'face-pull': 'Face Pull',
  'romanian-deadlift': 'Romanian Deadlift', 'dead-bug': 'Dead Bug', 'pallof-press': 'Pallof Press',
  'front-plank': 'Front Plank', 'seated-calf-raise': 'Seated Calf Raise',
}
const matchExercise = name => {
  const hits = [...new Set(INDEX.get(norm(name)) || [])]
  return hits.length === 1 ? hits[0] : null
}
const kgToProfile = (kg, unit) => unit === 'lb' ? kg * 2.2046226218 : kg

export function planLegacyHusshussImport(bundle, current) {
  validateBundle(bundle)
  const src = bundle.data.workouts
  const legacyCustomIds = new Set(Array.isArray(src.programData?.customExercises) ? src.programData.customExercises.map(e => e?.id).filter(x => typeof x === 'string') : [])
  const now = Date.now()
  const plannedCustom = new Map()
  const resolve = (exerciseId, name) => {
    const known = legacyCustomIds.has(exerciseId) ? null : (LEGACY_IDS[exerciseId] && matchExercise(LEGACY_IDS[exerciseId])) || matchExercise(name)
    if (known) return known
    const id = safeId('ex', exerciseId || norm(name))
    if (!plannedCustom.has(id)) plannedCustom.set(id, { id, n: name.slice(0, 120), custom: true, eq: 'custom', tg: '', desc: '', bp: 'full body', legacyExerciseId: exerciseId })
    return id
  }
  const workouts = src.history.map(w => ({
    id: safeId('workout', w.id), d: (() => { const dt = new Date(w.startedAt); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}` })(), start: w.startedAt, end: w.completedAt,
    name: String(w.workoutName || 'Imported workout').slice(0, 120),
    ...(typeof w.note === 'string' && w.note ? { note: w.note.slice(0, 1000) } : {}),
    legacyDurationSeconds: w.durationSeconds, legacyWorkoutId: w.workoutId || null,
    ...(w.programId ? { legacyProgramRef: { programId: w.programId, weekId: w.programWeekId || null, workoutId: w.programWorkoutId || null } } : {}),
    ...(w.readinessAdjusted !== undefined ? { legacyReadinessAdjusted: !!w.readinessAdjusted } : {}),
    legacySourceId: w.id,
    entries: w.exercises.map(e => {
      const id = resolve(e.exerciseId, e.name || e.exerciseId)
      const timed = e.sets.every(s => s.reps == null) && /\b(sec|second|seconds)\b/i.test(String(e.targetReps || ''))
      const seconds = timed ? Number(/\d+/.exec(String(e.targetReps))?.[0]) : null
      return {
        id, legacyExerciseId: e.exerciseId, legacyExerciseName: e.name,
        legacyTarget: { sets: e.targetSets, reps: e.targetReps, restSeconds: e.restSeconds ?? null, instructions: e.instructions || '', completed: e.completed },
        target: timed ? { id, mode: 'time' } : { id },
        ...(e.note ? { note: String(e.note).slice(0, 280) } : {}),
        sets: e.sets.map(s => ({
          ...(s.weightKg != null ? { w: kgToProfile(s.weightKg, current.unit), legacyWeightKg: s.weightKg } : {}),
          ...(s.reps != null ? { r: s.reps } : timed && seconds ? { sec: seconds } : {}),
          ...(s.id ? { legacySetId: s.id } : {}),
          ...(s.leftReps != null ? { legacyLeftReps: s.leftReps } : {}),
          ...(s.rightReps != null ? { legacyRightReps: s.rightReps } : {}),
          done: !!s.completed,
        })),
      }
    }),
  }))
  const existingWorkoutIds = new Set((current.workouts || []).map(w => w.id))
  const incomingWorkouts = workouts.filter(w => { if (existingWorkoutIds.has(w.id)) return false; existingWorkoutIds.add(w.id); return true })

  const routines = []
  const pData = src.programData
  for (const ex of (pData?.customExercises || [])) if (obj(ex) && typeof ex.id === 'string' && typeof ex.name === 'string' && ex.name.trim()) {
    const id = resolve(ex.id, ex.name)
    const custom = plannedCustom.get(id)
    if (custom) {
      custom.aliases = (Array.isArray(ex.aliases) ? ex.aliases : []).filter(a => typeof a === 'string').slice(0, 20)
      custom.desc = String(ex.instructions || '').slice(0, 1000)
      custom.legacyEquipment = (Array.isArray(ex.equipment) ? ex.equipment : []).filter(x => typeof x === 'string').slice(0, 10)
      custom.legacyMuscles = (Array.isArray(ex.muscles) ? ex.muscles : []).filter(x => typeof x === 'string').slice(0, 10)
    }
  }
  for (const program of (pData?.programs || []).filter(p => !p?.builtIn)) for (const [wi, week] of (program.weeks || []).entries()) for (const [di, planned] of (week.workouts || []).entries()) {
    const id = safeId('routine', `${program.id}:${week.id}:${planned.id}`)
    routines.push({
      id, name: `${String(program.name || 'Imported program').slice(0, 70)} · ${String(week.name || `Week ${wi + 1}`).slice(0, 30)} · ${String(planned.name || `Day ${di + 1}`).slice(0, 50)}`,
      ex: (planned.exercises || []).map(e => ({ id: resolve(e.exerciseId, e.name || e.exerciseId), sets: e.sets || 1, reps: String(e.target || '8'), note: [e.instructions, e.notes].filter(Boolean).join('\n').slice(0, 500), legacyUnilateral: !!e.unilateral, legacyRestSeconds: e.restSeconds ?? null })),
      legacySourceId: `${program.id}:${week.id}:${planned.id}`,
    })
  }
  for (const r of (src.routines || [])) if (obj(r) && typeof r.id === 'string' && Array.isArray(r.exercises)) {
    const id = safeId('routine', r.id)
    routines.push({ id, name: String(r.name || 'Imported routine').slice(0, 120), ex: r.exercises.map(e => ({ id: resolve(e.exerciseId, e.name || e.exerciseId), sets: e.sets || 1, reps: String(e.target || '8'), note: String(e.instructions || e.notes || '').slice(0, 500), legacyUnilateral: !!e.unilateral, legacyRestSeconds: e.restSeconds ?? null })), legacySourceId: r.id })
  }
  const existingRoutineIds = new Set((current.routines || []).map(r => r.id))
  const incomingRoutines = routines.filter(r => { if (existingRoutineIds.has(r.id)) return false; existingRoutineIds.add(r.id); return true })
  const currentRoutineNames = new Set((current.routines || []).map(r => norm(r.name)))
  const routineConflicts = incomingRoutines.filter(r => currentRoutineNames.has(norm(r.name))).length
  const customEx = [...plannedCustom.values()].filter(e => !(current.customEx || []).some(c => c.id === e.id))
  const customExerciseConflicts = customEx.filter(e => (current.customEx || []).some(c => norm(c.n) === norm(e.n))).length

  const data = src
  const archive = {
    format: 'husshuss-legacy-archive', version: 1, importedAt: now,
    sourceVersion: bundle.version, exportedAt: bundle.exportedAt || null,
    unsupported: {
      ...(data.currentWorkout ? { activeWorkout: data.currentWorkout } : {}),
      ...(data.isoTeFle ? { isoTeFle: data.isoTeFle } : {}),
      ...(data.skillBaselines || data.skillPractices || data.skillPracticeDraft || data.skillReviews ? { calisthenicsJourney: { skillBaselines: data.skillBaselines, skillPractices: data.skillPractices, skillPracticeDraft: data.skillPracticeDraft, skillReviews: data.skillReviews } } : {}),
      ...(data.jinGuSessions || data.activeJinGuSession ? { jinGu: { sessions: data.jinGuSessions, activeSession: data.activeJinGuSession } } : {}),
      ...(data.readiness || data.recoverySessions ? { recoveryReadiness: { readiness: data.readiness, recoverySessions: data.recoverySessions } } : {}),
      ...(pData ? { originalProgramDefinitions: pData } : {}),
      ...(bundle.data.athletic ? { athleticAssessments: bundle.data.athletic } : {}),
      ...(bundle.data.measurements?.sessions?.length ? { originalMeasurements: bundle.data.measurements.sessions } : {}),
    },
  }
  const priorArchive = Array.isArray(current.legacyHusshussArchives) ? current.legacyHusshussArchives : []
  const hasUnsupported = Object.keys(archive.unsupported).length > 0
  if (hasUnsupported) archive.fingerprint = safeId('archive', JSON.stringify({ sourceVersion: archive.sourceVersion, exportedAt: archive.exportedAt, unsupported: archive.unsupported }))
  const archiveAlreadyExists = hasUnsupported && priorArchive.some(a => a.fingerprint === archive.fingerprint)

  const measurements = []
  const bodyweight = []
  const legacyMeasurementFields = []
  for (const m of bundle.data.measurements?.sessions || []) if (obj(m) && typeof m.date === 'string' && obj(m.values)) {
    const vals = m.values
    const values = { neck: vals.neckCm, chest: vals.chestCm, waist: vals.waistCm, shoulders: vals.shouldersCm }
    for (const k of Object.keys(values)) if (values[k] == null) delete values[k]
    const custom = []
    for (const [label, value] of [['Biceps relaxed', vals.bicepsRelaxedCm], ['Biceps flexed', vals.bicepsFlexedCm], ['Forearms relaxed', vals.forearmsRelaxedCm], ['Forearms flexed', vals.forearmsFlexedCm], ['Thigh', vals.thighCm], ['Calf', vals.calfCm]]) {
      if (value == null) continue
      const id = safeId('measure', label)
      custom.push({ id, name: `Legacy ${label}`, value, unit: 'cm' })
      if (!legacyMeasurementFields.some(f => f.id === id)) legacyMeasurementFields.push({ id, name: `Legacy ${label}`, enabled: true, unit: 'cm' })
    }
    if (Object.keys(values).length || custom.length) measurements.push({ d: m.date, t: Number.isFinite(m.createdAt) ? m.createdAt : new Date(`${m.date}T12:00:00`).getTime(), ...values, other: custom })
    if (vals.bodyWeightKg != null) {
      const at = Number.isFinite(m.createdAt) ? m.createdAt : new Date(`${m.date}T12:00:00`).getTime()
      bodyweight.push({ id: safeId('measurement', m.id || m.date), d: m.date, at, t: at, w: kgToProfile(vals.bodyWeightKg, current.unit), legacyWeightKg: vals.bodyWeightKg })
    }
  }
  const existingMeasureDates = new Set((current.measurements || []).map(m => m.d))
  const incomingMeasurements = measurements.filter(m => { if (existingMeasureDates.has(m.d)) return false; existingMeasureDates.add(m.d); return true }).map(m => normalizeMeasurementEntry(m, [...(current.customMeasurements || []), ...legacyMeasurementFields]))
  const existingBodyweightIds = new Set((current.bodyweight || []).map(m => m.id))
  const incomingBodyweight = bodyweight.filter(m => { if (existingBodyweightIds.has(m.id)) return false; existingBodyweightIds.add(m.id); return true })
  const snapshot = { workouts: current.workouts || [], routines: current.routines || [], customEx: current.customEx || [], bodyweight: current.bodyweight || [], week: current.week || {}, legacyHusshussArchives: priorArchive }
  const snapshotState = JSON.parse(JSON.stringify(current))
  return {
    snapshot, snapshotState,
    incomingWorkouts, incomingRoutines, customEx, bodyweight: incomingBodyweight, measurements: incomingMeasurements,
    customMeasurements: legacyMeasurementFields.filter(f => !(current.customMeasurements || []).some(c => c.id === f.id)),
    archive: hasUnsupported && !archiveAlreadyExists ? archive : null,
    summary: {
      workouts: incomingWorkouts.length, duplicateWorkouts: workouts.length - incomingWorkouts.length,
      routines: incomingRoutines.length, duplicateRoutines: routines.length - incomingRoutines.length,
      routineConflicts, customExercises: customEx.length, customExerciseConflicts, measurements: incomingMeasurements.length + incomingBodyweight.length,
      archivedRecords: hasUnsupported ? Object.keys(archive.unsupported).length : 0,
      unmatchedExercises: customEx.length,
    },
  }
}

export function applyLegacyHusshussPlan(plan, store) {
  const original = plan.snapshotState
  try { localStorage.setItem(LEGACY_SNAPSHOT_KEY, JSON.stringify({ format: 'husshuss-pre-import-snapshot', version: 1, savedAt: Date.now(), state: original })) }
  catch { throw Error('A pre-import snapshot could not be saved. Free device storage before importing; your records were not changed.') }
  store.update(s => {
    s.workouts = [...(s.workouts || []), ...plan.incomingWorkouts]
    s.routines = [...(s.routines || []), ...plan.incomingRoutines]
    s.customEx = [...(s.customEx || []), ...plan.customEx]
    s.bodyweight = [...(s.bodyweight || []), ...plan.bodyweight]
    s.measurements = [...(s.measurements || []), ...plan.measurements]
    s.customMeasurements = [...(s.customMeasurements || []), ...plan.customMeasurements]
    if (plan.archive) s.legacyHusshussArchives = [...(s.legacyHusshussArchives || []), plan.archive]
  }, false)
  const saved = localStorage.getItem('gym_state_v1')
  if (!saved || saved !== JSON.stringify(store.getState().S)) {
    store.setState({ S: original })
    registerCustom(original.customEx)
    try { localStorage.removeItem(LEGACY_SNAPSHOT_KEY) } catch { /* old data remains; import has not committed */ }
    throw Error('The import could not be saved on this device. No changes were kept; free storage and try again.')
  }
  return true
}

export function hasLegacyImportSnapshot() {
  try { return !!localStorage.getItem(LEGACY_SNAPSHOT_KEY) } catch { return false }
}

export function restoreLegacyImportSnapshot(store) {
  const raw = localStorage.getItem(LEGACY_SNAPSHOT_KEY)
  if (!raw) throw Error('No pre-import snapshot is available.')
  let parsed
  try { parsed = JSON.parse(raw) } catch { throw Error('The pre-import snapshot is damaged and could not be restored.') }
  if (!obj(parsed) || parsed.format !== 'husshuss-pre-import-snapshot' || parsed.version !== 1 || !obj(parsed.state) || !Array.isArray(parsed.state.workouts) || !Array.isArray(parsed.state.routines)) throw Error('The pre-import snapshot is invalid and could not be restored.')
  const current = store.getState().S
  store.update(s => { for (const key of Object.keys(s)) delete s[key]; Object.assign(s, parsed.state) }, false)
  const saved = localStorage.getItem('gym_state_v1')
  if (!saved || saved !== JSON.stringify(store.getState().S)) {
    store.setState({ S: current })
    registerCustom(current.customEx)
    throw Error('The snapshot could not be saved as the current state. The import data is still available.')
  }
  localStorage.removeItem(LEGACY_SNAPSHOT_KEY)
  return true
}

import { describe, expect, it, vi } from 'vitest'
import { applyLegacyHusshussPlan, hasLegacyImportSnapshot, parseLegacyHusshussFile, planLegacyHusshussImport, restoreLegacyImportSnapshot } from './legacy-husshuss-backup.js'

const record = (id = 'synthetic-workout-1') => ({
  id, workoutName: 'Synthetic Push', startedAt: 1_700_000_000_000, completedAt: 1_700_003_600_000, durationSeconds: 3600,
  exercises: [
    { exerciseId: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', instructions: '', targetSets: 2, targetReps: '8', completed: true,
      sets: [{ id: 'set-a', weightKg: 20, reps: 8, completed: true }, { id: 'set-b', weightKg: 22.5, reps: 7, completed: true }] },
    { exerciseId: 'synthetic-custom-row', name: 'Synthetic Custom Row', instructions: 'fixture', targetSets: 1, targetReps: '10', completed: true,
      sets: [{ id: 'set-c', weightKg: null, reps: 10, completed: true }] },
  ],
})
const bundle = (version = 2) => ({ format: 'husshuss-backup', version, exportedAt: '2026-12-01T10:00:00.000Z', data: {
  workouts: { version: 2, history: [record()], currentWorkout: null, programData: { version: 1, programs: [
    { id: 'synthetic-program', name: 'Synthetic Program', weeks: [{ id: 'week-1', name: 'Week 1', workouts: [{ id: 'day-1', name: 'Day 1', exercises: [
      { exerciseId: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', sets: 3, target: '8', restSeconds: 90, unilateral: false, instructions: '', notes: '' },
    ] }] }] },
  ], enrollments: [], customExercises: [] },
    isoTeFle: { sessions: [{ id: 'synthetic-iso' }] }, readiness: [{ id: 'synthetic-readiness' }], skillPractices: [{ id: 'synthetic-skill' }] },
  measurements: { version: 1, sessions: [{ id: 'measurement-1', date: '2023-11-14', createdAt: 1_700_000_000_000, updatedAt: 1_700_000_000_000, values: { waistCm: 80, bodyWeightKg: 70 } }] },
  athletic: { version: 1 },
} })
const file = value => new File([JSON.stringify(value)], 'synthetic-legacy.json', { type: 'application/json' })
const current = () => ({ unit: 'kg', workouts: [], routines: [], customEx: [], bodyweight: [], week: {} })

describe('legacy HUSSHUSS backup adapter', () => {
  it('accepts synthetic v1 and v2 plaintext backups and preserves workout facts', async () => {
    for (const version of [1, 2]) {
      const parsed = await parseLegacyHusshussFile(file(bundle(version)))
      const plan = planLegacyHusshussImport(parsed, current())
      expect(plan.summary.workouts).toBe(1)
      expect(plan.incomingWorkouts[0]).toMatchObject({ start: 1_700_000_000_000, end: 1_700_003_600_000 })
      expect(plan.incomingWorkouts[0].entries[0].sets.map(s => [s.w, s.r])).toEqual([[20, 8], [22.5, 7]])
      expect(plan.incomingWorkouts[0].entries[1].id).toBe(plan.customEx[0].id)
      expect(plan.summary.routines).toBe(1)
      expect(plan.incomingRoutines[0].name).toContain('Synthetic Program')
      expect(plan.summary.archivedRecords).toBeGreaterThan(0)
      expect(plan.archive.unsupported.isoTeFle.sessions[0].id).toBe('synthetic-iso')
      expect(plan.measurements[0]).toMatchObject({ d: '2023-11-14', waist: 80 })
      expect(plan.bodyweight[0]).toMatchObject({ w: 70, legacyWeightKg: 70 })
    }
  })

  it('makes re-imports idempotent for workout, routine and archive identifiers', async () => {
    const parsed = await parseLegacyHusshussFile(file(bundle()))
    const first = planLegacyHusshussImport(parsed, current())
    const after = { ...current(), workouts: first.incomingWorkouts, routines: first.incomingRoutines, customEx: first.customEx, legacyHusshussArchives: [first.archive] }
    const second = planLegacyHusshussImport(parsed, after)
    expect(second.summary.duplicateWorkouts).toBe(1)
    expect(second.summary.duplicateRoutines).toBe(1)
    expect(second.archive).toBeNull()
  })

  it('saves and restores a synthetic pre-import snapshot', async () => {
    const values = new Map()
    vi.stubGlobal('localStorage', { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)), removeItem: k => values.delete(k) })
    const start = { ...current(), workouts: [{ id: 'existing', d: '2020-01-01', start: 1, entries: [] }], routines: [{ id: 'keep', name: 'Keep', ex: [] }] }
    let S = structuredClone(start)
    const store = { getState: () => ({ S }), update: (mut, _push) => { const next = structuredClone(S); mut(next); S = next; values.set('gym_state_v1', JSON.stringify(S)) }, setState: v => { S = v.S } }
    const plan = planLegacyHusshussImport(await parseLegacyHusshussFile(file(bundle())), start)
    applyLegacyHusshussPlan(plan, store)
    expect(S.workouts).toHaveLength(2)
    expect(hasLegacyImportSnapshot()).toBe(true)
    restoreLegacyImportSnapshot(store)
    expect(S.workouts.map(w => w.id)).toEqual(['existing'])
    expect(S.routines.map(r => r.id)).toEqual(['keep'])
    expect(hasLegacyImportSnapshot()).toBe(false)
    vi.unstubAllGlobals()
  })

  it('rejects malformed input before producing a plan', async () => {
    await expect(parseLegacyHusshussFile(file({ format: 'husshuss-backup', version: 3, data: {} }))).rejects.toThrow(/supported/)
    const bad = bundle(); bad.data.workouts.history[0].exercises[0].sets[0].weightKg = -1
    await expect(parseLegacyHusshussFile(file(bad))).rejects.toThrow(/malformed/)
  })

  it('decrypts a synthetic AES-GCM envelope locally and rejects a wrong passphrase', async () => {
    const passphrase = 'synthetic-passphrase'
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
    const saltText = btoa(String.fromCharCode(...salt)), ivText = btoa(String.fromCharCode(...iv)), iterations = 100000
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey'])
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt'])
    const aad = new TextEncoder().encode(`husshuss-encrypted-backup\n1\nAES-256-GCM\nPBKDF2-SHA-256\n${iterations}\n${saltText}\n${ivText}`)
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, new TextEncoder().encode(JSON.stringify(bundle())))
    const cipherText = btoa(String.fromCharCode(...new Uint8Array(ciphertext)))
    const encrypted = { format: 'husshuss-encrypted-backup', version: 1, cipher: 'AES-256-GCM', kdf: 'PBKDF2-SHA-256', iterations, salt: saltText, iv: ivText, ciphertext: cipherText }
    expect((await parseLegacyHusshussFile(file(encrypted), passphrase)).data.workouts.history).toHaveLength(1)
    await expect(parseLegacyHusshussFile(file(encrypted), 'wrong')).rejects.toThrow(/incorrect/)
  })
})

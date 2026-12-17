// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useStore, DEF } from './useStore.js'
import { exportBackupZip, readBackupFile } from '../lib/backup-media.js'
import { LIMIT, TRIALS } from '../lib/assessment-history.js'
import { summarize } from '../lib/visual-choice.js'
import { mergeStates } from '../lib/sync-merge.js'
import { api } from '../lib/api.js'

vi.mock('../lib/api.js', () => ({ api: vi.fn(async () => ({})), setRemoteAuth: vi.fn() }))
const state = () => useStore.getState()
const saved = () => JSON.parse(localStorage.getItem('gym_state_v1'))
const result = () => summarize(Array(TRIALS).fill({ outcome: 'correct', ms: 320 }), 0, 'assessment', 'touch', 'compact')
const restore = async file => state().importBackup((await readBackupFile(file)).state)
const sample = {
  workouts: [{ id: 'one', d: '2025-11-01', start: 1, end: 2, entries: [] }],
  routines: [{ id: 'test', name: 'Day A', exercises: [] }],
  programme: { id: 'week', week: 2 }, bodyweight: [{ d: '2025-11-01', w: 70 }], unit: 'lb',
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('gym_guest', '1')
  useStore.setState({ user: null, ready: true })
  state().replaceState({ ...DEF, ...sample })
})
afterEach(() => { vi.restoreAllMocks(); localStorage.clear() })

it('adds only a summary, deduplicates retries and keeps a clear across edits by a stale tab', () => {
  const r = result()
  expect(saved()).not.toHaveProperty('assessments')
  expect(state().recordAssessment(r)).toBe('saved')
  const before = saved()
  expect(state().recordAssessment(r)).toBe('saved')
  expect(saved()).toEqual(before)
  expect(before).toMatchObject({ ...sample, assessments: { version: 1, rows: [r] } })
  expect(before.assessments.rows[0]).not.toHaveProperty('trials')
  expect(state().recordAssessment(null)).toBe('saved')
  expect(saved()).toMatchObject({ ...sample, assessments: { version: 1, rows: [] } })
  expect(mergeStates({ ...before, _ts: Date.now() + 5000 }, saved()).assessments.rows).toEqual([])
  expect(api).not.toHaveBeenCalled()
})

it.each(['json', 'zip'])('round-trips both profile generations through %s and a store restart', async kind => {
  const file = async profile => new File([kind === 'zip' ? (await exportBackupZip(profile)).blob
    : JSON.stringify(profile)], 'profile.' + kind)
  const old = await file(saved())
  const r = result()
  state().recordAssessment(r)
  const backup = await file(saved())
  await restore(old)
  expect(saved()).not.toHaveProperty('assessments')
  expect(saved()).toMatchObject(sample)
  await restore(backup)
  await restore(backup)
  vi.resetModules()
  const restarted = (await import('./useStore.js')).useStore.getState().S
  expect(restarted).toMatchObject({ ...sample, assessments: { version: 1, rows: [r] } })
})

it('merges guest backup results once by id and refuses an incompatible merge', () => {
  const a = result(), b = result()
  state().recordAssessment(a)
  const backup = saved()
  state().recordAssessment(b)
  state().importBackup(backup, { mergeWith: { device: true } })
  expect(saved().assessments.rows.map(r => r.id).sort()).toEqual([a.id, b.id].sort())
  const before = saved()
  expect(state().importBackup({ ...backup, assessments: { version: 2 } }, { mergeWith: { device: true } })).toBe(false)
  expect(saved()).toEqual(before)
})

it('keeps malformed and newer backup fields recoverable without allowing edits', () => {
  for (const field of [{ version: 2 }, { version: 1, rows: [null] }, { version: 1, rows: [{ ...result(), correct: -1 }] }]) {
    state().importBackup({ ...sample, assessments: field })
    expect(state().recordAssessment(result())).toBe('unsupported')
    expect(state().recordAssessment(null)).toBe('unsupported')
    expect(saved().assessments).toEqual(field)
  }
})

it('does not evict results or save practice, during workouts, after a tab change, or for an account', () => {
  expect(state().recordAssessment({ ...result(), mode: 'practice' })).toBe('unsupported')
  expect(state().recordAssessment({ ...result(), trials: [210] })).toBe('unsupported')
  const rows = Array.from({ length: LIMIT }, (_, i) => ({ ...result(), id: String(i) }))
  state().replaceState({ ...state().S, assessments: { version: 1, rows } })
  expect(state().recordAssessment(result())).toBe('full')
  const before = saved()
  useStore.setState({ user: { id: 'account' } })
  expect(state().recordAssessment(null)).toBe('blocked')
  useStore.setState({ user: null, S: { ...before, active: { id: 'running' } } })
  expect(state().recordAssessment(null)).toBe('blocked')
  expect(state().S.active.id).toBe('running')
  useStore.setState({ S: before })
  localStorage.setItem('gym_state_wid', 'another-tab')
  expect(state().recordAssessment(null)).toBe('blocked')
  expect(saved()).toEqual(before)
})

it('omits guest summaries and their edit stamp from a later account push', async () => {
  state().recordAssessment(result())
  useStore.setState({ user: { id: 'test' } })
  await state().pushState()
  const sent = api.mock.calls.find(([path, opts]) => path === '/api/data' && opts.method === 'PUT')
  expect(JSON.parse(sent[1].body).state).toMatchObject(sample)
  expect(sent[1].body).not.toContain('assessments')
  expect(state().S.assessments.rows).toHaveLength(1)
})

it('fails a quota-limited write without mutating memory or disk and allows retry', () => {
  const r = result(), before = saved(), previous = state().S
  const storage = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError') })
  expect(state().recordAssessment(r)).toBe('storage')
  expect(state().S).toBe(previous)
  expect(saved()).toEqual(before)
  storage.mockRestore()
  expect(state().recordAssessment(r)).toBe('saved')
  expect(saved().assessments.rows).toEqual([r])
})

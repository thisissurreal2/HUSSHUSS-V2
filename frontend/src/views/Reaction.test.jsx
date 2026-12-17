// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Tools from './Tools.jsx'
import Reaction from './Reaction.jsx'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { TRIALS } from '../lib/assessment-history.js'

vi.mock('../lib/api.js', () => ({ api: vi.fn(async () => ({})) }))
globalThis.IS_REACT_ACT_ENVIRONMENT = true

let host, root
const label = text => [...host.querySelectorAll('button')].find(b => b.textContent === text)
const click = text => act(() => label(text).click())
const key = (side, repeat = false) => act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Arrow' + side, repeat })))
const touch = side => act(() => label(side).dispatchEvent(new PointerEvent('pointerdown',
  { bubbles: true, pointerType: 'touch', isPrimary: true, button: 0 })))
const advance = ms => act(() => vi.advanceTimersByTime(ms))
const cue = () => host.querySelector('.reaction-cue span')?.textContent
const saved = () => localStorage.getItem('gym_state_v1')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
  localStorage.clear()
  localStorage.setItem('gym_guest', '1')
  useStore.setState({ ready: true, user: null })
  useStore.getState().replaceState({ ...DEF, programme: { id: 'base', week: 1 } })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root.render(<MemoryRouter initialEntries={['/tools']}>
    <Routes><Route path="/tools" element={<Tools />} /><Route path="/tools/reaction" element={<Reaction />} /></Routes>
  </MemoryRouter>))
  act(() => host.querySelector('.lrow.tap').click())
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  useUI.setState({ timer: null })
  vi.useRealTimers()
  localStorage.clear()
})

function complete(respond) {
  click('Try one cue')
  respond('Right')
  expect(host.textContent).toContain('Try the left side')
  respond('Left')
  click('Start')
  for (let i = 0; i < TRIALS; i++) {
    for (let n = 0; n < 30 && !cue(); n++) advance(100)
    expect(cue()).toBeTruthy()
    advance(200)
    respond(cue() === '←' ? 'Left' : 'Right')
  }
  expect(host.textContent).toContain('12 of 12 correct')
}

it('runs an assessment from Tools, saves once, compares a repeat and returns to Tools', () => {
  complete(key)
  expect(host.textContent).toContain('No earlier assessment')
  const first = JSON.parse(saved())
  expect(first.assessments.rows).toHaveLength(1)
  expect(first.assessments.rows[0]).toMatchObject({ correct: TRIALS, invalid: 0, input: 'keyboard' })
  expect(first.programme).toEqual({ id: 'base', week: 1 })
  click('Try again')
  complete(key)
  expect(host.textContent).toContain('Previous')
  click('Done')
  expect(host.querySelector('#tools-pct')).toBeTruthy()
  expect(JSON.parse(saved()).assessments.rows).toHaveLength(2)
})

it('keeps a complete touch practice in memory', () => {
  const before = saved()
  click('Practice')
  complete(touch)
  expect(host.textContent).toContain('Touch')
  expect(saved()).toBe(before)
})

it('does not let the final touch click through a disappearing pad into the review buttons', () => {
  complete(touch)
  const retry = label('Try again')
  const clickAtFinger = () => retry.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
  act(() => { clickAtFinger() })
  expect(host.textContent).toContain('12 of 12 correct')
  act(() => {
    retry.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }))
    clickAtFinger()
  })
  expect(label('Try one cue')).toBeTruthy()
  expect(JSON.parse(saved()).assessments.rows).toHaveLength(1)
})

it('pauses on focus loss, ignores held keys, exits without a write and blocks concurrent timing', () => {
  const before = saved()
  click('Try one cue')
  key('Left')
  click('Start')
  key('Left', true)
  expect(host.textContent).toContain('Wait')
  act(() => window.dispatchEvent(new Event('blur')))
  expect(host.textContent).toContain('Paused')
  click('Resume')
  click('Pause')
  click('Exit')
  advance(5000)
  expect(saved()).toBe(before)
  act(() => useUI.setState({ timer: { ready: false, paused: false } }))
  expect(label('Try one cue')).toBeUndefined()
  const active = { id: 'existing' }
  act(() => {
    useUI.setState({ timer: null })
    useStore.setState({ S: { ...useStore.getState().S, active } })
  })
  expect(host.textContent).toContain('Finish your workout')
  expect(useStore.getState().S.active).toBe(active)
  expect(saved()).toBe(before)
})

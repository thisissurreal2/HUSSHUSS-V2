import { expect, it, vi } from 'vitest'
import { choiceBlock, plan, summarize } from './visual-choice.js'
import { assessments, previousAssessment, TRIALS } from './assessment-history.js'

function run() {
  let clock = 0, view
  const finish = vi.fn()
  const block = choiceBlock({ mode: 'assessment', input: 'keyboard', device: 'large',
    paint: v => { view = v }, finish, now: () => clock, random: () => 0 })
  block.resume()
  const advance = ms => {
    while (ms > 0) {
      const dt = Math.min(ms, 20)
      clock += dt
      ms -= dt
      block.frame()
    }
  }
  return { block, advance, view: () => view, finish, stall: () => { clock += 101 } }
}

it('balances physical sides and scores one response per trial from cue onset', () => {
  for (const random of [() => .2, () => .99, () => 0]) {
    expect(plan(random).filter(x => x === 'left')).toHaveLength(TRIALS / 2)
  }
  const { block, advance, view, finish } = run()
  block.respond('left', 'keyboard')
  block.respond('left', 'keyboard')
  advance(560 + 800)
  expect(view()).toMatchObject({ phase: 'cue', number: 2 })
  block.respond(view().side === 'left' ? 'right' : 'left', 'keyboard')
  advance(560 + 800 + 2000)
  expect(view().outcome).toBe('missed')
  for (let i = 0; i < 9; i++) {
    advance(560 + 800 + 100 + i * 20)
    block.respond(view().side, 'keyboard')
  }
  expect(finish).toHaveBeenCalledOnce()
  expect(finish.mock.calls[0][0]).toMatchObject({ correct: 9, early: 1, wrong: 1, missed: 1,
    invalid: 0, median: 180, iqr: 80, timing: 'approximate' })
})

it('repeats interrupted trials and rejects frame stalls and switched input', () => {
  const { block, advance, view, stall } = run()
  advance(800)
  const side = view().side
  stall()
  block.respond(side, 'keyboard')
  expect(view().phase).toBe('paused')
  block.resume()
  stall()
  block.frame()
  expect(view().phase).toBe('paused')
  block.resume()
  advance(800)
  block.respond(side, 'touch')
  expect(view().phase).toBe('paused')
  block.resume()
  advance(800)
  expect(view()).toMatchObject({ phase: 'cue', number: 1, side })
})

it('never invents a speed or spread and only compares a matching earlier assessment', () => {
  const result = summarize(Array(TRIALS).fill({ outcome: 'missed' }), 2, 'assessment', 'touch', 'compact')
  expect(result).toMatchObject({ median: null, iqr: null, timing: 'interrupted', missed: TRIALS })
  const older = { ...result, id: 'prior', at: '2023-01-02T00:00:00.000Z' }
  const rows = [result, { ...older, input: 'pen' }, { ...older, device: 'large' }, { ...older, version: 2 }, older]
  expect(previousAssessment(rows, result)).toBe(older)
  expect(assessments({ version: 1, rows: [result, result] })).toBeNull()
})

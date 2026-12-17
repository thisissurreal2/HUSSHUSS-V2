import { isoOf, uid } from './format.ts'
import { CHOICE, DEADLINE, TRIALS } from './assessment-history.js'

export const FRAME_LIMIT = 100
export const GAP = 550

export function plan(random = Math.random) {
  const sides = Array.from({ length: TRIALS }, (_, i) => i % 2 ? 'left' : 'right')
  for (let i = sides.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[sides[i], sides[j]] = [sides[j], sides[i]]
  }
  return sides
}

export function summarize(trials, invalid, mode, input, device, date = new Date()) {
  const times = trials.filter(t => t.outcome === 'correct').map(t => t.ms).sort((a, b) => a - b)
  const quantile = p => {
    const i = (times.length - 1) * p, lo = Math.floor(i)
    return times[lo] + (times[Math.ceil(i)] - times[lo]) * (i - lo)
  }
  const count = key => trials.filter(t => t.outcome === key).length
  return {
    ...CHOICE, id: uid(), at: date.toISOString(), day: isoOf(date), mode, input, device,
    correct: times.length, wrong: count('wrong'), early: count('early'), missed: count('missed'), invalid,
    median: times.length ? Math.round(quantile(.5)) : null,
    iqr: times.length >= 4 ? Math.round(quantile(.75) - quantile(.25)) : null,
    timing: invalid ? 'interrupted' : 'approximate',
  }
}

// The view supplies a monotonic clock and calls frame once per animation frame.
// Only transitions repaint. Raw timings and the planned sides die with the block.
export function choiceBlock({ mode, input, device, paint, finish, now = () => performance.now(), random = Math.random }) {
  const sides = plan(random), trials = []
  let phase = 'idle', last, start, delay, invalid = 0, restarts = 0
  function show(next, outcome) {
    phase = next
    paint({ phase, number: trials.length + (phase === 'gap' ? 0 : 1),
      side: phase === 'cue' ? sides[trials.length] : null, outcome })
  }
  function wait() {
    delay = 800 + Math.floor(random() * 1200)
    start = last = now()
    show('wait')
  }
  function resume() {
    if (phase !== 'idle' && phase !== 'paused' && phase !== 'gap') return
    restarts = 0
    wait()
  }
  function pause() {
    if (phase === 'paused' || phase === 'done') return
    if (phase === 'cue' || phase === 'wait') invalid++
    show('paused')
  }
  function record(outcome, ms) {
    trials.push({ outcome, ms, delay })
    if (trials.length === TRIALS) {
      phase = 'done'
      finish(summarize(trials, invalid, mode, input, device))
    } else {
      start = now()
      show('gap', outcome)
    }
  }
  function frame() {
    if (phase === 'paused' || phase === 'done') return
    const time = now()
    if (time - last > FRAME_LIMIT) {
      // No clock is running during feedback. Require a fresh frame before
      // starting the next wait, without interrupting an already scored trial.
      if (phase === 'gap') { last = time; return }
      // Before onset we can discard the entire wait without exposing a cue.
      // Bound retries on persistently slow devices. Never rescue a visible cue.
      if (phase === 'wait' && restarts < 2) {
        invalid++
        restarts++
        return wait()
      }
      return pause()
    }
    last = time
    if (phase === 'gap' && time - start >= GAP) resume()
    else if (phase === 'wait' && time - start >= delay) {
      show('cue')
      // paint commits synchronously in this frame, just before browser paint.
      start = now()
      if (start - last > FRAME_LIMIT) pause()
    } else if (phase === 'cue' && time - start >= DEADLINE) record('missed')
  }
  function respond(side, source) {
    if (phase !== 'cue' && phase !== 'wait') return
    const time = now()
    if (source !== input || time - last > FRAME_LIMIT) return pause()
    if (phase === 'wait') return record('early')
    if (time - start >= DEADLINE) return record('missed')
    record(side === sides[trials.length] ? 'correct' : 'wrong', time - start)
  }
  return { frame, respond, pause, resume, running: () => ['wait', 'cue', 'gap'].includes(phase) }
}

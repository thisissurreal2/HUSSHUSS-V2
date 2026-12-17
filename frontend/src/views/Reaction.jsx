import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { useCircuit } from '../store/useCircuit.js'
import { Button, Row, Section, Segmented } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import { confirmSheet } from '../sheets.jsx'
import { t } from '../lib/i18n.js'
import { fmtDate } from '../lib/format.ts'
import { DEMO } from '../lib/demo.js'
import { assessments, LIMIT, previousAssessment, TRIALS } from '../lib/assessment-history.js'
import { choiceBlock } from '../lib/visual-choice.js'
import './Reaction.css'

const deviceClass = () => Math.min(window.screen.width, window.screen.height) < 600 ? 'compact' : 'large'
const inputName = key => ({
  keyboard: t('Keyboard'), touch: t('Touch'), pen: t('Pen'), mouse: t('Mouse'), assistive: t('Button activation'),
})[key]
const accuracy = r => t('{0} of {1} correct', r.correct, TRIALS)
const speed = r => r.median == null ? t('No correct responses') : t('{0} ms', r.median)
const feedback = key => ({ correct: t('Correct'), wrong: t('Wrong side'), missed: t('Missed'), early: t('Too early') })[key]

function Pads({ respond }) {
  useEffect(() => {
    function key(e) {
      if (e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      if (!e.repeat) respond(e.key === 'ArrowLeft' ? 'left' : 'right', 'keyboard')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [respond])
  // Physical sides stay fixed in RTL. Synthetic clicks support switch access
  // without counting the browser click following a pointerdown twice.
  return <div className="reaction-pads" dir="ltr">
    {['left', 'right'].map(side => <Button key={side} variant="tinted"
      onPointerDown={e => {
        if (e.button === 0 && e.isPrimary !== false) respond(side, e.pointerType || 'mouse')
      }}
      onClick={e => { if (e.detail === 0) respond(side, 'assistive') }}>
      {side === 'left' ? t('Left') : t('Right')}
    </Button>)}
  </div>
}

function Cue({ side, children }) {
  return <div className="reaction-cue" role="status" aria-atomic="true">
    {side ? <><span dir="ltr" aria-hidden="true">{side === 'left' ? '←' : '→'}</span>
      {side === 'left' ? t('Left') : t('Right')}</> : children}
  </div>
}

function Block({ mode, input, finish, exit }) {
  const [view, setView] = useState({ phase: 'wait', number: 1 })
  const ref = useRef(null)
  useEffect(() => {
    const block = choiceBlock({ mode, input, device: deviceClass(), finish,
      paint: v => v.phase === 'cue' ? flushSync(() => setView(v)) : setView(v) })
    let frame
    function tick() {
      if (document.hidden) block.pause()
      else block.frame()
      if (block.running()) frame = requestAnimationFrame(tick)
    }
    function resume() {
      cancelAnimationFrame(frame)
      block.resume()
      frame = requestAnimationFrame(tick)
    }
    const visibility = () => { if (document.hidden) block.pause() }
    ref.current = { ...block, resume }
    window.addEventListener('blur', block.pause)
    document.addEventListener('visibilitychange', visibility)
    resume()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('blur', block.pause)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [mode, input, finish])

  return <>
    <div className="small dim">{t('Trial {0} of {1}', view.number, TRIALS)} · {inputName(input)}</div>
    {view.phase === 'paused' ? <>
      <Cue>{t('Paused')}</Cue>
      <p>{t('Interrupted trials are repeated. Keep this screen open and use the same controls.')}</p>
      <Button variant="primary" onClick={() => ref.current.resume()}>{t('Resume')}</Button>
    </> : <>
      <Cue side={view.side}>{view.phase === 'gap' ? feedback(view.outcome) : t('Wait…')}</Cue>
      <Pads respond={(side, source) => ref.current.respond(side, source)} />
      <Button onClick={() => ref.current.pause()}>{t('Pause')}</Button>
    </>}
    <Button onClick={exit}>{t('Exit')}</Button>
  </>
}

function Review({ result, rows, retry, done }) {
  const prev = result.mode === 'assessment' && previousAssessment(rows, result)
  return <>
    <div className="tools-result" role="status">
      <span className="small dim">{t('Median correct response')}</span>
      <strong className="tools-big">{speed(result)}</strong>
      <strong>{accuracy(result)} · {Math.round(100 * result.correct / TRIALS)}%</strong>
    </div>
    <div className="small">
      {t('{0} early · {1} wrong · {2} missed', result.early, result.wrong, result.missed)}<br />
      {t('{0} interrupted trials excluded', result.invalid)}<br />
      {result.iqr == null ? t('Spread needs four correct responses.') : t('Interquartile range · {0} ms', result.iqr)}
    </div>
    {result.mode === 'assessment' && <div className="small">
      {prev ? <><strong>{t('Previous')} · {fmtDate(prev.day, false, true)}</strong><br />
        {speed(prev)} · {accuracy(prev)}</> : t('No earlier assessment with this input and screen class.')}
    </div>}
    <div className="small dim">{inputName(result.input)} · {t('Approximate timing. Compare on the same device.')}</div>
    <Button variant="primary" onClick={retry}>{t('Try again')}</Button>
    <Button onClick={done}>{t('Done')}</Button>
  </>
}

export default function Reaction() {
  const nav = useNavigate()
  const active = useStore(s => !!s.S.active)
  const timed = useUI(u => !!(u.timer && !u.timer.ready && !u.timer.paused) || !!(u.work && !u.work.paused))
  const circuit = useCircuit(c => !!c.run && !c.run.ended)
  const field = useStore(s => s.S.assessments)
  const guest = useStore(s => !DEMO && s.ready && !s.user && !s.tourSandbox && s.isGuest())
  const blocked = active || timed || circuit
  const history = assessments(field)
  const rows = guest && history || []
  const canSave = guest && history && rows.length < LIMIT
  const [mode, setMode] = useState(canSave ? 'assessment' : 'practice')
  const [step, setStep] = useState('setup')
  const [input, setInput] = useState(null)
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('')
  // A response is recorded on pointerdown. On touch screens the compatibility
  // click may land on a new control (Start, Resume, Try again) where the pad
  // just disappeared. Only consume the rest of the same physical gesture.
  const padDown = useRef(false)
  const captureDown = e => { padDown.current = !!e.target.closest('.reaction-pads') }
  const captureClick = e => {
    if (padDown.current && e.detail > 0) {
      e.preventDefault()
      e.stopPropagation()
    }
    padDown.current = false
  }
  const done = () => nav('/tools')
  const reset = () => { setResult(null); setStatus(''); setInput(null); setStep('setup') }
  const save = useCallback(r => setStatus(useStore.getState().recordAssessment(r)), [])
  const finish = useCallback(r => {
    setResult(r)
    setStep('review')
    if (r.mode === 'assessment') save(r)
  }, [save])
  useEffect(() => {
    if (blocked || !guest && mode === 'assessment') {
      reset()
      if (!guest) setMode('practice')
    }
  }, [blocked, guest, mode])
  const clear = () => confirmSheet({
    title: t('Clear reaction history?'), message: t('Removes all reaction results from this profile. Workouts stay unchanged.'),
    confirmText: t('Clear history'), danger: true, onConfirm: () => save(null),
  })
  return <>
    <div className="hdr">
      <button className="iconbtn" data-back="/tools" onClick={done} aria-label={t('Tools')}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>{t('Reaction')}</h1>
        <div className="sub">{t('Visual choice')} · {step === 'setup' ? t('Prototype') : mode === 'practice' ? t('Practice') : t('Assessment')}</div>
      </div>
    </div>
    <section className="card tools-card reaction-block" onPointerDownCapture={captureDown} onClickCapture={captureClick}>
      {blocked ? <div role="status">{t('Finish your workout or timer before starting reaction trials.')}</div> : <>
        {step === 'setup' && <>
          {canSave ? <Segmented of={t('Mode')} value={mode} onChange={setMode}
            options={[{ value: 'assessment', label: t('Assessment') }, { value: 'practice', label: t('Practice') }]} />
            : <strong>{t('Practice')}</strong>}
          <div>{t('Match each arrow with the left or right button or arrow key. Wait for the cue.')}</div>
          <div className="small dim">{t('{0} trials after one unscored cue.', TRIALS)}{' '}
            {canSave && mode === 'assessment' ? t('The summary is saved to this guest profile and included in backups.') : t('Practice is never saved.')}
          </div>
          {guest && !history && <div role="alert">{t('This assessment history cannot be read. It will stay unchanged.')}</div>}
          {rows.length >= LIMIT && <div>{t('History full. Back up and clear results to save new assessments.')}</div>}
          <Button variant="primary" onClick={() => { if (!canSave) setMode('practice'); setStep('sample') }}>{t('Try one cue')}</Button>
        </>}
        {step === 'sample' && <>
          <div className="small dim">{t('Unscored cue')}</div>
          <Cue side="left" />
          <Pads respond={(side, source) => {
            if (side === 'left') { setInput(source); setStep('ready') }
            else setInput('wrong')
          }} />
          {input === 'wrong' && <div role="status">{t('Try the left side.')}</div>}
        </>}
        {step === 'ready' && <>
          <strong>{t('Correct')} · {inputName(input)}</strong>
          <div>{t('Use the same controls for all {0} trials.', TRIALS)}</div>
          <Button variant="primary" onClick={() => setStep('run')}>{t('Start')}</Button>
          <Button onClick={reset}>{t('Cancel')}</Button>
        </>}
        {step === 'run' && <Block mode={mode} input={input} finish={finish} exit={reset} />}
        {status && status !== 'saved' && <div role="alert">
          {t('Could not save this change. Check device storage and other open tabs.')}
          {result && <Button onClick={() => save(result)}>{t('Retry save')}</Button>}
        </div>}
        {step === 'review' && <Review result={result} rows={rows} done={done} retry={reset} />}
      </>}
    </section>
    {!blocked && step === 'setup' && rows.length > 0 && <Section title={t('Recent assessments')}>
      {rows.slice(0, 5).map(r => <Row key={r.id} title={fmtDate(r.day, false, true)}
        subtitle={inputName(r.input) + ' · ' + accuracy(r)} value={speed(r)} />)}
      <Row icon="trash" danger title={t('Clear history')} onClick={clear} />
    </Section>}
  </>
}

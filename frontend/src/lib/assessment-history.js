// Optional guest profile field. Older backups have no collection. An unreadable
// collection stays intact for export, but this client must not edit it.
export const LIMIT = 100
export const CHOICE = { category: 'reaction', protocol: 'visual-choice', version: 1, difficulty: 'fixed' }
export const TRIALS = 12
export const DEADLINE = 2000

const count = n => Number.isSafeInteger(n) && n >= 0
const fields = new Set([...Object.keys(CHOICE), 'mode', 'id', 'at', 'day', 'input', 'device',
  'correct', 'wrong', 'early', 'missed', 'invalid', 'median', 'iqr', 'timing'])
function valid(r) {
  if (!r || !Object.keys(CHOICE).every(k => r[k] === CHOICE[k]) || r.mode !== 'assessment') return false
  if (Object.keys(r).some(key => !fields.has(key))) return false
  const { id, at, day, input, device, correct, wrong, early, missed, invalid, median, iqr } = r
  const ms = n => count(n) && n <= DEADLINE
  return typeof id === 'string' && /^[\w-]{1,80}$/.test(id)
    && typeof at === 'string' && Number.isFinite(Date.parse(at)) && new Date(at).toISOString() === at
    && typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day))
    && new Date(day).toISOString().slice(0, 10) === day
    && ['touch', 'mouse', 'pen', 'keyboard', 'assistive'].includes(input)
    && ['compact', 'large'].includes(device)
    && [correct, wrong, early, missed, invalid].every(count) && correct + wrong + early + missed === TRIALS
    && (correct ? ms(median) : median === null) && (correct >= 4 ? ms(iqr) : iqr === null)
    && r.timing === (invalid ? 'interrupted' : 'approximate')
}

export function assessments(field) {
  if (field === undefined) return []
  if (field?.version !== 1 || !Array.isArray(field.rows) || field.rows.length > LIMIT || !field.rows.every(valid)) return null
  if (Object.keys(field).some(k => k !== 'version' && k !== 'rows')) return null
  return new Set(field.rows.map(r => r.id)).size === field.rows.length ? field.rows : null
}

// A deliberate device backup merge is additive. Regular tab writes use the
// profile's field edit stamp instead, so that clearing history survives reload.
export function mergeAssessments(backup, current) {
  if (backup === undefined) return current
  if (current === undefined) return backup
  const a = assessments(backup), b = assessments(current)
  if (!a || !b) return null
  const rows = [...new Map([...b, ...a].map(r => [r.id, r])).values()]
  if (rows.length > LIMIT) return null
  return { ...backup, rows: rows.sort((x, y) => y.at.localeCompare(x.at)) }
}

export function previousAssessment(rows, result) {
  return rows.find(r => r.id !== result.id && r.input === result.input && r.device === result.device
    && r.protocol === result.protocol && r.version === result.version && r.at <= result.at)
}

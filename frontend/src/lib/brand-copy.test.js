import { describe, expect, it } from 'vitest'
import { brandCopy } from './i18n-core.js'

describe('brandCopy', () => {
  it('rebrands app copy while leaving a following data path intact', () => {
    expect(brandCopy('openGym cannot write to Documents/openGym.')).toBe('HUSSHUSS cannot write to Documents/openGym.')
  })

  it('leaves copy without the upstream app name untouched', () => {
    expect(brandCopy('Licensed exercise media')).toBe('Licensed exercise media')
  })
})

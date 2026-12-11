import { describe, expect, it } from 'vitest'
import { durationLabel, isUntimed } from './timing'

describe('shared session timing policy', () => {
  it('only explicit mock mode is untimed, independent of legacy duration', () => {
    for (const duration of [10, 90, 300]) {
      expect(isUntimed({ projectMode: 'mock' })).toBe(true)
      expect(durationLabel({ projectMode: 'mock' }, duration)).toBe('No time limit')
      expect(durationLabel({ projectMode: 'mock' }, duration, 'mins')).toBe('No time limit')
    }
  })

  it.each([undefined, 'exam'] as const)('preserves timed labels for %s mode', (projectMode) => {
    expect(isUntimed({ projectMode })).toBe(false)
    expect(durationLabel({ projectMode }, 90)).toBe('90 min')
    expect(durationLabel({ projectMode }, 90, 'mins')).toBe('90 mins')
  })
})

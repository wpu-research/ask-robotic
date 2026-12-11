import { describe, expect, it, vi } from 'vitest'
import { acknowledgeWork, AttemptClock, cleanWork, isDirty, STATUS_INTERVAL_MS } from './attempt-clock'
import type { AttemptStatus } from './service'

const status = (patch: Partial<AttemptStatus> = {}): AttemptStatus => ({
  attemptId: 'student', serverNow: '2026-11-11T12:00:00.000Z', deadlineAt: '2026-11-11T12:01:00.000Z',
  submitted: false, submittedAt: null, reopenVersion: 0, writeVersion: 0, untimed: false, ...patch,
})

describe('attempt clock and request coordination', () => {
  it('never counts down or auto-submits untimed work across wall-clock and monotonic year jumps', () => {
    let mono = 0
    const c = new AttemptClock(() => mono)
    c.accept(status({ untimed: true, deadlineAt: '2000-01-01T00:00:00.000Z' }), 0)
    const wall = vi.spyOn(Date, 'now')
    try {
      for (const year of [1990, 2030, 2099]) {
        wall.mockReturnValue(Date.UTC(year, 0, 1))
        mono += 365 * 24 * 3600_000
        expect(c.remainingMs()).toBe(Infinity)
        expect(c.shouldSubmit()).toBe(false)
        expect(c.begin('automatic')).toBeNull()
      }
      const save = c.begin('save')!
      expect(save).not.toBeNull()
      c.finish(save)
      expect(c.begin('manual')).not.toBeNull()
    } finally { wall.mockRestore() }
  })

  it('drops queued automatic work when the authoritative response declares an existing attempt untimed', () => {
    const c = new AttemptClock(() => 0)
    c.accept(status({ deadlineAt: status().serverNow }), 0)
    const poll = c.begin('status')!
    expect(c.shouldSubmit()).toBe(true)
    c.begin('automatic'); c.begin('save'); c.begin('status')
    c.accept(status({ untimed: true, serverNow: '2035-01-01T00:00:00.000Z' }), poll)
    c.finish(poll)
    expect(c.nextPending(false)).toBe('save')
    expect(c.nextPending(false)).toBe('status')
    expect(c.nextPending(false)).toBeNull()
    expect(c.shouldSubmit()).toBe(false)
  })

  it('retains teacher submission/reopening for untimed work and rejects older timed responses', () => {
    const c = new AttemptClock(() => 0)
    c.accept(status({ untimed: true, submitted: true }), 2)
    expect(c.status?.submitted).toBe(true)
    expect(c.shouldSubmit()).toBe(false)
    expect(c.accept(status(), 1)).toBe(false)
    c.accept(status({ untimed: true, reopenVersion: 1 }), 3)
    expect(c.status?.submitted).toBe(false)
    expect(c.remainingMs()).toBe(Infinity)
    expect(c.begin('manual')).not.toBeNull()
  })

  it.each([undefined, null, 'true', 1])('rejects missing or malformed untimed status (%s)', (untimed) => {
    const c = new AttemptClock(() => 0)
    expect(c.accept({ ...status(), untimed } as unknown as AttemptStatus, 1)).toBe(false)
  })

  it('ignores browser wall-clock skew in either direction', () => {
    let mono = 0
    const c = new AttemptClock(() => mono)
    c.accept(status(), 1)
    const wall = vi.spyOn(Date, 'now')
    for (const skew of [100 * 3600_000, -100 * 3600_000]) {
      wall.mockReturnValue(skew)
      mono += 10_000
      expect(c.remainingMs()).toBe(60_000 - mono)
    }
    wall.mockRestore()
  })

  it('updates a stale deadline without authorizing early submission', () => {
    let mono = 0
    const c = new AttemptClock(() => mono)
    c.accept(status(), 1)
    mono = 60_000
    expect(c.shouldSubmit()).toBe(true)
    const ticket = c.begin('automatic')!
    c.accept(status({ serverNow: '2026-11-11T12:01:00.000Z', deadlineAt: '2026-11-11T12:11:00.000Z' }), ticket)
    c.finish(ticket)
    expect(c.remainingMs()).toBe(600_000)
    expect(c.shouldSubmit()).toBe(false)
  })

  it('never overlaps reads, saves, automatic or manual submissions', () => {
    const c = new AttemptClock()
    const first = c.begin('save')!
    for (const kind of ['status', 'save', 'manual', 'automatic', 'view'] as const) expect(c.begin(kind)).toBeNull()
    c.finish(first + 1)
    expect(c.begin('status')).toBeNull()
    c.finish(first)
    expect(c.begin('status')).not.toBeNull()
  })

  it('coalesces timer collisions so five-second status reads cannot starve ten-second autosaves', () => {
    const c = new AttemptClock()
    const status = c.begin('status')!
    expect(c.begin('save')).toBeNull()
    expect(c.begin('save')).toBeNull()
    c.finish(status)
    expect(c.nextPending(false)).toBe('save')
    expect(c.nextPending(false)).toBeNull()
    expect(c.begin('save')).not.toBeNull()
  })

  it('waits for a pending save before manual submission and drops writes on teacher submission', () => {
    const c = new AttemptClock()
    const saving = c.begin('save')!
    expect(c.begin('manual')).toBeNull()
    expect(c.begin('status')).toBeNull()
    c.finish(saving)
    expect(c.nextPending(false)).toBe('manual')
    expect(c.nextPending(false)).toBe('status')
    const polling = c.begin('status')!
    c.begin('manual'); c.begin('save')
    c.finish(polling)
    expect(c.nextPending(true)).toBeNull()
  })

  it('prioritizes dirty saves over repeated polls on a slow connection', () => {
    const c = new AttemptClock(() => 0)
    const polling = c.begin('status')!
    c.begin('status')
    c.begin('save')
    c.finish(polling)
    expect(c.nextPending(false)).toBe('save')
    expect(c.nextPending(false)).toBe('status')
  })

  it('queues expiry behind the active request, ahead of autosaves and status reads', () => {
    let mono = 0
    const c = new AttemptClock(() => mono)
    c.accept(status(), 0)
    const polling = c.begin('status')!
    mono = 60_000
    expect(c.begin('automatic')).toBeNull()
    c.begin('save'); c.begin('status')
    c.finish(polling)
    expect(c.nextPending(false)).toBe('automatic')
    const submitting = c.begin('automatic')
    expect(submitting).not.toBeNull()
    c.finish(submitting!)
    expect(c.nextPending(true)).toBe('status')
    expect(c.nextPending(true)).toBeNull()
  })

  it('rechecks queued expiry after an extension instead of sending a stale submission', () => {
    let mono = 0
    const c = new AttemptClock(() => mono)
    c.accept(status(), 0)
    const polling = c.begin('status')!
    mono = 60_000
    c.begin('automatic'); c.begin('save')
    c.accept(status({ serverNow: '2026-11-11T12:01:00.000Z', deadlineAt: '2026-11-11T12:11:00.000Z' }), polling)
    c.finish(polling)
    expect(c.nextPending(false)).toBe('save')
    expect(c.shouldSubmit()).toBe(false)
  })

  it('makes save and expiry progress with repeated six-second status round trips', () => {
    let mono = 0
    const c = new AttemptClock(() => mono)
    const epoch = Date.parse(status().serverNow)
    c.accept(status(), 0)
    type Kind = Parameters<AttemptClock['begin']>[0]
    let active: { kind: Kind; ticket: number; until: number } | null = null
    let saved = 0, submitted = false, automatic = 0
    const start = (kind: Kind) => {
      const ticket = c.begin(kind)
      if (ticket !== null) active = { kind, ticket, until: mono + 6000 }
    }
    start('status')
    for (mono = 1000; mono <= 150_000 && !submitted; mono += 1000) {
      const completed = active as { kind: Kind; ticket: number; until: number } | null
      if (completed && mono >= completed.until) {
        if (completed.kind === 'save') saved++
        if (completed.kind === 'automatic') { automatic++; submitted = true }
        c.accept(status({ serverNow: new Date(epoch + mono).toISOString(), submitted }), completed.ticket)
        c.finish(completed.ticket)
        active = null
        const next = c.nextPending(submitted)
        if (next) start(next)
      }
      if (mono % 5000 === 0) start('status')
      if (mono % 10000 === 0) start('save')
      if (c.shouldSubmit()) start('automatic')
    }
    expect(saved).toBeGreaterThan(0)
    expect(automatic).toBe(1)
    expect(mono).toBeLessThan(90_000)
  })

  it('bounds automatic retries after network failure, even with rapid ticks', () => {
    let mono = 0
    const c = new AttemptClock(() => mono)
    c.accept(status({ deadlineAt: status().serverNow }), 0)
    const first = c.begin('automatic')!
    c.finish(first) // failed request: no status to accept
    for (mono = 1; mono < STATUS_INTERVAL_MS; mono++) expect(c.begin('automatic')).toBeNull()
    expect(c.begin('automatic')).not.toBeNull()
  })

  it('ignores delayed/out-of-order responses and other attempts', () => {
    const c = new AttemptClock(() => 0)
    c.accept(status({ deadlineAt: '2026-11-11T12:20:00.000Z' }), 3)
    expect(c.accept(status({ submitted: true }), 2)).toBe(false)
    expect(c.accept(status({ attemptId: 'another' }), 4)).toBe(false)
    expect(c.remainingMs()).toBe(20 * 60_000)
    expect(c.status?.submitted).toBe(false)
  })

  it('recognizes teacher submission and reopening without assuming open from HTTP alone', () => {
    const c = new AttemptClock(() => 0)
    c.accept(status({ submitted: true }), 1)
    expect(c.shouldSubmit()).toBe(false)
    c.accept(status({ deadlineAt: '2026-11-11T12:30:00.000Z' }), 2)
    expect(c.status?.submitted).toBe(false)
    expect(c.remainingMs()).toBe(30 * 60_000)
  })

  it('does not lose edits or flags made while a save is pending', () => {
    const work = { ...cleanWork(), lab: 1, answers: 1, blur: 2, pastes: 1 }
    const sent = { ...work }
    work.lab++; work.answers++; work.blur++; work.pastes++
    acknowledgeWork(work, sent)
    expect(isDirty(work)).toBe(true)
    expect(work).toMatchObject({ savedLab: 1, savedAnswers: 1, lab: 2, answers: 2, blur: 1, pastes: 1 })
    acknowledgeWork(work, { ...work })
    expect(isDirty(work)).toBe(false)
  })

  it('status updates and failed requests do not acknowledge work', () => {
    const work = { ...cleanWork(), lab: 2, answers: 3 }
    const c = new AttemptClock(() => 0)
    c.accept(status(), 1)
    const id = c.begin('save')!
    c.finish(id)
    c.accept(status({ deadlineAt: '2026-11-11T12:30:00.000Z' }), 2)
    expect(work).toMatchObject({ lab: 2, answers: 3, savedLab: 0, savedAnswers: 0 })
    expect(isDirty(work)).toBe(true)
  })
})

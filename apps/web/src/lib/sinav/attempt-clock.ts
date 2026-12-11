import type { AttemptStatus } from './service'

export const STATUS_INTERVAL_MS = 5_000
export type AttemptRequest = 'view' | 'status' | 'save' | 'manual' | 'automatic'

/** One request lane for reads AND writes. Browser wall-clock time is never consulted. */
export class AttemptClock {
  status: AttemptStatus | null = null
  private anchor = 0
  private serverTime = 0
  private sequence = 0
  private accepted = 0
  private active: number | null = null
  private pending = new Set<AttemptRequest>()
  private retryAfter = 0

  constructor(private monotonicNow: () => number = () => performance.now()) {}

  begin(kind: AttemptRequest): number | null {
    if (this.active !== null) {
      // Coalesce background work instead of losing autosaves aligned with a status timer.
      if (kind !== 'view') this.pending.add(kind)
      return null
    }
    if (kind === 'automatic' && !this.shouldSubmit()) return null
    if (kind === 'automatic') this.retryAfter = this.monotonicNow() + STATUS_INTERVAL_MS
    this.pending.delete(kind)
    return this.active = ++this.sequence
  }

  finish(id: number) { if (this.active === id) this.active = null }

  nextPending(submitted: boolean): AttemptRequest | null {
    if (submitted) { this.pending.delete('manual'); this.pending.delete('automatic'); this.pending.delete('save') }
    // Reads must not starve writes when round trips exceed the polling interval.
    for (const kind of ['manual', 'automatic', 'save', 'status'] as const) {
      if (!this.pending.delete(kind)) continue
      // A status response may have extended the deadline or a retry may be cooling down.
      if (kind === 'automatic' && !this.shouldSubmit()) continue
      return kind
    }
    return null
  }

  accept(status: AttemptStatus, requestId: number): boolean {
    if (requestId < this.accepted || (this.status && status.attemptId !== this.status.attemptId)) return false
    if (typeof status.untimed !== 'boolean') return false
    const server = Date.parse(status.serverNow), deadline = Date.parse(status.deadlineAt)
    if (!Number.isFinite(server) || !Number.isFinite(deadline)) return false
    this.accepted = requestId
    this.status = status
    // Anchor at receipt, conservatively ignoring transport time. The server still authorizes expiry.
    this.anchor = this.monotonicNow()
    this.serverTime = server
    return true
  }

  remainingMs() {
    return this.status && !this.status.untimed ? Date.parse(this.status.deadlineAt) - (this.serverTime + Math.max(0, this.monotonicNow() - this.anchor)) : Infinity
  }

  shouldSubmit() {
    return !!this.status && !this.status.untimed && !this.status.submitted && this.remainingMs() <= 0 && this.monotonicNow() >= this.retryAfter
  }
}

export type WorkRevision = { lab: number; answers: number; savedLab: number; savedAnswers: number; blur: number; pastes: number }
export const cleanWork = (): WorkRevision => ({ lab: 0, answers: 0, savedLab: 0, savedAnswers: 0, blur: 0, pastes: 0 })
export const isDirty = (w: WorkRevision) => w.lab !== w.savedLab || w.answers !== w.savedAnswers || !!w.blur || !!w.pastes

/** Acknowledge only the sent snapshot, not edits/events made while the request was pending. */
export function acknowledgeWork(w: WorkRevision, sent: WorkRevision) {
  w.savedLab = sent.lab
  w.savedAnswers = sent.answers
  w.blur = Math.max(0, w.blur - sent.blur)
  w.pastes = Math.max(0, w.pastes - sent.pastes)
}

---
title: Untimed MOCK practice
type: feature
created: 2026-11-11
status: in-review
baseline_commit: dec1cfac7e74b7dc8b02896f7b35245b5fe6a709
context:
  - docs/sinav/MOCK.md
  - docs/sinav/README.md
---

# Untimed MOCK practice

<frozen-after-approval reason="User explicitly requests removing the practice time limit without more questions">

## Intent

**Problem:** MOCK01 currently has a 90-minute participant deadline. Students should
be able to join the open practice session whenever they want, leave, and resume
their saved work without being automatically submitted when that time passes.

**Approach:** Make explicit `projectMode: "mock"` sessions untimed, including the
existing open MOCK01 and its unsubmitted attempts. Enforce the policy on the server
and propagate it through compact status polling, saves, the browser clock, teacher
views and PDF labels. Real exams retain exactly their existing timing rules.

## Boundaries & Constraints

**Always:** Use stored session configuration, never the title, access code, browser
time or a student-provided flag to select untimed behavior. Retain per-student
identity, isolated work, authenticated saves, write-version/deadline concurrency
guards, manual submission, grading and instructor-controlled closing. Keep the
single practice task separate from the unchanged p01–p25 pool. Preserve the
existing database schema: stored deadline timestamps remain concurrency identifiers
but are not time limits for mock sessions.

**Ask First:** Resetting submitted work, changing real exam timing/status or
weakening device ownership is outside this request and will not be done.

**Never:** Simulate unlimited duration by adding a large number of minutes,
silently erase answers, bulk reopen attempts, expose solutions/tokens or remove
real exam timeout protections. No additional MOCK session is necessary.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected behavior | Error handling |
| --- | --- | --- | --- |
| Existing practice | Mock attempt with old expired deadline | Saves accepted; no auto-submit | Normal payload validation |
| Old browser | Automatic submit after old mock deadline | No submission or grading transition | Return current untimed status |
| Manual submission | Unsubmitted mock, old deadline | Current work saved and submitted once | Duplicate submission idempotent |
| Resume | Same browser/token after a long break | Same attempt and saved work | Existing ownership checks |
| Real exam | Missing/explicit exam mode, expired deadline | Original expiry and grace behavior | Existing time-up response |
| Forged request | Student sends untimed flag for real exam | Stored session policy wins | Do not trust input policy |
| Stale save | Old write version or reopened deadline | Cannot overwrite newer work | Return current status |
| Explicit closure | Instructor closes mock | Existing submit-all/closed behavior | No later new joins |
| Already submitted | Any prior submission | Do not reopen automatically | Existing submitted state retained |

</frozen-after-approval>

## Code Map

- `apps/web/src/lib/sinav/timing.ts`: shared browser-safe timing policy.
- `apps/web/src/lib/sinav/service.ts`: authoritative mutation/status and join policy.
- `apps/web/src/lib/sinav/http.ts`: practice cookie lifetime, normal cookie unchanged.
- `apps/web/src/app/api/sinav/{route.ts,durum/route.ts}`: expose status/renew practice cookie.
- `apps/web/src/lib/sinav/attempt-clock.ts`: skip countdown/automatic request for untimed status.
- `apps/web/src/components/sinav/{exam-room,exam-join,exam-admin}.tsx`: clear no-time-limit labels.
- `apps/web/src/lib/sinav/pdf.ts`: correct duration label in practice exports.

## Tasks & Acceptance

**Execution:**
- [ ] Add shared explicit-mode timing policy and status field; enforce it under
  the existing attempt lock for save/manual/automatic requests.
- [ ] Keep mock authentication usable beyond the current one-day cookie window:
  one-year same-browser ownership cookie, renewed on authenticated practice view/status.
  Only explicit joins may write the shared active-exam cookie. Background renewal
  uses a separate per-attempt mock resume cookie, so a late poll cannot overwrite a
  subsequent real-exam login. Explicit mock rejoin can use a retained token only
  when its hash matches that exact existing attempt; real exams never use it.
  Do not bypass cookie/device ownership checks or alter real exam cookie lifetime.
- [ ] Update browser clock and UI/export copy without remounting the editor on
  status polls; hide irrelevant time-extension control for active untimed attempts.
- [ ] Add service/API/clock tests for expired mocks, stale automatic requests,
  manual submissions, cookie renewal, resuming and unchanged real exam expiration.
- [ ] Run exam regressions, TypeScript, production build and independent review.
- [ ] Deploy tested commit from clean archive. Verify existing MOCK01 stays open,
  no new session is created, and only disposable QA attempts are touched in smoke tests.
- [ ] Record release and evidence in MOCK.md and README.md.

**Acceptance Criteria:**
- Given an unsubmitted mock whose stored deadline is in the past, when the student
  saves or reloads, then their work persists and the UI shows “No time limit”.
- Given a queued or old-browser automatic request, when it reaches the server for
  a mock, then it cannot finalize or enqueue grading even years after the deadline.
- Given a normal exam, when the exact grace boundary passes, then its existing
  expiry, saving, submission and grading protections remain intact.
- Given an existing valid practice cookie, when the participant loads the view or
  polls status, then the same token is renewed without changing other attempts.
- Given a submitted attempt, when the policy changes, then submission and saved
  answers are preserved; manual submission remains final.

## Design Notes

Retaining the non-null deadline avoids a database migration and preserves
submission identities used by stale grading protections. It is a version marker
for mocks, not an actual deadline; a separate server-derived `untimed` status flag
makes this distinction explicit. The open session has no scheduled closing job.
Long-lived cookies support later visits but deleting cookies/changing browsers
still requires the instructor's existing re-login mechanism.
The primary cookie selects the active attempt and is written only by explicit
login. Per-attempt mock resume cookies retain ownership without selecting an
active attempt; if the primary cookie expires, the student can re-enter MOCK01
and their own identity in the join form. GET/status never switch attempts.

## Spec Change Log

- User changes the former 90-minute MOCK requirement to unlimited practice.
  The previous spec remains historical; this spec supersedes only its timing rule.
- Independent review found that background renewal of the shared active cookie
  could overwrite a newer real-exam login. Isolate practice resume cookies per
  attempt and retain explicit primary-cookie selection. KEEP all timing/CAS
  guards, expiry tests, real exam cookie lifetime and ownership validation.

## Verification

- `rtk proxy pnpm exec vitest run src/lib/sinav src/app/api/sinav` in `apps/web`.
- `rtk proxy pnpm exec tsc --noEmit` and `rtk proxy pnpm exec next build`.
- Live: exact deployment identity, no-store/401 checks, “No time limit” browser
  display, saved-work resume and old-deadline save/automatic-request smoke checks
  on disposable QA identities only. Real participant records are not modified.

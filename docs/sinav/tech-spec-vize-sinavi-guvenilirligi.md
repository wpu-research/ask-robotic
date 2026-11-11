---
title: 'Vize sınavı: güvenilir süre ve değerlendirme'
type: 'bugfix'
created: '2026-11-11'
status: 'done'
baseline_commit: 'dbe2daa7b9903e63b0a66ebc153b529ecda2f20c'
context:
  - 'docs/sinav/README.md'
  - 'docs/derleme-servisi.md'
---

# Vize sınavı: güvenilir süre ve değerlendirme

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Stale deadlines or inaccurate browser clocks can submit exams early. Four grading checks reject equivalent code, deducting ten points each.

**Approach:** Make automatic submission server-authoritative, synchronize status without replacing student work, and correct the four predicates with regression tests.

## Boundaries & Constraints

**Always:** Preserve project IDs, task descriptions, point allocations, assignments, answers, manual grading, and independent circuit/code/behavior scoring. Retain the 90-second transport grace period. Student status responses must contain no solutions or grading internals. Keep the 25 reference solutions at 100 points.

**Ask First:** Changing project difficulty, allowed project pools, historical grades, examination dates, production configuration, or publishing a deployment.

**Never:** Reassign students, operate real exams, bulk-regrade, loosen compiler security, or claim complete C++ semantic analysis.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected behavior | Error handling |
|---|---|---|---|
| Extension | Teacher adds time while student edits | Countdown updates within the next five-second status cycle; editor and dirty work remain intact | Retry failed status reads without resetting work |
| Stale expiry | Browser thinks time expired but server deadline was extended | Automatic submission leaves attempt open and returns current status | Enforce deadline during the database transition, not only before an await |
| Clock skew | Browser clock is ahead or behind | Remaining time follows server time and elapsed monotonic time | Never trust browser time to authorize submission |
| Submission | Deadline really expires or student confirms manually | Save permitted latest work, submit once, enqueue grading only after a successful state transition | Prevent overlapping requests; preserve retryable work |
| Teacher action | Teacher submits or reopens an attempt through extension | Student sees authoritative status without reload; reopened editor uses saved work | Ignore stale/out-of-order status responses |
| Equivalent code | Supported whitespace, parentheses, qualifier order, or constant pin alias | Targeted requirement retains its original credit | Ambiguous constructs do not gain permissive regex fallback |
| Decoy code | Matching text in comments, strings, disabled or plainly unreachable code | No targeted credit | No behavior credit on compilation failure |

</frozen-after-approval>

## Code Map

- `apps/web/src/components/sinav/exam-room.tsx` — initial-only deadline fetch, browser-clock countdown, autosave and submission.
- `apps/web/src/lib/sinav/service.ts` — attempt transitions and grading queue; currently no automatic/manual distinction.
- `apps/web/src/app/api/sinav/teslim/route.ts` — submission boundary.
- `apps/web/src/lib/sinav/projects/{a,b,c,helpers}.ts` — affected predicates and shared helpers.
- `apps/web/src/lib/sinav/{service,projects}.test.ts` — existing PGlite and Arduino/simulator regression suites.

## Tasks & Acceptance

**Execution:**

- [x] `apps/web/src/lib/sinav/service.ts`, `apps/web/src/app/api/sinav/durum/route.ts` — expose authenticated, noncached compact attempt status including server time, deadline and submission state.
- [x] `apps/web/src/lib/sinav/service.ts`, `apps/web/src/app/api/sinav/teslim/route.ts` — distinguish deadline-triggered submission from confirmed manual submission; serialize or condition state transitions against concurrent extensions; queue grading only for the winning transition.
- [x] `apps/web/src/lib/sinav/attempt-clock.ts`, `apps/web/src/components/sinav/exam-room.tsx` — implement testable clock/status coordination; poll every five seconds and on focus/reconnect; preserve editor state, bound in-flight requests, and handle reopened submissions.
- [x] `apps/web/src/lib/sinav/projects/code-evidence.ts`, `apps/web/src/lib/sinav/projects/{helpers,a,b,c}.ts` — use the installed C++ parser for narrowly supported evidence checks; migrate p02 `k-read`, p07 `k-serial`, p13 `volatile`, and p19 `pulsein` only.
- [x] `apps/web/src/lib/sinav/attempt-clock.test.ts`, `apps/web/src/lib/sinav/service.test.ts`, `apps/web/src/app/api/sinav/durum/route.test.ts`, `apps/web/src/app/api/sinav/teslim/route.test.ts` — test clock skew, stale deadlines, duplicate submission, extensions, authentication, network failure and response ordering.
- [x] `apps/web/src/lib/sinav/projects/code-evidence.test.ts`, `apps/web/src/lib/sinav/projects.test.ts` — test the four equivalent variants, negative/decoy cases, and actual compilation/simulation of supported variants; assert exactly p01–p25 and unchanged point totals.
- [x] `docs/sinav/README.md` — correct the obsolete default distribution, explain time synchronization and grader limitations, and add the pre-exam checklist. Distinguish balanced assignment counts from instructor-validated workload fairness.

**Acceptance Criteria:**

- Given the existing catalog, when the full exam suite runs with Arduino CLI available, then all 25 reference solutions score 100 and all empty starters score below 30.
- Given supported equivalent variants of the four affected projects, when compiled and simulated, then they retain the reference solution's score.
- Given an active exam editor with unsaved edits, when the teacher extends time or status polling fails, then no edit is overwritten and no stale timer forces an early submission.
- Given a completed implementation, when type checking, production build, and independent review finish, then remaining limitations are reported rather than described as fixed.

## Spec Change Log

## Design Notes

The supported variants are `analogRead(SENSOR_PIN)` with an unambiguous constant alias to A0, `Serial . begin(9600)`, `long volatile ticks`, and `pulseIn((ECHO), HIGH, 30000)`.

Use `@codemirror/lang-cpp` already installed. Resolve only direct, unambiguous calls/bindings; account for comments, literals, uncalled functions, simple false branches, unconditional returns and disabled preprocessing regions. Preserve literal-sensitive checks elsewhere. This is bounded structural evidence, not proof of arbitrary reachability.

No new difficulty weights are inferred from source size. Actual workload calibration requires instructor review and pilot timings; changing existing task definitions would also affect historical attempts because projects are resolved by ID.

## Verification

From `apps/web`, prefix shell commands with `rtk proxy`:

Rebuild changed database package declarations first, from the repository root:
`rtk proxy pnpm --filter @ask/db build`. This is compilation only; no migration is needed.

- `pnpm exec vitest run src/lib/sinav src/app/api/sinav` — all original and new targeted tests pass.
- `pnpm exec tsc --noEmit` — no type errors.
- `pnpm exec next build` — production build succeeds.

Browser checks: extend a student's time while editing; alter browser clock; reconnect after a failed status request; submit manually; reopen through extension. Confirm retained work, authoritative countdown and exactly one successful submission.

Baseline before implementation: 133 exam tests passed with real Arduino compilation; type checking passed on November 11, 2026.


### Implementation handoff — November 11, 2026

- Status remains **in-progress** for parent review; frozen intent is unchanged. No commit, remote operations, deployment,
  live-exam changes or non-test database writes were performed.
- Implemented row-locked save/submit/extension transitions, explicit manual/automatic submission, compact no-store status,
  monotonic countdown and a coalescing single request lane. Normal polling preserves dirty editor work; observed reopening
  reloads current saved work. Dirty revisions are acknowledged only after successful saves.
- Supporting edits outside the original file list: `app/api/sinav/kaydet/route.ts` returns write acceptance/status and requires
  the observed deadline; `lib/sinav/grader.ts` and its new test guard queued/in-flight grades against reopening/resubmission.
- Only p02 `k-read`, p07 `k-serial`, p13 `volatile`, and p19 `pulsein` were migrated to bounded parser evidence.
  Existing catalog IDs, goal text, points, assignment policy and 90-second transport grace are unchanged.
- `rtk proxy pnpm exec vitest run src/lib/sinav src/app/api/sinav`: **287 passed, 7 files, no skips**, 169.64 s.
  All 25 original solutions and four approved variants compiled with the installed Arduino CLI and simulated at 100;
  all 25 starters scored below 30. Negative evidence, clock/order/network-retry coordination, service/API authentication,
  stale save/submission, rollback/queue and reopening-grader tests passed.
- `rtk proxy pnpm exec tsc --noEmit`: **passed** (exit 0).
- Parent still owns independent review, production build and browser verification; no Next dev/build was started here.
- Limitations: structural evidence intentionally excludes unsupported C++/macro/control-flow constructs (see README);
  unsaved work is browser-memory-only; database race tests use isolated PGlite rather than a live multi-connection server.

### Final review and verification — November 11, 2026

- Three independent reviewers checked the diff, edge cases and acceptance criteria. Deduplicated actionable findings
  were implementation patches, not intent changes: slow-read starvation, stale queued confirmation, unobserved
  reopening, comment trivia, matching prototypes, octal literals, delayed stale writes and deleted-attempt finalization.
- All were fixed with regression coverage. Follow-up reviewers confirmed their reproduced failures were resolved.
  No task descriptions, point allocations, project assignments or frozen specification intent changed.
- Status now includes optional JSON-metadata reopening/write counters; historical rows default to zero.
  Row-locked compare-and-swap rejects delayed stale saves. This required a TypeScript schema annotation update in
  `packages/db/src/schema/index.ts`, not a database migration or modification of existing records.
- Final exam/API suite: **311 passed, 7 files, zero skips**, 176.32 seconds.
  All 25 reference solutions and six equivalent variants compiled/simulated at **100 points**; all starters remained
  below 30. The six variants cover the four approved changes plus comment and forward-declaration regressions.
- Database package compilation, `pnpm exec tsc --noEmit`, `pnpm exec next build`, and `git diff --check` passed.
  The first post-schema build detected stale generated database declarations; rebuilding `@ask/db` resolved it.
- **10 isolated Chromium scenarios passed with no page errors:** clock skew, live extension retaining editor identity,
  failed save/reconnect, stale expiry, invalidated queued confirmation, manual submission, observed and unobserved
  reopening, teacher submission, and six-second polling latency without write starvation.
  All browser API responses were fixtures; production and local application databases were not contacted.
- Browser evidence for this run: `/tmp/ask-sinav-browser-check.py`, `/tmp/ask-sinav-browser-results.json`,
  `/tmp/ask-sinav-browser-verified.png`. The temporary localhost test server was stopped.
- No remote operations, production configuration changes, live-exam operations or bulk regrading were performed.
  Production deployment and instructor workload calibration remain separately authorized activities.

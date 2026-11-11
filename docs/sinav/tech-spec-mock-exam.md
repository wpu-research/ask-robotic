---
title: One shared MOCK question, excluded from the real exam
type: feature
created: 2026-11-11
status: done
baseline_commit: 40947c2
context:
  - docs/sinav/README.md
---

# Shared MOCK exam

<frozen-after-approval reason="User explicitly requested implementation without further questions">

## Intent

**Problem:** The existing closed DENEME session cannot be joined. Normal sessions
distribute 25 real exam projects, but the user requests exactly one open session
named MOCK, with the same single question for everybody, never assigned in a real exam.

**Approach:** Add an explicit optional mock project mode to session configuration.
Give that mode one new practice-only project outside the unchanged real project
pool. Deploy the compatible change, then create/open exactly one session named
MOCK. Keep normal student identity and isolated
attempts; no registration/account requirement is introduced.

## Boundaries & Constraints

**Always:** Keep p01–p25, their rubrics, existing sessions, and student attempts
unchanged. Mock sessions are project-only, 100 points, same task and blank starter
for every participant. Use the existing default 90-minute duration. Configuration
lives in the existing JSON column; old sessions without a mode remain real exams.
Session title/code never implicitly determine mode. Admin authorization remains
required for configuration; students cannot choose their project.

**Ask First:** Destructive changes to existing sessions or student work, broad
authentication changes, or changing the real question pool are outside this task.
Do not perform those operations.

**Never:** Reuse a real exam project as the mock question; add the mock to the real
pool; reopen DENEME; reset previous attempts; make solution code public; expose
credentials. The user has authorized opening MOCK, not opening the real midterm.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected behavior | Error handling |
| --- | --- | --- | --- |
| Normal exam | Missing mode or explicit exam mode | Existing balanced p01–p25 assignment | Existing validation |
| Shared mock | Explicit mock mode, multiple students | Every attempt gets mock01, independent work | Existing duplicate-device rules |
| Misleading title | Title MOCK, normal mode | Real pool; title is not configuration | No implicit mode |
| Extra sections | Mock mode with MCQ/definition points | Canonical project-only configuration | Server overrides extra sections |
| Invalid mode | Unknown value or wrong type | No session created | HTTP 400 |
| Unauthorized admin | No admin identity | No creation or mode change | HTTP 403 |
| Lookup/grading | Existing mock01 attempt | Task, grading, teacher view and PDF resolve | Never fall back to real project |
| Repeat provisioning | MOCK already exists | Reuse compatible exact session, do not duplicate | Stop on conflicting code/title/config |

</frozen-after-approval>

## Code Map

- `packages/db/src/schema/index.ts`: JSON config TypeScript shape.
- `apps/web/src/lib/sinav/projects/mock.ts`: isolated practice-only project.
- `apps/web/src/lib/sinav/projects/index.ts`: project lookup versus assignment pool.
- `apps/web/src/lib/sinav/service.ts`: config normalization and server-side allocation.
- `apps/web/src/app/api/sinav/yonetim/route.ts`: admin-only creation and input validation.
- `apps/web/src/components/sinav/exam-admin.tsx`: explicit mode selector/labels.
- `apps/web/src/app/sinav/yonetim/[id]/page.tsx`: practice title lookup.

## Tasks & Acceptance

**Execution:**
- [x] Add one new mock project, starter, circuit/code/behavior rubric and reference solution.
- [x] Add optional project mode, enforce canonical mock config, separate assignment from lookup.
- [x] Add admin mode control and labels without exposing reference solutions to students.
- [x] Add project, service and API tests covering the matrix.
- [x] Run real Arduino grading, all exam regression tests, typecheck, production build and review.
- [x] Deploy exact tested commit, verify new deployment and provision one MOCK session atomically.
- [x] Verify two isolated browser identities see the same mock task; document live access details.

**Acceptance Criteria:**
- Given a normal session, when students join, then only the original 25 IDs can be assigned.
- Given MOCK, when two different student numbers join, then task and starter match,
  tokens/attempt IDs differ, and one student's save does not change the other's work.
- Given the mock reference solution, when compiled and simulated, then it earns 100;
  an empty starter earns less than 30 and invalid code earns no behavior credit.
- Given the live deployment, when code MOCK01 is submitted, then the practice session
  opens without an account login and its instructions identify it as practice-only.

## Spec Change Log

- Initial scope follows the user's three explicit requirements: MOCK name, same
  question for everyone, exclusion from the real exam. No additional approval prompts.
- Existing join validation requires six alphanumeric characters. The user specified
  the title, not the code; retain validation and provision title MOCK / code MOCK01.
  Corrected the initial four-character access-code assumption; no authentication expansion.
- Review corrections: redact unused real definition questions from mock student
  responses; reject a bypassed 330-ohm resistor; preserve compilation-independent
  static code credit including a pull-up constant alias; observe the connected
  LED and independently stimulate the required button. Keep the original 25
  projects and their rubrics unchanged. Finite scenarios and textual code
  evidence remain bounded checks, not arbitrary-program equivalence proofs.

## Verification

- `rtk proxy pnpm --filter @ask/db build`
- In `apps/web`: `rtk proxy pnpm exec vitest run src/lib/sinav src/app/api/sinav`
- In `apps/web`: `rtk proxy pnpm exec tsc --noEmit`
- In `apps/web`: `rtk proxy pnpm exec next build`
- Live: health/auth checks, deployment ID verification, two mock-only smoke attempts,
  no writes to existing sessions or students.

**Completed local checks:**
- 372/372 tests passed across nine files, zero skipped, including real Arduino
  compilation/simulation for all real projects and the mock.
- Mock reference and constant-alias variant score 100; blank starters remain below 30.
- Regression checks cover hidden definition redaction, shorted resistors, reversed/
  disconnected LEDs, wrong-input buttons, long holds and compile-independent code credit.
- DB package build, TypeScript and final production Next.js build passed. Three independent review passes completed;
  acceptance follow-up confirmed the grading independence and question-redaction fixes.
- Deployed `47238b0` as `e6049eec-892f-4577-b86a-7cf955a16ab4` (SUCCESS).
  Created/opened one MOCK / MOCK01 session. Two live browser identities received the
  same task and starter; no page errors. Removed only those two disposable QA
  attempts, leaving the session open and other participants untouched.
  Operational record: `docs/sinav/MOCK.md`.

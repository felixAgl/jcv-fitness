# workout-tracker

Objective: in-gym workout tracking experience modeled on the reference video (coaching-app template): today's workout card, structured per-set logging table (KG/REPS/RIR, set types), per-exercise history with volume + estimated 1RM, and a session finish flow.
Branch: staging (project convention: commits land on staging; PR to main is the user's call). Delivery: exception-ok (staging work-unit commits, no auto PR slicing).
Test runner: vitest (`npx vitest run <path>` focused, `npm test` full). `npm run build` required before any commit.

## Specs

- S1 — Today's workout card. On the PlanViewer "resumen" tab, a card equivalent to the reference "ENTRENO DE HOY": shows today's workout day (current day of the rutina for today's date, derived from existing progress helpers), its muscle group, and a completed state when `DayProgress.workoutCompleted` is true for today. Tapping it navigates to the "rutina" tab. UI copy in Spanish (e.g. "Entreno de hoy", "Completado"). Reuses existing progress data; no new persistence.
- S2 — Structured set table. ExerciseLogSection becomes a per-set table with columns SERIE | KG | REPS | RIR, one row per planned set (`Exercise.sets`), a per-set check that marks the row logged, and a "Marcar todo" action that logs every remaining set with its draft/previous values. `LoggedSet` is extended with optional `rir?: number` (0–5) and `setType?: "normal" | "drop" | "fail"`; absent fields keep old logs valid (backward compatible — never migrate stored data). A set can be cycled/marked as drop (D) or fail (F). Inputs stay big-tap-friendly in gym mode. Persistence continues through the existing `workout-log.ts` service (`upsertSet`, debounced persist, offline queue) — do not re-implement that step.
- S3 — Per-exercise history. From an exercise (detail modal or log section), a "Historial" view: sessions grouped by date, newest first; each session block shows its sets table (KG, REPS, RIR), session volume (sum of kg × reps), estimated 1RM (Epley: max over sets of `kg × (1 + reps/30)`, rounded), and D/F markers per set. Pure selectors live in `workout-log.ts` and are unit-tested. Reads `plan_data.workoutLog` only; no new persistence.
- S4 — Session finish flow. At the end of the rutina day view: progress line "Has completado X de Y ejercicios" (X = exercises of today's day with at least one logged/checked set, Y = exercises of the day) and a "Finalizar entreno" action that marks today's `DayProgress.workoutCompleted = true` and `exercisesCompleted` through the existing progress service, with a small celebration consistent with the existing PR celebration pattern. State must be reflected by TrackingCalendar without changes to TrackingCalendar itself.
- Out of scope: macros, steps, coach comments tab, execution-video media (Gymvisual license pending — keep existing VideoPlaceholder/ExerciseMediaThumb usage as is).
- Design constraints: palette "Disciplined Evolution" — accent cyan + blued grays only, no decorative colors. Code identifiers/comments in English; UI copy in Spanish matching existing tone.

## Tasks

- T1 | S2 | route: delegated writer (wave 1, parallel) | status: done | commit: 55b67bc
- T2 | S1 | route: delegated writer (wave 1, parallel) | status: done | commit: 6a00448
- T3 | S3 | route: delegated writer (wave 2, after T1 types) | status: done | commit: 6adea84
- T4 | S4 | route: delegated writer (wave 2, parallel with T3) | status: done | commit: this commit (feat(plans): session finish flow)
- T5 | all | route: inline parent | seam check: `npm run build` + `npm test` full suite | status: done (build OK, 46 files / 530 tests passed) | commit: -

## Log

- L1 (2026-11-27, user, verbatim): "ey vamos con feature app tengo este video guia necesito algo asi para neustra pp podemos?? necesito unplan un diñero priemro necesito que lo entiendas y leugo podrias delegar a claude-minimax a aplicar detallasdo vos pensas como gentle ai que soso melo y delegariasmo ok!  si quere smete ese video guia mnuestra debe analziar frame a frame porque eso va rapido ok!" — then approved the 4-unit plan: "Sí, arrancá".
- L2 (2026-11-27): Video analyzed frame by frame (17s IG story, miguel.mazo / "Hipertrofia Inteligente" app): home greeting + ENTRENO DE HOY card, exercise detail with sets table SERIE|KG|REPS|RIR + per-set check + Marcar Todo, kg keypad with kg/lb, reps wheel picker, per-exercise Historial (1RM estimate, volume, D/F markers), finish screen "Has completado 5 de 7 ejercicios" + swipe to finish. Audio: music only.
- L3 (2026-11-27): Existing base confirmed: `src/features/plans` ExerciseLogSection (reps+kg logging, PR detection, gym mode), `services/workout-log.ts` (persists to `user_plans.plan_data.workoutLog`, offline queue, idempotent upsertSet), TrackingCalendar, progress types (`DayProgress.workoutCompleted`, `exercisesCompleted`). `Exercise` has `sets: number`, `reps` as text range. Plan renders in `src/app/plan/view/page.tsx` → PlanViewer tabs resumen|rutina|alimentacion|calendario.
- L4 (2026-11-27): Risk notes from devil's-advocate pass: Gymvisual license pending blocks execution videos (kept out of scope); 1RM/history only as good as logged data; working tree has an unrelated uncommitted change in `src/features/payment/components/PricingSection.tsx` that must be preserved and never committed with this feature.
- L5 (2026-11-27): Wave 1 + 2 delivered. Evidence: `npm run build` OK, `npm run test:run` 530 passed / 2 skipped. Note: `npm test` is vitest watch mode (hangs in non-interactive runs) — use `npm run test:run`.
- L6 (2026-11-27): Known limits, not fixed: (a) "today" is the UTC date everywhere in tracking code, so evenings in the Americas can resolve to tomorrow; (b) `updateDayProgress` returns unchanged progress without saving when the date is in no progress week — the finish button then stays visible; (c) `updateDayProgress` read-modify-writes `plan_data`, so a debounced workout-log save landing inside that window could be overwritten (pre-existing, same as calendar toggles); (d) TrackingCalendar seeds progress on mount only. T4 writer did not observe RED before implementing. Not verified in a browser.

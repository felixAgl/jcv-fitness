# Reto 60 Pro Max — challenge access in the JCV app
Objective: people who buy the challenge get full app access until 2027-02-17, then are offered the monthly plan.
Branch: staging. Delivery: single commit on staging (staging-only DB). Test runner: vitest.

## Specs
- S1. L1: "Hacer que la gente que compre el reto tenga forma de entrar ala pg de JCV ... Para que así la conozcan y que cuando terminen el reto sigan con eso ya pagando como una mensualidad". "La pg que tenga la rutina y ya irle también complementando con videos".
- S2. Challenge facts (Xiomara IG reel Df7ft_7hZqz): "Inicio: 17 de diciembre. Finaliza: 17 de febrero. Inscripción: $90 USD." "plan personalizado de entrenamiento, nutrición y suplementación".
- S3. A trainer (`profiles.is_trainer`) enrolls buyers by email. An enrolled email gets an active subscription that ends 2027-02-17 23:59 America/Bogota on its next sign-in (or right away if already registered and signed in). Payment of the $90 happens outside the app; assumption: the payment is confirmed by the trainer before enrolling.
- S4. Enrolled users see a "Reto 60 Pro Max" card on the dashboard with the days left; in the last 7 days and after it ends the card offers continuing with the monthly plan (/pricing).
- S5. Staging only until the user validates (rule: local + staging + explicit OK before main).
- S6. L4: "Cómo pueden ingresar los dos pelados mientras tanto al pg / Para que vean cómo la rutina". Every participant whose `claim_reto_access()` returns true and who has no active plan gets the owner's routine ("PLAN DE ENTRENAMIENTO V.I.P ONE", Lunes..Domingo, set lines verbatim) as their plan in /plan/view. Never overwrites an existing plan, idempotent across logins, a failure never blocks sign-in.

## Tasks
- T1 (S3) migration `reto_enrollments` + `claim_reto_access()` — inline — written, not applied (Supabase MCP needs re-auth)
- T2 (S3) client claims on profile load — inline — done
- T3 (S3) `/admin/reto` trainer page — inline — done
- T4 (S4) dashboard Reto card + test — inline — done (603 tests pass, build ok)
- T5 (S5) apply migration to staging, build, test, push — inline — pending
- T6 (S6) reto routine "PLAN DE ENTRENAMIENTO V.I.P ONE" as the default plan of participants without a plan (`src/features/reto/retoPlan.ts`, `assignRetoPlan.ts`, `plan_data.customWorkout` rendered by PlanViewer) — inline — done, not committed (reto+plans+auth tests pass; full vitest 618 pass)

## Log
- L1 (2026-12-09) user forwarded the owner's WhatsApp: "Cómo puedo Hacer que la gente que compre el reto tenga forma de entrar ala pg de JCV Para que así la conozcan y que cuando terminen el reto sigan con eso ya pagando como una mensualidad".
- L2 (2026-12-10) "si dale arma el reto 60 días en staging". Reel transcribed; access model mapped: access = subscriptions active + end_date > now; plan_type not used for gating, so the challenge reuses PLAN_PRO and is marked by payment_reference `reto-60-pro-max:<user id>`.
- L3 (2026-12-10) Independent verifier: blocker B1 — any user could set `profiles.is_trainer` on itself (trigger did not guard it), then self-enroll and claim. Fixed: the trigger now also guards `is_trainer`. Advisories fixed: the claim requires `email_confirmed_at`; the claim keeps an active higher plan instead of downgrading it. Accepted: deleting an enrollment does not revoke access that was already claimed.
- L4 (2026-12-17) owner: "Cómo pueden ingresar los dos pelados mientras tanto al pg / Para que vean cómo la rutina". Routine source: owner's "PLAN DE ENTRENAMIENTO V.I.P ONE 🔥" message. Finding: plan_data is WizardState and PlanViewer regenerated the routine from wizard answers, so a fixed routine needed an optional `customWorkout` (reuses wizard `WorkoutDay`/`WorkoutExercise`, plus optional `WorkoutExercise.name`). Saved through `planService.createPlan(..., "paid")` only when `getActivePlan` succeeds with no plan (create_user_plan deactivates the current plan). Open: PDF download still uses the wizard generator (no routine for reto plans); a reto user with an active but expired plan keeps it.

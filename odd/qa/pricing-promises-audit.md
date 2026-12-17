# Pricing promises audit (Basico / Pro / Premium)

Date: 2026-11-27. Branch: staging (read-only audit, no product code changed).
Tests: `src/features/payment/__tests__/pricing-promises.test.ts` (PP), `src/features/subscription/__tests__/plan-entitlements.test.ts` (PE), `src/features/wizard/__tests__/plan-tier-content.test.ts` (PT).

## Headline

Nothing in the app reads `plan_type` / `current_plan` to decide what a user gets. Every entitlement check is `has_active_subscription` (true/false) or "has a plan row". The generators take no tier: `generateMealPlan(calories, goal, days)` (`src/features/wizard/data/meal-templates.ts:57`) and `generateWorkoutPlan(level, goal, ids, minutes)` (`src/features/wizard/data/workout-templates.ts:170`). Plans are always created as `"free"` (`src/features/wizard/components/StepSummary.tsx:117`), which expire after 5 weeks (`supabase/migrations/20260719140000_harden_plan_rpcs.sql:92-96`). A user who pays 149.900 gets the same app as one who pays 49.900, and the same plan content as a non-paying user. The tier only changes the label in settings, the download page and the dashboard (`src/app/settings/page.tsx:179`, `src/app/plan/download/page.tsx:98`, `src/features/dashboard/components/SubscriptionCard.tsx:42`).

## Verdict table

| Promise | Plan | Verdict | Evidence | Test |
|---|---|---|---|---|
| Price $49.900 COP/mes | Basico | DELIVERED (prices consistent) | `src/features/subscription/types/index.ts:27-28`; `src/features/payment/utils/mercado-pago.ts:218`; `src/features/payment/utils/wompi.ts:183`; `cloudflare-worker/mercadopago-worker.js:31,39` | PP "PLAN_BASICO pricing card shows the copy price", "... Mercado Pago product price ...", "... Wompi product amount ...", "... worker charges and recognises the copy price" |
| Price $89.900 COP/mes | Pro | DELIVERED (prices consistent) | `src/features/subscription/types/index.ts:40-41`; `mercado-pago.ts:225`; `wompi.ts:188`; `mercadopago-worker.js:32,40` | PP same four, `PLAN_PRO` |
| Price $149.900 COP/mes | Premium | DELIVERED (prices consistent) | `src/features/subscription/types/index.ts:55-56`; `mercado-pago.ts:232`; `wompi.ts:193`; `mercadopago-worker.js:33,41` | PP same four, `PLAN_PREMIUM` |
| "COP/mes" | all | PARTIAL | One-time Mercado Pago payment (no preapproval / recurring in the worker), granting 40 days (`mercadopago-worker.js:31-33,826`), not a monthly subscription. The user's plan row expires after 5 weeks (35 days), 5 days before the 40-day subscription ends (`harden_plan_rpcs.sql:92-96`, `StepSummary.tsx:117`) | PP "pricing card unit reads COP/mes", "worker grants every paid plan 40 days of access" |
| "Mas popular" | Pro | DELIVERED | `subscription/types/index.ts:49`; `src/features/landing/i18n.ts:204` | PP "Pro lists exactly its five promises and is marked Mas popular" |
| Plan de alimentacion 7 dias | Basico | DELIVERED but NOT GATED | Always 7 days (`PlanViewer.tsx:175`, `generate-pdf.ts:76`). The free 5-week plan gets the same thing | PT "meal plan defaults to 7 days (goal %s)"; todo "Basico ... is a paid feature ..." |
| Rutina de entrenamiento casa | Basico | DELIVERED but NOT GATED | Home only if the user picks "sin equipo" (`StepEquipment.tsx:34`); Basico can pick the gym (`StepEquipment.tsx:27`) | PT "home equipment filter ...", "weekly routine is 7 days and only uses the exercises the user selected"; todo "Basico ... only home (sin_equipo) exercises" |
| Acceso a la app | Basico | DELIVERED but NOT GATED | Any signed-up user gets the app and a free 5-week plan (`harden_plan_rpcs.sql:92-93`) | none (nothing to pin beyond existing auth tests) |
| Soporte por email | Basico | MANUAL / OPERATIONAL | Only a footer `mailto:` (`src/features/landing/components/Footer.tsx:43`); settings says "contacta con soporte" (`src/app/settings/page.tsx:217`). Evidence needed: a monitored inbox and a response-time policy | PE todo "Basico \"Soporte por email\" ..." |
| Plan de alimentacion personalizado | Pro | MISSING | Menus are fixed per day. `generateDayPlan` computes `targetCals` and then ignores it, and ignores `_macroRatios` (`meal-templates.ts:89,105`); total calories come from fixed food templates (~1703 kcal whatever the target or goal). Same for every tier | PT "menus are fixed templates ..." (pins today); **it.fails** "\"Plan de alimentacion personalizado\": meal plan calories follow the user's calorie target" |
| Rutina gimnasio + casa | Pro | DELIVERED but NOT GATED | A gym routine is the user's equipment choice (`StepEquipment.tsx:8,27`), open to every tier. One routine, not gym AND home | PT "gym equipment filter offers exercises that are not home-only"; todo "Pro ... both a gym and a home routine" |
| Videos de ejercicios | Pro | DELIVERED but NOT GATED | `/videos` unlocks the premium videos for any active subscription (`src/app/videos/page.tsx:21-23`); exercise media in the plan viewer (`src/features/plans/components/ExerciseMediaThumb.tsx`) is not tier-gated either | PE "Pro (\"Videos de ejercicios\") unlocks every video", "without a subscription only the free videos are playable"; **it.fails** "\"Videos de ejercicios\" is a Pro feature: Basico does not unlock the premium videos" |
| Soporte prioritario | Pro | MANUAL / OPERATIONAL (no code) | No support queue or tier flag anywhere. Evidence needed: a WhatsApp/email SLA that uses `current_plan` | PE todo "Pro \"Soporte prioritario\" ..." |
| Seguimiento semanal | Pro | PARTIAL, NOT GATED | Self-service workout logging and streaks exist for every user (`src/features/plans/services/progress-service.ts`, `streak.ts`); no coach check-in exists. Evidence needed: a record of weekly check-ins | PE todo "Pro \"Seguimiento semanal\" ..." |
| Todo lo del plan Pro | Premium | DELIVERED (Pro has nothing exclusive) | Premium unlocks the same as Pro, which is the same as Basico | PE "Premium (Todo lo del plan Pro) unlocks every video" |
| Coaching 1 a 1 | Premium | PARTIAL, NOT GATED | The `/agenda` booking exists, but `book_slot` checks only the slot's state and capacity, not subscription or tier (`supabase/migrations/005_fix_booking_004.sql:34-76`): any signed-in user, even a non-payer, can book | PE todo "Premium \"Coaching 1 a 1\": booking ... requires an active PLAN_PREMIUM subscription" |
| Ajustes mensuales | Premium | PARTIAL, NOT GATED | The "Fase 2" next block is offered to every tier and sold at the Basico price (`src/features/plans/components/Phase2Card.tsx:17-19,40`) | PE todo "Premium \"Ajustes mensuales\" ..." |
| Acceso a comunidad VIP | Premium | MISSING | No community link, invite or table anywhere in `src/` or the migrations. Evidence needed: a group link sent to Premium buyers | PE todo "Premium \"Acceso a comunidad VIP\" ..." |
| Garantia de resultados | Premium | MANUAL / OPERATIONAL | No code. Its terms are undefined | PE todo "Premium \"Garantia de resultados\" ..." |
| "Si no ves resultados en 40 dias, rehacemos tu plan gratis" | all | MANUAL / OPERATIONAL | Copy only (`i18n.ts:198`, flagged "pending owner confirmation" at `PricingSection.tsx:115`). The app cannot redo a plan for free: `can_create_plan` returns `free_used` once the subscription lapses (`harden_plan_rpcs.sql:42-66`) | PP "every card carries the guarantee ..."; PE todo "\"Si no ves resultados en 40 dias ...\"" |
| "Pago seguro con Mercado Pago o Wompi" | all | PARTIAL: Mercado Pago only | Wompi button commented out (`src/features/payment/components/CheckoutModal.tsx:279-298`). The only webhook worker (`cloudflare-worker/mercadopago-worker.js`) has no Wompi handling, so a Wompi payment would never create a subscription | PP "checkout offers Mercado Pago"; **it.fails** "... checkout offers a Wompi button", **it.fails** "... a server webhook grants access for Wompi payments" |
| WhatsApp link | all | DELIVERED | `PricingSection.tsx:121-129` (prefilled message per plan, `i18n.ts:188`) | PP "every card carries the guarantee, secure-payment line and WhatsApp prompt" (copy). Link rendering is not unit-tested here because PricingSection has uncommitted edits |

## Price check

All four sources agree on 49.900 / 89.900 / 149.900 COP: the pricing card (`SUBSCRIPTION_PLANS`), the Mercado Pago product, the Wompi product (in cents) and the worker's `PLAN_CONFIG` and `PLAN_PRICES`. The worker sets the price on the server and rejects any amount that is not exactly one of these (`mercadopago-worker.js:692-699`). Currency is pinned to COP. No price mismatch.

There is a period mismatch. The copy says "/mes" and `durationMonths: 1`, but a payment is one-time and grants 40 days. The generated plan row expires at 5 weeks.

## Top risks (by customer impact)

1. **Premium is charged 3x Basico for features that do not exist in the product.** "Coaching 1 a 1", "Acceso a comunidad VIP", "Ajustes mensuales" and "Garantia de resultados" have no gated delivery. Premium unlocks exactly what Basico does. Unless the owner delivers them by hand (WhatsApp) and can prove it, this is charging for something not delivered.
2. **Pro's "Plan de alimentacion personalizado" is not personalised.** Menus are fixed templates; the calorie target and macro ratios are computed and then thrown away (`meal-templates.ts:89,105`). Every customer gets ~1703 kcal/day whatever their goal. This harms every tier, Pro most of all, because it is the headline Pro feature.
3. **The copy promises Wompi, but only Mercado Pago works.** The button is commented out, and no webhook turns a Wompi payment into a subscription. If someone re-enables the button as it is, customers would pay and get no access.
4. **Tier differences are not enforced.** Basico gets the gym routine and the Pro videos, and anyone signed in, even a non-payer, can book 1:1 sessions in `/agenda`. Customers are not harmed by this, but it gives no reason to upgrade and gives coaching time away for free.
5. **The "/mes" wording and the access windows disagree.** The subscription lasts 40 days, but the plan row expires at 35 days (it is created as `"free"`), so a paying user sees the "expired" overlay 5 days early, telling them their "período de prueba gratuito de 5 semanas" is over (`PlanExpiredOverlay.tsx:49`).
6. **The 40-day guarantee is unconfirmed.** It is shown on every card (`PricingSection.tsx:115` note), yet the app blocks plan regeneration after the free plan is used.

## Tests added

- PP: 21 passing regressions + 2 `it.fails` (Wompi button, Wompi webhook).
- PE: 5 passing regressions + 1 `it.fails` (Basico unlocks Pro videos) + 8 `it.todo`.
- PT: 8 passing regressions + 1 `it.fails` (meal plan ignores calorie target) + 4 `it.todo`.

Each `it.fails` was flipped to `it` once and failed for the reason stated (no "Pagar con Wompi" element; worker has no "wompi"; premium video button rendered for Basico; 1703 not > 1703). When a feature ships, change its `it.fails` to `it`.

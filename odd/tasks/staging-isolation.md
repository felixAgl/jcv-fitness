# staging-isolation

Objective: staging gets its own Supabase project and worker so testing (including a superuser account) never touches production data.
Branch: staging. Delivery: exception-ok. Test runner: vitest (`npm run test:run`), plus manual end-to-end checks on https://staging.jcv-fitness.pages.dev.

## Specs

- S1 — Staging has its own database. A new Supabase project for staging, schema built from `supabase/migrations/` (all 9 files, in order). No production user data is copied into it.
- S2 — The staging web build talks only to the staging database. deploy.yml already selects the GitHub `Staging` environment on the `staging` branch, whose own `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` override the repo ones: update those two to the new project. No workflow change.
- S3 — Sandbox payments on staging go through the staging worker (`mercadopago-jcv-staging`, `wrangler deploy --env staging`), whose `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` point at the staging project. The `Staging` environment's `NEXT_PUBLIC_MP_WORKER_URL` must be the staging worker (today it is the production worker).
- S4 — Auth works on staging: the staging project's Site URL and redirect URLs allow https://staging.jcv-fitness.pages.dev.
- S5 — Superuser on staging only. User request (verbatim): "crea de super usuario fagal142010@gmail.com en staging pofavor que peuda cer siempre todo a detalle en stagin podfemos?". Means: `is_trainer = true` (admin agenda) plus an active PLAN_PREMIUM subscription with a far end date, in the staging database only. Script: `supabase/seed/staging-superuser.sql`.
- Out of scope: copying production data; changing production config.

## Tasks

- T1 | S1 | route: inline | create staging Supabase project | status: done — not needed: project was PAUSED, restored instead | commit: -
- T2 | S1 | route: inline | apply migrations to staging | status: done (6 migrations, schema ⊇ production) | commit: -
- T3 | S2,S3 | route: inline | update `Staging` environment secrets (Supabase URL, anon key, worker URL) with `gh secret set --env Staging` | status: done (worker URL + anon key; Supabase URL already right) | commit: -
- T4 | S3 | route: inline | staging worker secrets (`wrangler secret put --env staging`) | status: done — already configured: a probe webhook landed in staging webhook_logs | commit: -
- T5 | S4 | route: inline | auth redirect URLs | status: pending | commit: -
- T6 | S5 | route: inline | superuser seed script | status: done, applied on staging | commit: -
- T7 | all | route: inline | end-to-end check on staging (login, plan, sandbox payment, admin agenda) | status: pending | commit: -

## Log

- L1 (2026-11-27, user, verbatim): "crea de super usuario fagal142010@gmail.com en staging pofavor que peuda cer siempre todo a detalle en stagin podfemos?" → after learning staging shares the production DB: "Separar staging antes".
- L2 (2026-11-27): Findings. deploy.yml passes one `NEXT_PUBLIC_SUPABASE_URL` secret to both branches, so staging used the production DB (chqgylghpuzcqzkbuhsk). An earlier staging project (bqfkyknswklzlxkhebiy, commit 9439a1c) no longer exists (NXDOMAIN); the `mercadopago-jcv-staging` worker still responds and presumably points at that dead project. The worker deploy job only runs on `main`. Supabase CLI 1.131.4 installed but not logged in; Supabase MCP connector not authorized. Risk: migrations may not fully match production if changes were ever made in the dashboard — compare schemas after T2.
- L3 (2026-11-27): CORRECTION of L2 with evidence. The deployed staging bundle contains `bqfkyknswklzlxkhebiy.supabase.co` (production bundle: `chqgylghpuzcqzkbuhsk`): the `Staging` GitHub environment overrides the Supabase secrets. So staging never used the production DB; it points at a deleted project, which means login/data on staging are broken today. Both bundles use the PRODUCTION worker (`mercadopago-jcv`), so a sandbox payment started on staging would be processed by the production worker against the production DB — fix with the staging worker URL (S3).
- L4 (2026-11-27): CORRECTION of L2/L3: the staging project was not deleted, it was PAUSED (free tier; paused projects drop DNS). Restored via MCP. Its migration history lacked 5 production migrations; applied production's exact SQL (from prod `supabase_migrations.schema_migrations`) in order, plus `expire_old_subscriptions()` first because the lockdown revokes it. Also dropped staging-only profile policies `profiles_read_authenticated` and `Users can insert own profile` (production has neither). Result: every column, function, policy and trigger of production exists on staging; staging keeps 4 legacy tables the app does not use (clients, exercises, muscle_groups, workout_plans) plus a booking-notify trigger.
- L5 (2026-11-27): Probe POST to the staging worker /webhook created a row in staging `webhook_logs` → staging worker uses the staging DB. Set `Staging` env `NEXT_PUBLIC_MP_WORKER_URL` to the staging worker and refreshed the anon key; redeployed (run 46106484206, success). Fresh staging bundle: `bqfkyknswklzlxkhebiy.supabase.co` + `mercadopago-jcv-staging` only. Superuser applied: is_trainer, PLAN_PREMIUM active until 2099-12-31, 1 active subscription row. Not verified: signing in on staging (auth Site URL/redirects can't be read through the MCP); free-tier staging will pause again after ~7 days idle.
- L6 (2026-11-27): Repo vs production drift found: production has `create_webhook_logs_table`, `create_subscription_audit_log_table`, `harden_function_search_path` that are not in `supabase/migrations/`, and repo migration `20260718130000_cancel_subscription_rpc.sql` is NOT applied in production while the app calls `rpc("cancel_subscription")`.

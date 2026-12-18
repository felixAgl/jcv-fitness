-- QA data invariants for JCV Fitness. READ-ONLY: SELECT statements only.
-- Each row returned is one violation; a check passes when it returns no rows.
-- Run as one statement through the Supabase MCP `execute_sql` (project chqgylghpuzcqzkbuhsk,
-- shared by staging and prod sites). Emails are shown so a human can follow up;
-- never paste them outside the QA report.
WITH
active_sub AS (
  SELECT user_id, max(end_date) AS end_date
  FROM public.subscriptions
  WHERE status = 'active' AND end_date > now()
  GROUP BY user_id
),
active_plan AS (
  SELECT user_id, expires_at, plan_data
  FROM public.user_plans
  WHERE is_active
),
reto_user AS (
  SELECT e.email, e.claimed_by AS user_id
  FROM public.reto_enrollments e
  WHERE e.claimed_by IS NOT NULL
)
-- I1: a user has at most one active plan (the dashboard picks one; the rest are invisible).
SELECT 'I1 more than one active plan' AS check_id, p.email, count(*)::text AS detail
FROM public.user_plans up JOIN public.profiles p ON p.id = up.user_id
WHERE up.is_active
GROUP BY p.email HAVING count(*) > 1

UNION ALL
-- I2: one subscription per payment reference (a parallel claim or webhook retry must not duplicate access).
SELECT 'I2 duplicate subscription reference', p.email, s.payment_reference || ' x' || count(*)
FROM public.subscriptions s JOIN public.profiles p ON p.id = s.user_id
WHERE s.payment_reference IS NOT NULL
GROUP BY p.email, s.payment_reference HAVING count(*) > 1

UNION ALL
-- I3: every claimed reto participant has exactly one reto subscription, ending 2027-02-17.
SELECT 'I3 reto subscription missing or wrong', r.email,
       coalesce((SELECT string_agg(s.status || ' ' || s.end_date::text, ', ')
                 FROM public.subscriptions s
                 WHERE s.user_id = r.user_id AND s.payment_reference LIKE 'reto-60-pro-max:%'), 'none')
FROM reto_user r
WHERE (SELECT count(*) FROM public.subscriptions s
       WHERE s.user_id = r.user_id AND s.payment_reference LIKE 'reto-60-pro-max:%'
         AND s.end_date = '2027-02-17 23:59:59-05') <> 1

UNION ALL
-- I4: every claimed reto participant's active plan is the trainer's VIP ONE routine.
SELECT 'I4 reto user without VIP ONE plan', r.email,
       coalesce(ap.plan_data -> 'customWorkout' ->> 'name', 'no active plan')
FROM reto_user r LEFT JOIN active_plan ap ON ap.user_id = r.user_id
WHERE coalesce(ap.plan_data -> 'customWorkout' ->> 'name', '') <> 'PLAN DE ENTRENAMIENTO V.I.P ONE'

UNION ALL
-- I5: profile entitlement flags agree with the subscriptions table (the UI reads the profile).
SELECT 'I5 profile flag disagrees with subscriptions', p.email,
       'has_active_subscription=' || p.has_active_subscription || ' active_sub=' || (a.user_id IS NOT NULL)
FROM public.profiles p LEFT JOIN active_sub a ON a.user_id = p.id
WHERE p.has_active_subscription IS DISTINCT FROM (a.user_id IS NOT NULL)

UNION ALL
-- I6: enrolled emails are normalized (claim matches on lower(trim(email))).
SELECT 'I6 enrollment email not normalized', e.email, ''
FROM public.reto_enrollments e
WHERE e.email <> lower(btrim(e.email))

UNION ALL
-- Info (not a failure): enrolled participants who have not logged in yet.
SELECT 'INFO reto enrolled, not claimed yet', e.email, e.created_at::date::text
FROM public.reto_enrollments e
WHERE e.claimed_by IS NULL

ORDER BY 1, 2;

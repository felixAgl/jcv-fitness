-- STAGING ONLY. Never run against production (project chqgylghpuzcqzkbuhsk).
-- Gives one account full access for testing: trainer/admin agenda plus an
-- active PLAN_PREMIUM subscription that does not expire in practice.
-- Prerequisite: the account has signed in once on staging so auth.users and
-- public.profiles have its row. Run as service_role / in the SQL editor.
-- Idempotent: re-running leaves the same state.

DO $$
DECLARE
  target_email constant text := 'fagal142010@gmail.com';
  target_id uuid;
BEGIN
  SELECT id INTO target_id FROM public.profiles WHERE email = target_email;
  IF target_id IS NULL THEN
    RAISE EXCEPTION 'No profile for %: sign in once on staging first', target_email;
  END IF;

  UPDATE public.profiles
  SET is_trainer = true,
      has_active_subscription = true,
      current_plan = 'PLAN_PREMIUM',
      subscription_end_date = '2099-12-31T23:59:59Z',
      updated_at = now()
  WHERE id = target_id;

  -- One active subscription row; has_active_subscription() reads this table.
  IF NOT EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = target_id AND status = 'active' AND end_date > now()
  ) THEN
    INSERT INTO public.subscriptions (user_id, plan_type, status, end_date, payment_reference, amount_paid)
    VALUES (target_id, 'PLAN_PREMIUM', 'active', '2099-12-31T23:59:59Z', 'staging-superuser', 0);
  END IF;
END $$;

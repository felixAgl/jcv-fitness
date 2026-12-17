-- Reto 60 Pro Max (2026-12-17 -> 2027-02-17).
-- Trainers enroll buyers by email; an enrolled user claims an active
-- subscription that ends when the challenge ends. Payment happens outside the app.

-- is_trainer gates trainer-only data (agenda admin, reto enrollments), so
-- clients must not be able to set it on their own profile. Extends the
-- entitlement guard from 20260718120000_security_rls_lockdown.sql.
CREATE OR REPLACE FUNCTION public.protect_profile_entitlements()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND (
        NEW.has_active_subscription IS DISTINCT FROM OLD.has_active_subscription
     OR NEW.current_plan            IS DISTINCT FROM OLD.current_plan
     OR NEW.subscription_end_date   IS DISTINCT FROM OLD.subscription_end_date
     OR NEW.is_trainer              IS DISTINCT FROM OLD.is_trainer
  ) THEN
    RAISE EXCEPTION 'profiles: entitlement columns (has_active_subscription, current_plan, subscription_end_date, is_trainer) are managed by the service only';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.reto_enrollments (
  email       text PRIMARY KEY CHECK (email = lower(btrim(email)) AND email LIKE '%_@_%'),
  created_by  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  claimed_by  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  claimed_at  timestamptz
);

ALTER TABLE public.reto_enrollments ENABLE ROW LEVEL SECURITY;

-- Only trainers manage the list. Participants never read it directly.
DROP POLICY IF EXISTS "Trainers manage reto enrollments" ON public.reto_enrollments;
CREATE POLICY "Trainers manage reto enrollments"
  ON public.reto_enrollments FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_trainer))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_trainer));

-- Grants the challenge subscription to the caller when their email is enrolled.
-- Idempotent: returns true when the caller has (or now has) challenge access.
CREATE OR REPLACE FUNCTION public.claim_reto_access()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_email text;
  v_ref   text;
  v_end   constant timestamptz := '2027-02-17 23:59:59-05';
BEGIN
  IF v_uid IS NULL OR now() >= v_end THEN
    RETURN FALSE;
  END IF;

  -- Only a confirmed email proves the caller owns the enrolled address.
  SELECT lower(u.email) INTO v_email FROM auth.users u WHERE u.id = v_uid AND u.email_confirmed_at IS NOT NULL;
  IF v_email IS NULL OR NOT EXISTS (SELECT 1 FROM public.reto_enrollments e WHERE e.email = v_email) THEN
    RETURN FALSE;
  END IF;

  v_ref := 'reto-60-pro-max:' || v_uid::text;

  IF NOT EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = v_uid AND s.payment_reference = v_ref) THEN
    INSERT INTO public.subscriptions (user_id, plan_type, status, end_date, payment_reference, amount_paid)
    VALUES (v_uid, 'PLAN_PRO', 'active', v_end, v_ref, 0);

    -- Never shorten or downgrade access the user already has from a paid plan.
    UPDATE public.profiles
    SET has_active_subscription = true,
        current_plan = CASE
          WHEN has_active_subscription AND subscription_end_date > now() AND current_plan IS NOT NULL THEN current_plan
          ELSE 'PLAN_PRO' END,
        subscription_end_date = GREATEST(COALESCE(subscription_end_date, v_end), v_end),
        updated_at = now()
    WHERE id = v_uid;
  END IF;

  UPDATE public.reto_enrollments
  SET claimed_by = v_uid, claimed_at = COALESCE(claimed_at, now())
  WHERE email = v_email;

  RETURN TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_reto_access() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.claim_reto_access() TO authenticated;

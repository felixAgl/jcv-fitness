-- Serialize concurrent claim_reto_access() calls for the same enrollment.
-- Sign-in can fire the claim twice in parallel; without a lock both calls saw
-- no subscription and each inserted one. Locking the enrollment row makes the
-- second call wait and then find the first call's subscription.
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
  IF v_email IS NULL THEN
    RETURN FALSE;
  END IF;

  PERFORM 1 FROM public.reto_enrollments e WHERE e.email = v_email FOR UPDATE;
  IF NOT FOUND THEN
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

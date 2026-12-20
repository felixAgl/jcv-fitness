CREATE OR REPLACE FUNCTION book_slot(
  p_slot_id    UUID,
  p_start_time TIME DEFAULT NULL,
  p_end_time   TIME DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_slot       training_slots;
  v_booking_id UUID;
BEGIN
  SELECT * INTO v_slot
  FROM training_slots
  WHERE id = p_slot_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Slot no encontrado');
  END IF;

  -- Guard restored: cancelled/completed slots are not bookable.
  IF v_slot.status != 'active' THEN
    RETURN json_build_object('error', 'Slot no disponible');
  END IF;

  IF COALESCE(p_start_time, v_slot.start_time) < v_slot.start_time
     OR COALESCE(p_end_time, v_slot.end_time) > v_slot.end_time
     OR COALESCE(p_start_time, v_slot.start_time) >= COALESCE(p_end_time, v_slot.end_time) THEN
    RETURN json_build_object('error', 'Horario fuera del intervalo disponible');
  END IF;

  -- Check the selected hour after taking the lock, not the entire slot or UTC date.
  IF ((v_slot.slot_date + COALESCE(p_start_time, v_slot.start_time))
      AT TIME ZONE 'America/Bogota') <= clock_timestamp() THEN
    RETURN json_build_object('error', 'Esta sesión ya comenzó');
  END IF;

  IF v_slot.booked_count >= v_slot.max_capacity THEN
    RETURN json_build_object('error', 'Este horario esta lleno');
  END IF;

  -- Insert a fresh booking, OR revive a previously-cancelled one for the same
  -- (slot_id, user_id). The DO UPDATE only fires when the existing row is
  -- 'cancelled'; if it is already 'confirmed' the predicate fails, no row is
  -- returned, and v_booking_id stays NULL -> we return an explicit error.
  INSERT INTO bookings (slot_id, user_id, status, booked_start_time, booked_end_time)
  VALUES (
    p_slot_id,
    auth.uid(),
    'confirmed',
    COALESCE(p_start_time, v_slot.start_time),
    COALESCE(p_end_time,   v_slot.end_time)
  )
  ON CONFLICT (slot_id, user_id) DO UPDATE
    SET status            = 'confirmed',
        booked_start_time = EXCLUDED.booked_start_time,
        booked_end_time   = EXCLUDED.booked_end_time
    WHERE bookings.status = 'cancelled'
  RETURNING id INTO v_booking_id;

  IF v_booking_id IS NOT NULL THEN
    UPDATE training_slots
    SET booked_count = booked_count + 1
    WHERE id = p_slot_id;

    RETURN json_build_object('success', true, 'booking_id', v_booking_id);
  END IF;

  -- No id returned => the user already has a confirmed booking on this slot.
  RETURN json_build_object('error', 'Ya tienes este horario reservado');
END;
$$;

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WeekCalendar } from "../WeekCalendar";
import { MyBookingsList } from "../MyBookingsList";
import type { TrainingSlot } from "../../types";

afterEach(() => {
  vi.useRealTimers();
});

it("shows future hours only and rechecks an open picker at click time", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-18T15:30:00Z"));
  const slot: TrainingSlot = {
    id: "1", title: "Training", slot_date: "2026-12-18", start_time: "09:00", end_time: "13:00",
    status: "active", trainer_id: "t", max_capacity: 1, booked_count: 0, created_at: "",
  };
  const toggle = vi.fn();
  render(<WeekCalendar mode="client" canBook weekDays={[new Date(2026, 11, 18)]}
    slots={[slot, { ...slot, id: "2", title: "Past", end_time: "10:00" }]} onSlotToggle={toggle} />);
  expect(screen.queryByText("Past")).not.toBeInTheDocument();
  fireEvent.click(screen.getByText("Training"));
  expect(screen.queryByRole("button", { name: /^10:00 am/ })).not.toBeInTheDocument();
  vi.setSystemTime(new Date("2026-12-18T16:00:00Z"));
  fireEvent.click(screen.getByRole("button", { name: /^11:00 am/ }));
  expect(toggle).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Training"));
  fireEvent.click(screen.getByRole("button", { name: /^12:00 pm/ }));
  expect(toggle).toHaveBeenCalledWith({ ...slot, start_time: "12:00", end_time: "13:00" });
});

it("uses neutral Spanish for the empty bookings list", () => {
  render(<MyBookingsList bookings={[]} onCancel={vi.fn()} />);
  expect(screen.getByText("No tienes próximas reservas")).toBeInTheDocument();
});

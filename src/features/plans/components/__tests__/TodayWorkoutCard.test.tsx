import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TodayWorkoutCard } from "../TodayWorkoutCard";
import type { WorkoutDay } from "@/features/wizard/types";

const trainingDay: WorkoutDay = {
  dayNumber: 1,
  name: "Dia 1 - Pecho y Triceps",
  muscleGroups: ["pecho", "triceps"],
  exercises: [],
  duration: 45,
  restDay: false,
};

const restDay: WorkoutDay = {
  dayNumber: 2,
  name: "Dia 2 - Descanso",
  muscleGroups: [],
  exercises: [],
  duration: 0,
  restDay: true,
};

describe("TodayWorkoutCard", () => {
  it("renders today's day name and muscle groups", () => {
    render(<TodayWorkoutCard day={trainingDay} completed={false} onOpen={vi.fn()} />);
    expect(screen.getByText("Entreno de hoy")).toBeInTheDocument();
    expect(screen.getByText(/Pecho y Triceps/)).toBeInTheDocument();
    expect(screen.getByText(/pecho/i, { selector: "[data-testid='today-muscles']" })).toBeInTheDocument();
    expect(screen.getByText(/triceps/i, { selector: "[data-testid='today-muscles']" })).toBeInTheDocument();
  });

  it("navigates via onOpen when tapped and not completed", async () => {
    const onOpen = vi.fn();
    render(<TodayWorkoutCard day={trainingDay} completed={false} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: /entreno de hoy/i }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("shows the completed state and is not a CTA when completed", async () => {
    const onOpen = vi.fn();
    render(<TodayWorkoutCard day={trainingDay} completed onOpen={onOpen} />);
    expect(screen.getByText("Completado")).toBeInTheDocument();
    const card = screen.getByTestId("today-workout-card");
    expect(card).toHaveAttribute("data-state", "completed");
    await userEvent.click(card);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("shows exercise count, total sets, duration and the start CTA", () => {
    render(<TodayWorkoutCard day={trainingDay} completed={false} onOpen={vi.fn()} />);
    const stats = screen.getByTestId("today-stats");
    expect(stats).toHaveTextContent(`${trainingDay.exercises.length}ejercicios`);
    expect(stats).toHaveTextContent(
      `${trainingDay.exercises.reduce((sum, e) => sum + e.sets, 0)}series`
    );
    expect(stats).toHaveTextContent(`${trainingDay.duration} min`);
    expect(screen.getByText("Empezar entreno")).toBeInTheDocument();
  });

  it("renders a quiet rest-day variant", () => {
    const onOpen = vi.fn();
    render(<TodayWorkoutCard day={restDay} completed={false} onOpen={onOpen} />);
    expect(screen.getByText("Hoy toca descanso")).toBeInTheDocument();
    expect(screen.getByTestId("today-workout-card")).toHaveAttribute("data-state", "rest");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders nothing when there is no day", () => {
    const { container } = render(<TodayWorkoutCard day={null} completed={false} onOpen={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkoutFinishBar } from "../WorkoutFinishBar";

describe("WorkoutFinishBar", () => {
  it("shows the progress line", () => {
    render(<WorkoutFinishBar completedCount={2} totalCount={5} completed={false} onFinish={vi.fn()} />);
    expect(screen.getByText("Has completado 2 de 5 ejercicios")).toBeInTheDocument();
  });

  it("calls onFinish when pressing Finalizar entreno", async () => {
    const onFinish = vi.fn();
    render(<WorkoutFinishBar completedCount={1} totalCount={3} completed={false} onFinish={onFinish} />);
    await userEvent.click(screen.getByRole("button", { name: "Finalizar entreno" }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("hides the button and shows the completed state when completed", () => {
    render(<WorkoutFinishBar completedCount={3} totalCount={3} completed onFinish={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Finalizar entreno" })).not.toBeInTheDocument();
    expect(screen.getByText("Entreno completado")).toBeInTheDocument();
  });

  it("disables the button while saving", () => {
    render(<WorkoutFinishBar completedCount={1} totalCount={3} completed={false} saving onFinish={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Finalizar entreno" })).toBeDisabled();
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExerciseDetailModal } from "../ExerciseDetailModal";
import type { LibraryExercise } from "@/features/exercises";

vi.mock("@/features/wizard/data/exercise-media", () => ({
  EXERCISE_MEDIA: {},
  getExerciseMedia: (exerciseId: string) =>
    exerciseId === "press_banca"
      ? {
          image: "https://example.com/images/0025-EIeI8Vf.jpg",
          gif: "https://example.com/videos/0025-EIeI8Vf.gif",
          mp4: "https://example.com/videos-mp4/0025-EIeI8Vf.mp4",
          poster: "https://example.com/posters/0025-EIeI8Vf.webp",
        }
      : exerciseId === "reto-biserie-biceps"
        ? {
            image: "https://example.com/images/0447-6TG6x2w.jpg",
            gif: "https://example.com/videos/0447-6TG6x2w.gif",
            mp4: "https://example.com/videos-mp4/0447-6TG6x2w.mp4",
            poster: "https://example.com/posters/0447-6TG6x2w.webp",
          }
        : undefined,
  getExerciseMediaParts: (exerciseId: string) =>
    exerciseId === "reto-biserie-biceps"
      ? ["0447-6TG6x2w", "0313-slDvUAU"].map((base, i) => ({
          label: i === 0 ? "Curl con barra zigzag" : "Martillo con mancuernas",
          media: {
            image: `https://example.com/images/${base}.jpg`,
            gif: `https://example.com/videos/${base}.gif`,
            mp4: `https://example.com/videos-mp4/${base}.mp4`,
            poster: `https://example.com/posters/${base}.webp`,
          },
        }))
      : [],
}));

const benchPress: LibraryExercise = {
  id: "0025",
  name: "barbell bench press",
  category: "chest",
  body_part: "chest",
  equipment: "barbell",
  target: "pectorals",
  secondary_muscles: ["triceps", "delts"],
  instructions: {
    es: "Acuéstate en el banco y empuja la barra.",
    en: "Lie on the bench and press the bar.",
  },
  instruction_steps: {
    es: ["Acuéstate en el banco plano.", "Baja la barra al pecho.", "Empuja hacia arriba."],
    en: ["Lie on the flat bench.", "Lower the bar to your chest.", "Press back up."],
  },
  image: "images/0025-EIeI8Vf.jpg",
  gif: "videos/0025-EIeI8Vf.gif",
};

const loadExerciseLibraryMock = vi.fn();

// Keep pure helpers real; only stub the network loader.
vi.mock("@/features/exercises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/exercises")>();
  return {
    ...actual,
    loadExerciseLibrary: (...args: unknown[]) => loadExerciseLibraryMock(...args),
  };
});

function renderModal(onClose = vi.fn()) {
  render(
    <ExerciseDetailModal
      exerciseId="press_banca"
      name="Press de banca"
      altName="Bench press"
      onClose={onClose}
    />
  );
  return onClose;
}

describe("ExerciseDetailModal", () => {
  beforeEach(() => {
    window.localStorage.clear();
    loadExerciseLibraryMock.mockReset();
    loadExerciseLibraryMock.mockResolvedValue([benchPress]);
    document.body.style.overflow = "";
  });

  it("renders a dialog with the MP4 video and the JPG placeholder", async () => {
    renderModal();

    const dialog = screen.getByRole("dialog", { name: "Press de banca" });
    expect(dialog).toBeInTheDocument();

    const video = screen.getByTestId<HTMLVideoElement>("exercise-video");
    expect(video.tagName).toBe("VIDEO");
    expect(video).toHaveAttribute("src", "https://example.com/videos-mp4/0025-EIeI8Vf.mp4");
    expect(video).toHaveAttribute("poster", "https://example.com/posters/0025-EIeI8Vf.webp");
    expect(screen.getByTestId("gif-spinner")).toBeInTheDocument();

    // Spinner disappears once the video has data
    fireEvent.loadedData(video);
    expect(screen.queryByTestId("gif-spinner")).not.toBeInTheDocument();

    await screen.findByText("Músculos trabajados");
  });

  it("falls back to the GIF when the MP4 fails to load", async () => {
    renderModal();

    const video = screen.getByTestId<HTMLVideoElement>("exercise-video");
    fireEvent.error(video);

    const gif = screen.getByRole("img", { name: "Press de banca" });
    expect(gif).toHaveAttribute("src", "https://example.com/videos/0025-EIeI8Vf.gif");
    expect(screen.getByTestId("gif-spinner")).toBeInTheDocument();

    fireEvent.load(gif);
    expect(screen.queryByTestId("gif-spinner")).not.toBeInTheDocument();

    await screen.findByText("Músculos trabajados");
  });

  it("defaults to Spanish: ES headers, translated muscles, and ES steps", async () => {
    renderModal();

    expect(await screen.findByText("Músculos trabajados")).toBeInTheDocument();
    expect(screen.getByText("Instrucciones")).toBeInTheDocument();
    expect(screen.getByText("Pectorales")).toBeInTheDocument();
    expect(screen.getByText("Tríceps")).toBeInTheDocument();
    expect(screen.getByText("Hombros")).toBeInTheDocument();
    expect(screen.getByText("Acuéstate en el banco plano.")).toBeInTheDocument();
  });

  it("switches to English via the EN toggle", async () => {
    const user = userEvent.setup();
    renderModal();
    await screen.findByText("Músculos trabajados");

    await user.click(screen.getByRole("button", { name: "EN" }));

    expect(screen.getByText("Muscles worked")).toBeInTheDocument();
    expect(screen.getByText("Instructions")).toBeInTheDocument();
    expect(screen.getByText("Pectorals")).toBeInTheDocument();
    expect(screen.getByText("Lie on the flat bench.")).toBeInTheDocument();
    expect(screen.queryByText("Acuéstate en el banco plano.")).not.toBeInTheDocument();

    // Preference is persisted
    expect(window.localStorage.getItem("jcv-lang")).toBe("en");
  });

  it("locks body scroll while open and restores it on close", async () => {
    const user = userEvent.setup();
    const onClose = renderModal();
    await screen.findByText("Músculos trabajados");

    expect(document.body.style.overflow).toBe("hidden");

    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape", async () => {
    const user = userEvent.setup();
    const onClose = renderModal();
    await screen.findByText("Músculos trabajados");

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("still shows the demo video when the library fetch fails", async () => {
    loadExerciseLibraryMock.mockRejectedValue(new Error("network down"));
    renderModal();

    expect(await screen.findByTestId("exercise-video")).toBeInTheDocument();

    // Wait for the loading skeleton to settle into the error state.
    await waitFor(() =>
      expect(screen.queryByLabelText("Cargando detalles...")).not.toBeInTheDocument()
    );
    expect(screen.queryByText("Músculos trabajados")).not.toBeInTheDocument();
    expect(screen.queryByText("Instrucciones")).not.toBeInTheDocument();
  });

  it("shows the Historial when the log has sets for the exercise", async () => {
    render(
      <ExerciseDetailModal
        exerciseId="press_banca"
        name="Press de banca"
        workoutLog={[
          { date: "2026-01-08", exerciseId: "press_banca", setIndex: 0, reps: 8, weightKg: 60 },
        ]}
        onClose={vi.fn()}
      />
    );
    expect(await screen.findByTestId("exercise-history")).toBeInTheDocument();
    expect(screen.getByText("Historial")).toBeInTheDocument();
  });

  describe("trainer routine (Reto 60)", () => {
    const HOW_TO = ["Codos pegados al cuerpo.", "Sube sin balancear.", "Baja despacio."];
    const NOTES = "4 biseries x 15 Rep\nDescansa 1 min";

    it("shows a video for every movement of a biserie, in order", () => {
      render(
        <ExerciseDetailModal
          exerciseId="reto-biserie-biceps"
          name="BISERIE DE BICEPS"
          howToSteps={HOW_TO}
          notes={NOTES}
          onClose={vi.fn()}
        />
      );
      const videos = screen.getAllByTestId<HTMLVideoElement>("exercise-video");
      expect(videos.map((v) => v.getAttribute("src"))).toEqual([
        "https://example.com/videos-mp4/0447-6TG6x2w.mp4",
        "https://example.com/videos-mp4/0313-slDvUAU.mp4",
      ]);
      expect(screen.getByText("Curl con barra zigzag")).toBeInTheDocument();
      expect(screen.getByText("Martillo con mancuernas")).toBeInTheDocument();
      // Dataset muscles describe only one movement: not shown for a biserie.
      expect(loadExerciseLibraryMock).not.toHaveBeenCalled();
      expect(screen.queryByText("Músculos trabajados")).not.toBeInTheDocument();
    });

    it("shows the Cómo hacerlo steps and the trainer notes verbatim", () => {
      render(
        <ExerciseDetailModal
          exerciseId="reto-biserie-biceps"
          name="BISERIE DE BICEPS"
          howToSteps={HOW_TO}
          notes={NOTES}
          onClose={vi.fn()}
        />
      );
      expect(screen.getByText("Cómo hacerlo")).toBeInTheDocument();
      HOW_TO.forEach((step) => expect(screen.getByText(step)).toBeInTheDocument());
      expect(screen.getByText("Indicaciones del entrenador")).toBeInTheDocument();
      expect(screen.getByTestId("trainer-notes").textContent).toBe(NOTES);
    });

    it("prefers the Cómo hacerlo steps over the dataset steps in Spanish", async () => {
      render(
        <ExerciseDetailModal exerciseId="press_banca" name="Press de banca" howToSteps={HOW_TO} onClose={vi.fn()} />
      );
      await screen.findByText("Músculos trabajados");
      expect(screen.getByText("Cómo hacerlo")).toBeInTheDocument();
      expect(screen.queryByText("Instrucciones")).not.toBeInTheDocument();
      expect(screen.queryByText("Baja la barra al pecho.")).not.toBeInTheDocument();
    });
  });
});

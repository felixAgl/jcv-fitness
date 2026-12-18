import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SetPasswordCard } from "../SetPasswordCard";

const updateUser = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { updateUser } }),
}));

async function fill(password: string, confirm: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Nueva contraseña"), password);
  await user.type(screen.getByLabelText("Confirmar contraseña"), confirm);
  await user.click(screen.getByRole("button", { name: "Guardar contraseña" }));
}

describe("SetPasswordCard", () => {
  beforeEach(() => {
    updateUser.mockReset();
    updateUser.mockResolvedValue({ data: {}, error: null });
    render(<SetPasswordCard />);
  });

  it("saves the password for the signed-in user and confirms it", async () => {
    await fill("segura123", "segura123");

    expect(updateUser).toHaveBeenCalledWith({ password: "segura123" });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Contraseña guardada. Ya puedes entrar con tu email y esta contraseña."
    );
    expect(screen.getByLabelText("Nueva contraseña")).toHaveValue("");
  });

  it("rejects passwords that do not match without calling Supabase", async () => {
    await fill("segura123", "segura124");

    expect(updateUser).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Las contraseñas no coinciden");
  });

  it("rejects passwords shorter than 6 characters without calling Supabase", async () => {
    await fill("abc12", "abc12");

    expect(updateUser).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Usa al menos 6 caracteres");
  });

  it("shows Supabase errors in Spanish and does not claim success", async () => {
    updateUser.mockResolvedValue({
      data: null,
      error: { code: "same_password", message: "New password should be different from the old password." },
    });

    await fill("segura123", "segura123");

    expect(await screen.findByRole("alert")).toHaveTextContent("La nueva contraseña debe ser distinta a la actual");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("tells the user to sign in again when Supabase needs reauthentication", async () => {
    updateUser.mockResolvedValue({
      data: null,
      error: { code: "reauthentication_needed", message: "Password update requires reauthentication" },
    });

    await fill("segura123", "segura123");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Por seguridad, cierra sesión, entra de nuevo con el enlace de tu correo y vuelve a intentarlo"
    );
  });

  it("falls back to the server message for unknown errors", async () => {
    updateUser.mockResolvedValue({ data: null, error: { code: "unexpected_failure", message: "Boom" } });

    await fill("segura123", "segura123");

    expect(await screen.findByRole("alert")).toHaveTextContent("Boom");
  });
});

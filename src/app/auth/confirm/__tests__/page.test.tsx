import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";

const replace = vi.fn();
const push = vi.fn();
const router = { replace, push };
let params = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => params,
}));

const verifyOtp = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { verifyOtp } }),
}));

import AuthConfirmPage from "../page";

describe("/auth/confirm", () => {
  beforeEach(() => {
    replace.mockReset();
    push.mockReset();
    verifyOtp.mockReset();
  });

  it("does not consume the token until the user clicks, then verifies and goes to the dashboard", async () => {
    params = new URLSearchParams({ token_hash: "pkce_123", type: "email" });
    verifyOtp.mockResolvedValue({ error: null });
    render(<AuthConfirmPage />);

    const button = await screen.findByRole("button", { name: "Confirmar acceso" });
    expect(verifyOtp).not.toHaveBeenCalled();

    fireEvent.click(button);

    await waitFor(() =>
      expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "pkce_123", type: "email" })
    );
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("shows the expired-link error with a working retry link when verification fails", async () => {
    params = new URLSearchParams({ token_hash: "pkce_123", type: "email" });
    verifyOtp.mockResolvedValue({ error: { message: "Email link is invalid or has expired" } });
    render(<AuthConfirmPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Confirmar acceso" }));

    expect(await screen.findByText("Enlace expirado")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Solicitar nuevo enlace" })).toHaveAttribute(
      "href",
      "/?login=1"
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows an error when the link has no token_hash", async () => {
    params = new URLSearchParams();
    render(<AuthConfirmPage />);

    expect(await screen.findByText("Error de autenticacion")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirmar acceso" })).toBeNull();
  });
});

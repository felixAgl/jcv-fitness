import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

const replace = vi.fn();
const push = vi.fn();
const router = { replace, push };
let params = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => params,
}));

const exchangeCodeForSession = vi.fn();
const getSession = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { exchangeCodeForSession, getSession } }),
}));

import AuthCallbackPage from "../page";

describe("/auth/callback", () => {
  beforeEach(() => {
    replace.mockReset();
    push.mockReset();
    exchangeCodeForSession.mockReset();
    getSession.mockReset();
    getSession.mockResolvedValue({ data: { session: null } });
    localStorage.clear();
  });

  it("forwards token_hash email links to /auth/confirm without exchanging a code", async () => {
    params = new URLSearchParams({ token_hash: "abc123", type: "email" });
    render(<AuthCallbackPage />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/auth/confirm?token_hash=abc123&type=email"));
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("shows the expired-link message for an expired email link and never links to /login", async () => {
    params = new URLSearchParams({
      error: "access_denied",
      error_code: "otp_expired",
      error_description: "Email link is invalid or has expired",
    });
    render(<AuthCallbackPage />);

    expect(await screen.findByText("Enlace expirado")).toBeInTheDocument();
    const retry = screen.getByRole("link", { name: "Solicitar nuevo enlace" });
    expect(retry).toHaveAttribute("href", "/?login=1");
    expect(document.querySelector('a[href="/login"]')).toBeNull();
  });

  it("goes to the dashboard when the code exchange fails but a session already exists", async () => {
    params = new URLSearchParams({ code: "abc" });
    exchangeCodeForSession.mockResolvedValue({
      error: { message: "invalid request: both auth code and code verifier should be non-empty" },
    });
    getSession.mockResolvedValue({ data: { session: { access_token: "t" } } });
    render(<AuthCallbackPage />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect(screen.queryByText("Navegador diferente detectado")).toBeNull();
  });

  it("offers a new link from this browser when the PKCE verifier is missing", async () => {
    params = new URLSearchParams({ code: "abc" });
    exchangeCodeForSession.mockResolvedValue({
      error: { message: "invalid request: both auth code and code verifier should be non-empty" },
    });
    render(<AuthCallbackPage />);

    expect(await screen.findByText("Navegador diferente detectado")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Solicitar nuevo enlace" })).toHaveAttribute(
      "href",
      "/?login=1"
    );
    expect(replace).not.toHaveBeenCalled();
  });
});

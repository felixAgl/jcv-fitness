import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";

const router = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

let isAuthenticated = false;
vi.mock("@/features/auth", () => ({
  useAuth: () => ({ isAuthenticated, signOut: vi.fn() }),
  AuthModal: ({ isOpen, defaultMode }: { isOpen: boolean; defaultMode?: string }) =>
    isOpen ? <div data-testid="auth-modal">{defaultMode}</div> : null,
}));

vi.mock("@/features/shared/hooks/useLanguage", () => ({
  useLanguage: () => ({ lang: "es", setLang: vi.fn() }),
}));

import { Header } from "../Header";

describe("Header ?login=1", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
    isAuthenticated = false;
  });

  it("opens the login modal when the URL has ?login=1", () => {
    window.history.replaceState(null, "", "/?login=1");
    render(<Header />);
    expect(screen.getByTestId("auth-modal")).toHaveTextContent("login");
  });

  it("keeps the modal closed without the param", () => {
    render(<Header />);
    expect(screen.queryByTestId("auth-modal")).toBeNull();
  });

  it("does not open the modal for a logged-in user", () => {
    isAuthenticated = true;
    window.history.replaceState(null, "", "/?login=1");
    render(<Header />);
    expect(screen.queryByTestId("auth-modal")).toBeNull();
  });
});

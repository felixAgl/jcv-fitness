import { describe, it, expect, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";

const replace = vi.fn();
const router = { replace, push: vi.fn() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

import LoginPage from "../page";

describe("/login", () => {
  it("redirects to the home page with the login modal open", async () => {
    render(<LoginPage />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/?login=1"));
  });
});

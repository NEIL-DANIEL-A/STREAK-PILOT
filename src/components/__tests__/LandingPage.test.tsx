import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import LandingPage from "@/app/page";
import { StreakPilotProvider } from "@/components/providers/StreakPilotProvider";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

describe("LandingPage", () => {
  it("renders the StreakPilot tagline and primary CTAs", () => {
    render(
      <StreakPilotProvider>
        <LandingPage />
      </StreakPilotProvider>
    );

    expect(screen.getByRole("heading", { name: /all 21 Builder Center badges/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start tracking" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try the demo" })).toBeInTheDocument();
  });
});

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

    expect(
      screen.getByText(/Never lose an achievement to a forgotten task/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Get Started Free/i)).toBeInTheDocument();
    expect(screen.getByText(/Try Interactive Demo/i)).toBeInTheDocument();
  });
});

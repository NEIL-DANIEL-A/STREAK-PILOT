import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import DashboardPage from "@/app/dashboard/page";
import ChallengesPage from "@/app/challenges/page";
import {
  StreakPilotProvider,
  useStreakPilot,
} from "@/components/providers/StreakPilotProvider";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/dashboard",
}));

function AutoDemoWrapper({ children }: { children: React.ReactNode }) {
  const { enterDemoMode, isDemoMode } = useStreakPilot();
  useEffect(() => {
    if (!isDemoMode) {
      enterDemoMode();
    }
  }, [enterDemoMode, isDemoMode]);
  return <>{children}</>;
}

describe("Dashboard & Challenges Interactive Workflows", () => {
  it("renders demo dashboard and updates on one-click task completion", async () => {
    render(
      <StreakPilotProvider>
        <AutoDemoWrapper>
          <DashboardPage />
        </AutoDemoWrapper>
      </StreakPilotProvider>
    );

    expect(await screen.findByText(/Welcome back, Alex Rivera/i)).toBeInTheDocument();
    expect(screen.getByText("27d")).toBeInTheDocument();

    const completeBtn = screen.getByRole("button", {
      name: /Mark Daily Builder Center Login complete/i,
    });
    fireEvent.click(completeBtn);

    expect(
      await screen.findByText(/Recorded completion for "Daily Builder Center Login"/i)
    ).toBeInTheDocument();
  });

  it("renders Challenges page with AWS Builder Center template and pause/resume toggle", async () => {
    render(
      <StreakPilotProvider>
        <AutoDemoWrapper>
          <ChallengesPage />
        </AutoDemoWrapper>
      </StreakPilotProvider>
    );

    expect(await screen.findByText("Challenge Templates")).toBeInTheDocument();
    expect(screen.getAllByText(/AWS Builder Center Student Rewards/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Verify Rules")).toBeInTheDocument();

    const pauseButtons = screen.getAllByRole("button", { name: /Pause/i });
    fireEvent.click(pauseButtons[0]);

    expect(await screen.findByRole("button", { name: /Resume/i })).toBeInTheDocument();
  });
});

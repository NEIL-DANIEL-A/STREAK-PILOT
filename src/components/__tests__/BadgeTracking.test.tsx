import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import BadgesPage from "@/app/badges/page";
import DashboardPage from "@/app/dashboard/page";
import { StreakPilotProvider, useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { BADGES } from "@/lib/engine";
import { BADGE_GROUPS } from "@/components/badges/BadgeGroupCard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/dashboard",
}));

function Demo({ children }: { children: React.ReactNode }) {
  const { enterDemoMode, isDemoMode } = useStreakPilot();
  useEffect(() => {
    if (!isDemoMode) enterDemoMode();
  }, [enterDemoMode, isDemoMode]);
  return <>{children}</>;
}

const show = (page: React.ReactNode) =>
  render(
    <StreakPilotProvider>
      <Demo>{page}</Demo>
    </StreakPilotProvider>
  );

describe("Badge tracking", () => {
  it("gives every badge exactly one place to enter it", () => {
    expect(BADGE_GROUPS.flatMap((g) => g.badgeIds).sort()).toEqual(BADGES.map((b) => b.id).sort());
  });

  it("ticks a task on Today", async () => {
    show(<DashboardPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Mark Visit Builder Center complete" }));
    expect(
      await screen.findByText('Recorded completion for "Visit Builder Center"')
    ).toBeInTheDocument();
  });

  it("saves a typed streak and toggles a one-off badge", async () => {
    show(<BadgesPage />);
    const input = await screen.findByLabelText("Visit streak: current days");
    fireEvent.change(input, { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const tier45 = await screen.findByRole("button", { name: /45-Day Visit Streak/ });
    expect(tier45).toHaveAttribute("aria-pressed", "true");

    const unknown = screen.getByRole("button", { name: /Single Checkmark/ });
    fireEvent.click(unknown);
    expect(unknown).toHaveAttribute("aria-pressed", "true");
  });
});

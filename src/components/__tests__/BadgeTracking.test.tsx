import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import BadgesPage from "@/app/badges/page";
import DashboardPage from "@/app/dashboard/page";
import { StreakPilotProvider } from "@/components/providers/StreakPilotProvider";
import { BADGES } from "@/lib/engine";
import { BADGE_GROUPS } from "@/components/badges/BadgeGroupCard";
import { resetFakeBackend } from "./fakeBackend";

vi.mock("@/lib/amplify/client", async () => (await import("./fakeBackend")).clientMock);
vi.mock("@/lib/data/repository", async (original) => ({
  ...(await original<typeof import("@/lib/data/repository")>()),
  fetchUserWorkspaceData: (await import("./fakeBackend")).fetchWorkspace,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/dashboard",
}));

const show = (page: React.ReactNode) => render(<StreakPilotProvider>{page}</StreakPilotProvider>);

describe("Badge tracking", () => {
  beforeEach(resetFakeBackend);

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

  it("takes a tick back", async () => {
    show(<DashboardPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Mark Visit Builder Center complete" }));
    fireEvent.click(await screen.findByRole("button", { name: "Undo Visit Builder Center" }));
    expect(
      await screen.findByRole("button", { name: "Mark Visit Builder Center complete" })
    ).toBeInTheDocument();
  });

  it("undoes the last edit on Badges", async () => {
    show(<BadgesPage />);
    const badge = await screen.findByRole("button", { name: /Single Checkmark/ });
    fireEvent.click(badge);
    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await screen.findByRole("button", { name: /Single Checkmark/, pressed: false });
  });

  it("saves a typed streak and toggles a one-off badge", async () => {
    show(<BadgesPage />);
    const input = await screen.findByLabelText("Visit streak: current days");
    fireEvent.change(input, { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const tier45 = await screen.findByRole("button", { name: /45-Day Visit Streak/ });
    await waitFor(() => expect(tier45).toHaveAttribute("aria-pressed", "true"));

    const unknown = screen.getByRole("button", { name: /Single Checkmark/ });
    fireEvent.click(unknown);
    await waitFor(() => expect(unknown).toHaveAttribute("aria-pressed", "true"));
  });
});

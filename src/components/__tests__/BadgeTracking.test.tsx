import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import BadgesPage from "@/app/badges/page";
import DashboardPage from "@/app/dashboard/page";
import { StreakPilotProvider } from "@/components/providers/StreakPilotProvider";
import { BADGES } from "@/lib/engine";
import { BADGE_ART } from "@/components/badges/badgeArt";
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

  it("has a drawing for every badge, and shows each badge once", async () => {
    expect(Object.keys(BADGE_ART).sort()).toEqual(BADGES.map((b) => b.id).sort());
    show(<BadgesPage />);
    await screen.findByRole("heading", { name: "1 badge earned" });
    for (const { name } of BADGES) {
      expect(screen.getAllByRole("listitem", { name: new RegExp(`^${name}: `) })).toHaveLength(1);
    }
  });

  it("shows the visit streak and what is left to the next badge", async () => {
    show(<DashboardPage />);
    expect(await screen.findByRole("heading", { name: "27 days straight" })).toBeInTheDocument();
    expect(screen.getByText("3 more to the 30-day badge")).toBeInTheDocument();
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

  const openEditor = async () =>
    fireEvent.click(await screen.findByRole("button", { name: "Update everything at once" }));

  it("cannot be edited from the badge tiles", async () => {
    show(<BadgesPage />);
    const card = await screen.findByRole("listitem", { name: "30-Day Visit Streak: not earned" });
    expect(card.querySelector("input, button")).toBeNull();
  });

  it("saves changes made in the editor, and can undo them", async () => {
    show(<BadgesPage />);
    await openEditor();
    fireEvent.click(screen.getByRole("checkbox", { name: /Poll Participant/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByRole("listitem", { name: "Poll Participant: earned" });

    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await screen.findByRole("listitem", { name: "Poll Participant: not earned" });
  });
});

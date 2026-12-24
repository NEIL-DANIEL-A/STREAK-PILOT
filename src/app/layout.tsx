import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import "./globals.css";
import { ThemeScript } from "@/components/layout/ThemeScript";
import { StreakPilotProvider } from "@/components/providers/StreakPilotProvider";

const sans = Instrument_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Amplify serves a prerendered page as plain HTML even when Next asks for its
// navigation data, and browsers keep that HTML for an hour, past the next
// release. Rendering on request avoids both.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "StreakPilot — Builder Center badge tracker",
  description:
    "Track all 21 AWS Builder Center badges and get reminded before a streak resets.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "StreakPilot",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${sans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeScript />
        <StreakPilotProvider>{children}</StreakPilotProvider>
      </body>
    </html>
  );
}

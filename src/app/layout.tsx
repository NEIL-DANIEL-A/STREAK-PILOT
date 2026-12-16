import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { StreakPilotProvider } from "@/components/providers/StreakPilotProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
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
    statusBarStyle: "black-translucent",
    title: "StreakPilot",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1120",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <StreakPilotProvider>{children}</StreakPilotProvider>
      </body>
    </html>
  );
}

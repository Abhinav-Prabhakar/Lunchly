import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "./components/AppShell";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["SOFT", "WONK", "opsz"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lunchly-flax.vercel.app"),
  title: {
    default: "Lunchly — know what comes home",
    template: "%s · Lunchly",
  },
  description:
    "Photograph a lunchbox and get a score, the foods most likely to come home untouched, and a five-day plan that fits the child.",
  applicationName: "Lunchly",
  keywords: [
    "lunchbox",
    "school lunch",
    "meal planning",
    "kids nutrition",
    "lunch ideas",
  ],
  openGraph: {
    title: "Lunchly — know what comes home",
    description:
      "One photo. A score, the likely leftovers, and a week of lunches that actually get eaten.",
    type: "website",
    siteName: "Lunchly",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lunchly — know what comes home",
    description:
      "One photo. A score, the likely leftovers, and a week of lunches that actually get eaten.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf7ec",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="font-sans">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TrackPageView from "@/components/TrackPageView";
import MobileBottomNav from "@/components/MobileBottomNav";
import PWARegister from "@/components/PWARegister";
import InstallPrompt from "@/components/InstallPrompt";
import { SITE_URL } from "@/lib/site";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "The Word of the Day — A Word for today. Faith for the journey.",
    template: "%s | The Word of the Day",
  },
  description:
    "Daily Scripture, reflection, and prayer to help you intentionally begin your day with God. Good morning, family.",
  openGraph: {
    type: "website",
    siteName: "The Word of the Day",
    title: "The Word of the Day",
    description: "A Word for today. Faith for the journey.",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Word of the Day",
    description: "A Word for today. Faith for the journey.",
  },
  // No explicit `icons` entry needed — src/app/favicon.ico (Next's
  // static-file convention) plus the new icon.tsx/apple-icon.tsx
  // (dynamic convention, for the PWA manifest's icon sizes) already
  // auto-generate every <link rel="icon"> tag.
};

export const viewport: Viewport = {
  themeColor: "#f7f3ec",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ivory text-charcoal">
        <TrackPageView />
        <PWARegister />
        <InstallPrompt />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-charcoal focus:px-4 focus:py-2 focus:text-ivory focus:text-sm"
        >
          Skip to content
        </a>
        <Header />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        {/* Clearance for the fixed mobile bottom nav — sits after the
            Footer (the actual bottom of scrollable content), not before
            it, so it never creates a gap mid-page. */}
        <div className="h-[72px] sm:hidden" aria-hidden="true" />
        <MobileBottomNav />
      </body>
    </html>
  );
}

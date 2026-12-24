import "./globals.css";
import Script from "next/script";
import { Metadata, Viewport } from "next";

// ⚡ 1. Import NextTopLoader
import NextTopLoader from 'nextjs-toploader';
import { Anek_Malayalam, Inter } from 'next/font/google';

import ScrollToTopButton from "@/components/layout/ScrollToTopButton";
import Navbar from "@/components/layout/Navbar";
import BottomNav from "@/components/layout/BottomNav";
import QuickReadButton from "@/components/ui/QuickReadButton";
import NewsTicker from "@/components/layout/NewsTicker";
import TopBannerAd from "@/components/ad/TopBannerAd";
import HideOn from "@/components/layout/HideOn";
import PageSkeleton from "@/components/layout/PageSkeleton";
import OfflineSupport from "@/components/layout/OfflineSupport";
import Footer from "@/components/layout/Footer";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, DEFAULT_OG_IMAGE, ADSENSE_CLIENT } from "@/lib/site";

// Variable font: weight + width axes. Headlines use a slightly condensed width (see .font-display in globals.css).
const anek = Anek_Malayalam({ 
  subsets: ['malayalam', 'latin'],
  axes: ['wdth'],
  variable: '--font-anek',
  display: 'swap',
});

// Interface and English text. Apple devices use their own SF Pro first (see --font-sans in globals.css).
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the dock sit above the iPhone home bar
  // No maximumScale: readers must be able to pinch-zoom (accessibility).
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Fides News | Thrissur Local Updates", template: "%s | Fides News" },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    siteName: SITE_NAME,
    locale: "ml_IN",
    type: "website",
    images: [{ url: DEFAULT_OG_IMAGE, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image" },
};

// Applies the saved (or system) theme before the page paints, so dark-mode readers never see a white flash.
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anek.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />

        {/* AdSense only loads once a real publisher ID is set in NEXT_PUBLIC_ADSENSE_CLIENT */}
        {ADSENSE_CLIENT && (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
            crossOrigin="anonymous"
            strategy="lazyOnload"
          />
        )}
      </head>
      <body className="relative flex min-h-screen flex-col bg-page text-fg antialiased">
        <a href="#content" className="sr-only z-[200] rounded-full bg-brand text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:px-5 focus:py-3">
          Skip to the news
        </a>
        <OfflineSupport />
        <PageSkeleton />

        {/* Thin brand-red progress bar while pages load */}
        <NextTopLoader color="#e3000f" height={2} showSpinner={false} shadow={false} />
        
        {/* Site header: not on Shorts (full-screen), the admin dashboard (own sidebar),
            or story pages (they have their own back/share bar - showing both stacked two headers) */}
        <HideOn exact={["/shorts"]} prefixes={["/dashboard", "/full-coverage", "/article"]}>
          <TopBannerAd />
          <Navbar />
          <NewsTicker />
        </HideOn>
        
        <main id="content" tabIndex={-1} className="w-full relative flex-grow outline-none">
          {children}
        </main>
        
        <HideOn exact={["/shorts"]} prefixes={["/dashboard"]}>
          <Footer />
          <aside aria-label="Shortcuts">
            <QuickReadButton />
            <ScrollToTopButton />
          </aside>
          <BottomNav />
        </HideOn>

      </body>
    </html>
  );
}
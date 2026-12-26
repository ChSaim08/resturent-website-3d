import type { Metadata, Viewport } from "next";
import { Gulzar, Imbue, Schibsted_Grotesk } from "next/font/google";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { ReserveProvider } from "@/components/reserve/reserve-provider";
import { PageKeeper } from "@/components/site/page-keeper";
import { PhoneBar } from "@/components/site/phone-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { FLAT_SCRIPT } from "@/lib/flat-script";
import "./globals.css";

const display = Imbue({
  variable: "--font-imbue",
  subsets: ["latin"],
  axes: ["opsz"],
});

const urdu = Gulzar({
  variable: "--font-gulzar",
  subsets: ["arabic"],
  weight: "400",
});

const text = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Set NEXT_PUBLIC_SITE_URL to the real address when the site goes online, so shared links find the picture.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: { type: "website", siteName: "Shaam", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  title: "Shaam | Charcoal grill and karahi on a Lahore rooftop",
  description:
    "An evening on a rooftop in old Lahore: skewers over charcoal, slow karahi, fresh naan and late chai. A fictional restaurant made as a portfolio project.",
};

export const viewport: Viewport = { themeColor: "#cfe0ea", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${urdu.variable} ${text.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: FLAT_SCRIPT }} />
      </head>
      <body>
        <PageKeeper />
        <noscript>
          <p className="bg-ink px-5 pt-20 pb-4 text-butter">Booking a table, the menu filters and the phone menu need JavaScript. Everything else works without it.</p>
        </noscript>
        <SmoothScroll />
        <ReserveProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
          <PhoneBar />
        </ReserveProvider>
      </body>
    </html>
  );
}

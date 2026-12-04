import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import Header from "@/components/Header";
import HeaderLoader from "@/components/HeaderLoader";
import Footer from "@/components/Footer";
import Entrance, { entranceScript } from "@/components/Entrance";
import Reveal from "@/components/Reveal";

// Your 2 fonts, same weights as the Figma text styles
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-bricolage",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-dm-sans",
});

export const metadata: Metadata = {
  // "%s" is filled by each page's own title, e.g. "About · Quality Hunt"
  title: { default: "Quality Hunt", template: "%s · Quality Hunt" },
  description: "Fashion finds and home fixes, checked before we recommend them.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the entrance script may add data-entrance before React loads
    <html lang="en" className={`${bricolage.variable} ${dmSans.variable}`} suppressHydrationWarning>
      <head>
        {/* decides, before the page paints, whether this is a first visit */}
        <script dangerouslySetInnerHTML={{ __html: entranceScript }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <Entrance />
        <Reveal />
        {/* the navbar button comes from admin → Products & links; it appears once that has loaded */}
        <Suspense fallback={<Header button={null} />}>
          <HeaderLoader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer/>
      </body>
    </html>
  );
}
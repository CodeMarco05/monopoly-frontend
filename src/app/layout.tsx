import type { Metadata } from "next";
import { Cinzel, Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { SiteHeader } from "@/components/layout/site-header";
import { ThemeSync } from "@/components/layout/theme-sync";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Monopoly",
  description: "Monopoly frontend",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${cinzel.variable} dark h-full antialiased`}
    >
      <body className="flex h-dvh flex-col overflow-hidden">
        {/* the settings of this server, before anything asks for them */}
        <Script src="/env.js" strategy="beforeInteractive" />
        <SiteHeader />
        {/* Pages fill the window; only small screens have to scroll. */}
        <main className="mx-auto min-h-0 w-full max-w-[1700px] flex-1 overflow-y-auto p-3">
          {children}
        </main>
        <ThemeSync />
      </body>
    </html>
  );
}

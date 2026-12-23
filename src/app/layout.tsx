import type { Metadata } from "next";
import { Anton, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const display = Anton({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "PitchIQ — The Pass. The Option.",
  description:
    "Replay real football matches with StatsBomb 360 data. See the pass that was played and the options that were on.",
};

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="px-1 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#4f4f49] hover:text-[#111] transition-colors"
    >
      {label}
    </Link>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-50 border-b border-[#111] bg-[#f5f2ea]/96 backdrop-blur-[2px]">
          <div className="mx-auto max-w-[1680px] px-5 md:px-8 h-[60px] flex items-center justify-between gap-6">
            <Link href="/" className="flex items-baseline gap-3 group">
              <span className="display text-[28px] leading-none text-[#111] tracking-[-0.02em]">
                PitchIQ
              </span>
              <span className="hidden sm:inline text-[10px] font-semibold tracking-[0.18em] uppercase text-[#6f6f68]">
                Passing Decision Review
              </span>
            </Link>
            <nav className="flex items-center gap-5 sm:gap-7">
              <NavLink href="/" label="Matches" />
              <NavLink href="/model" label="Method" />
              <a
                href="https://github.com/statsbomb/open-data"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex px-1 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#4f4f49] hover:text-[#111] transition-colors items-center gap-2"
              >
                Data
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" className="opacity-70" aria-hidden="true">
                  <path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
              </a>
            </nav>
          </div>
        </header>
        <div className="flex-1 flex flex-col relative z-10">{children}</div>
        <footer className="border-t border-[#111] py-6 px-5 md:px-8 text-[11px] tracking-[0.04em] text-[#5f5f58] relative z-10">
          <div className="mx-auto max-w-[1680px] flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[#111] font-semibold tracking-[0.12em] uppercase">PitchIQ</p>
              <p>
                Built on{" "}
                <a className="text-[#111] underline decoration-[#c8c4ba] underline-offset-4 hover:decoration-[#e54b2e]" href="https://github.com/statsbomb/open-data" target="_blank" rel="noopener noreferrer">StatsBomb Open Data</a>.
                Model scores are estimates, not recorded outcomes.
              </p>
            </div>
            <p className="text-[#6f6f68] uppercase tracking-[0.1em]">Match data © StatsBomb</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

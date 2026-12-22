import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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

export const metadata: Metadata = {
  title: "PitchIQ — Tactical Passing Analysis",
  description:
    "AI-powered soccer tactical analysis platform. Identify missed passing opportunities, evaluate decision-making, and explore real match data with StatsBomb 360.",
};

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="px-3 py-2 text-sm text-[#9aa8b7] hover:text-[#e6edf3] transition-colors rounded-md hover:bg-white/[0.04]"
    >
      {label}
    </Link>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-50 border-b border-[#1d2a36] bg-[#0b1117]/92 backdrop-blur-md">
          <div className="mx-auto max-w-[1600px] px-5 h-14 flex items-center justify-between gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#163d2a] border border-[#2a6b4a] text-[#5ee6a0]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </span>
              <span className="font-semibold tracking-tight text-[15px] text-[#eef4f8]">
                Pitch<span className="text-[#5ee6a0]">IQ</span>
              </span>
              <span className="hidden sm:inline ml-2 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#6f8296] border border-[#243242] rounded px-1.5 py-0.5">
                Tactical Analysis
              </span>
            </Link>
            <nav className="flex items-center gap-1">
              <NavLink href="/" label="Matches" />
              <NavLink href="/model" label="Model & Method" />
              <a
                href="https://github.com/statsbomb/open-data"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 px-3 py-2 text-sm text-[#7f91a3] hover:text-[#c8d6e2] transition-colors flex items-center gap-1.5"
              >
                <span className="hidden md:inline">StatsBomb Open Data</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" className="opacity-70" aria-hidden="true">
                  <path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
                </svg>
              </a>
            </nav>
          </div>
        </header>
        <div className="flex-1 flex flex-col">{children}</div>
        <footer className="border-t border-[#18222d] py-5 px-5 text-xs text-[#6f8296]">
          <div className="mx-auto max-w-[1600px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <p>
              <span className="text-[#8ea0b2]">PitchIQ</span> uses real event and 360 positional data from{" "}
              <a className="text-[#8fb7a0] hover:underline" href="https://github.com/statsbomb/open-data" target="_blank" rel="noopener noreferrer">StatsBomb Open Data</a>.
              Model outputs are estimates, not recorded outcomes.
            </p>
            <p className="text-[#5f7183]">Built for tactical review &amp; decision-making analysis.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

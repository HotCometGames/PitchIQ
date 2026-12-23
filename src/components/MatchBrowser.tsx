"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type MatchRow = {
  match_id: number;
  match_date: string;
  stage: string;
  home: string;
  away: string;
  home_score: number;
  away_score: number;
  competition: string;
  season: string;
  competition_id: number;
  season_id: number;
  label: string;
};

type Comp = {
  competition_id: number;
  season_id: number;
  name: string;
  season: string;
  country: string;
};

function formatDate(d: string) {
  try {
    return new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  } catch { return d; }
}

export default function MatchBrowser({ matches, competitions }: { matches: MatchRow[]; competitions: Comp[] }) {
  void competitions;
  const [query, setQuery] = useState("");
  const [compKey, setCompKey] = useState("all");

  const compOptions = useMemo(() => {
    const keys = new Map<string, string>();
    for (const m of matches) {
      const k = `${m.competition_id}-${m.season_id}`;
      keys.set(k, `${m.competition} ${m.season}`);
    }
    return Array.from(keys.entries()).map(([value, label]) => ({ value, label }));
  }, [matches]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches.filter((m) => {
      if (compKey !== "all") {
        const k = `${m.competition_id}-${m.season_id}`;
        if (k !== compKey) return false;
      }
      if (q) {
        const hay = `${m.home} ${m.away} ${m.competition} ${m.season} ${m.stage} ${m.label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, query, compKey]);

  const teams = useMemo(() => {
    const s = new Set<string>();
    for (const m of filtered) { s.add(m.home); s.add(m.away); }
    return s.size;
  }, [filtered]);

  return (
    <div>
      <div className="p-4 md:p-5 border-b border-[#111] flex flex-col md:flex-row gap-4 md:items-end">
        <div className="flex-1">
          <label className="label block mb-2" htmlFor="match-search">Search team or match</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6f6f68]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5"/><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </span>
            <input
              id="match-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Argentina, England, Spain..."
              className="pl-10"
            />
          </div>
        </div>
        <div className="w-full md:w-[320px]">
          <label className="label block mb-2" htmlFor="competition-filter">Competition</label>
          <select id="competition-filter" value={compKey} onChange={(e) => setCompKey(e.target.value)}>
            <option value="all">All loaded competitions</option>
            {compOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="text-[11px] tracking-[0.08em] uppercase text-[#6f6f68] pb-2 md:text-right md:min-w-[160px]">
          <span className="text-[#111] font-semibold stat-value">{filtered.length}</span> matches
          <span className="mx-2 text-[#b8b4aa]">/</span>
          <span className="text-[#111] font-semibold stat-value">{teams}</span> teams
        </div>
      </div>

      <div className="max-h-[560px] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#f5f2ea] z-10">
            <tr className="text-left text-[10px] tracking-[0.16em] uppercase text-[#5f5f58]">
              <th className="font-bold px-4 py-3 border-b border-[#111]">Match</th>
              <th className="font-bold px-4 py-3 border-b border-[#111]">Score</th>
              <th className="font-bold px-4 py-3 border-b border-[#111] hidden md:table-cell">Competition</th>
              <th className="font-bold px-4 py-3 border-b border-[#111] hidden lg:table-cell">Stage</th>
              <th className="font-bold px-4 py-3 border-b border-[#111] hidden sm:table-cell">Date</th>
              <th className="font-bold px-4 py-3 border-b border-[#111] text-right">Open</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.match_id} className="group border-b border-[#d6d2c8] hover:bg-[#ece9e0] transition-colors">
                <td className="px-4 py-3.5">
                  <div className="font-semibold text-[#111] text-[15px] tracking-[-0.01em]">
                    <span>{m.home}</span>
                    <span className="text-[#8a8880] mx-2 font-normal">/</span>
                    <span>{m.away}</span>
                  </div>
                  <div className="md:hidden text-[11px] tracking-[0.04em] text-[#6f6f68] mt-1 uppercase">{m.competition} {m.season}</div>
                </td>
                <td className="px-4 py-3.5">
                  <span className="stat-value font-mono text-[14px] text-[#111]">
                    {m.home_score}–{m.away_score}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-[#3f3f3a] hidden md:table-cell">
                  <div className="text-[13px]">{m.competition}</div>
                  <div className="text-[11px] tracking-[0.06em] text-[#6f6f68] uppercase mt-0.5">{m.season}</div>
                </td>
                <td className="px-4 py-3.5 text-[13px] text-[#4f4f49] hidden lg:table-cell">
                  {m.stage}
                </td>
                <td className="px-4 py-3.5 text-[13px] text-[#4f4f49] hidden sm:table-cell stat-value">{formatDate(m.match_date)}</td>
                <td className="px-4 py-3.5 text-right">
                  <Link
                    href={`/match/?id=${m.match_id}&c=${m.competition_id}&s=${m.season_id}`}
                    className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] uppercase text-[#111] hover:text-[#e54b2e] transition-colors"
                  >
                    Replay
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"><path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.6"/></svg>
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-14 text-center text-[#6f6f68]">
                  <p className="text-[13px] uppercase tracking-[0.12em] font-semibold text-[#111] mb-2">No matches found</p>
                  <p className="text-sm">Try a different team name or competition.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-3 border-t border-[#111] text-[10px] tracking-[0.1em] uppercase text-[#6f6f68] flex items-center justify-between gap-4">
        <span>StatsBomb Open Data / events + 360 freeze frames</span>
        <span className="hidden sm:inline">Public matches with 360 coverage</span>
      </div>
    </div>
  );
}

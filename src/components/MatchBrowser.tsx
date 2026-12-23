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
      <div className="p-4 md:p-5 border-b border-[#dddbd4] flex flex-col md:flex-row gap-3 md:items-end">
        <div className="flex-1">
          <label className="label block mb-1.5" htmlFor="match-search">Search team or match</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7a827d]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5"/><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </span>
            <input
              id="match-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Argentina, England, Spain..."
              className="pl-9"
            />
          </div>
        </div>
        <div className="w-full md:w-[320px]">
          <label className="label block mb-1.5" htmlFor="competition-filter">Competition</label>
          <select id="competition-filter" value={compKey} onChange={(e) => setCompKey(e.target.value)}>
            <option value="all">All loaded competitions</option>
            {compOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="text-xs text-[#6a726d] pb-2 md:text-right md:min-w-[140px]">
          <span className="text-[#1f2421] font-medium stat-value">{filtered.length}</span> matches
          <span className="mx-1.5 text-[#b8b8b1]">·</span>
          <span className="stat-value">{teams}</span> teams
        </div>
      </div>

      <div className="max-h-[520px] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#fcfcfa] z-10">
            <tr className="text-left text-[11px] tracking-[0.05em] uppercase text-[#6a726d]">
              <th className="font-semibold px-4 py-3 border-b border-[#dddbd4]">Match</th>
              <th className="font-semibold px-4 py-3 border-b border-[#dddbd4]">Score</th>
              <th className="font-semibold px-4 py-3 border-b border-[#dddbd4] hidden md:table-cell">Competition</th>
              <th className="font-semibold px-4 py-3 border-b border-[#dddbd4] hidden lg:table-cell">Stage</th>
              <th className="font-semibold px-4 py-3 border-b border-[#dddbd4] hidden sm:table-cell">Date</th>
              <th className="font-semibold px-4 py-3 border-b border-[#dddbd4] text-right"> </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.match_id} className="border-b border-[#e7e6e0] hover:bg-[#f8f7f4] transition-colors">
                <td className="px-4 py-3">
                  <div className="font-medium text-[#1f2421]">
                    <span>{m.home}</span>
                    <span className="text-[#8a918c] mx-2 font-normal">vs</span>
                    <span>{m.away}</span>
                  </div>
                  <div className="md:hidden text-xs text-[#6a726d] mt-0.5">{m.competition} {m.season}</div>
                </td>
                <td className="px-4 py-3">
                  <span className="stat-value font-mono text-[13px] text-[#3f4743]">
                    {m.home_score}–{m.away_score}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#5f6762] hidden md:table-cell">
                  <div>{m.competition}</div>
                  <div className="text-xs text-[#7a827d]">{m.season}</div>
                </td>
                <td className="px-4 py-3 text-[#5f6762] hidden lg:table-cell">
                  {m.stage}
                </td>
                <td className="px-4 py-3 text-[#5f6762] hidden sm:table-cell stat-value">{formatDate(m.match_date)}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/match/?id=${m.match_id}&c=${m.competition_id}&s=${m.season_id}`}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1f5c3f] hover:text-[#184a33] underline decoration-[#bfd6c9] underline-offset-2 hover:decoration-[#1f5c3f]"
                  >
                    Open replay
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#6a726d]">
                  No matches found. Try a different team name or competition.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-3 border-t border-[#dddbd4] text-[11px] text-[#747d77] flex items-center justify-between gap-4">
        <span>Data source: StatsBomb Open Data (events + 360 freeze frames).</span>
        <span className="hidden sm:inline">Only competitions with available 360 data are shown.</span>
      </div>
    </div>
  );
}

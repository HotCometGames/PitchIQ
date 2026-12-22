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
    // only comps present in loaded matches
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
      <div className="p-4 border-b border-[#1c2833] flex flex-col md:flex-row gap-3 md:items-end">
        <div className="flex-1">
          <label className="label block mb-1.5">Search team or match</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6f8296]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6"/><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Argentina, England, Spain..."
              className="pl-9"
            />
          </div>
        </div>
        <div className="w-full md:w-[320px]">
          <label className="label block mb-1.5">Competition</label>
          <select value={compKey} onChange={(e) => setCompKey(e.target.value)}>
            <option value="all">All loaded competitions</option>
            {compOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="text-xs text-[#7f93a6] pb-2 md:text-right md:min-w-[140px]">
          <span className="text-[#c9d7e3] font-medium stat-value">{filtered.length}</span> matches
          <span className="mx-1.5 text-[#3a4a5a]">·</span>
          <span className="stat-value">{teams}</span> teams
        </div>
      </div>

      <div className="max-h-[520px] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#111922] z-10">
            <tr className="text-left text-[11px] tracking-[0.06em] uppercase text-[#7f93a6]">
              <th className="font-semibold px-4 py-3 border-b border-[#1f2c38]">Match</th>
              <th className="font-semibold px-4 py-3 border-b border-[#1f2c38]">Score</th>
              <th className="font-semibold px-4 py-3 border-b border-[#1f2c38] hidden md:table-cell">Competition</th>
              <th className="font-semibold px-4 py-3 border-b border-[#1f2c38] hidden lg:table-cell">Stage</th>
              <th className="font-semibold px-4 py-3 border-b border-[#1f2c38] hidden sm:table-cell">Date</th>
              <th className="font-semibold px-4 py-3 border-b border-[#1f2c38] text-right">Analysis</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.match_id} className="border-b border-[#17212b] hover:bg-[#141d27] transition-colors">
                <td className="px-4 py-3">
                  <div className="font-medium text-[#e8eff5]">
                    <span className="text-[#eef4f8]">{m.home}</span>
                    <span className="text-[#607385] mx-2">vs</span>
                    <span className="text-[#eef4f8]">{m.away}</span>
                  </div>
                  <div className="md:hidden text-xs text-[#7f93a6] mt-0.5">{m.competition} {m.season}</div>
                </td>
                <td className="px-4 py-3">
                  <span className="stat-value font-mono text-[13px] text-[#d7e5f1] bg-[#0f1821] border border-[#223243] px-2 py-1 rounded">
                    {m.home_score}–{m.away_score}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#9aabbc] hidden md:table-cell">
                  <div>{m.competition}</div>
                  <div className="text-xs text-[#6f8296]">{m.season}</div>
                </td>
                <td className="px-4 py-3 hidden lg:table-cell">
                  <span className="pill pill-muted">{m.stage}</span>
                </td>
                <td className="px-4 py-3 text-[#8ea0b2] hidden sm:table-cell stat-value">{formatDate(m.match_date)}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/match/?id=${m.match_id}&c=${m.competition_id}&s=${m.season_id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-[#8fe7b8] bg-[#132a1f] border border-[#24523c] hover:bg-[#183526] hover:border-[#327555] transition-colors"
                  >
                    Open replay
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#7f93a6]">
                  No matches found. Try a different team name or competition.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-3 border-t border-[#1c2833] text-[11px] text-[#6f8296] flex items-center justify-between gap-4">
        <span>Data source: StatsBomb Open Data (events + 360 freeze frames).</span>
        <span className="hidden sm:inline">Only competitions with available 360 data are shown.</span>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import MatchAnalyzer from "@/components/MatchAnalyzer";
import { getCompetitions, getEvents, getMatches, getThreeSixty, MatchMeta } from "@/lib/statsbomb";
import { SBEvent, ThreeSixty } from "@/lib/types";
import Link from "next/link";

type LoadState = {
  meta: MatchMeta | null;
  events: SBEvent[];
  frames: ThreeSixty[];
  error: string | null;
  loading: boolean;
};

export default function MatchLoader() {
  const sp = useSearchParams();
  const matchId = Number(sp.get("id"));
  const c = sp.get("c") ? Number(sp.get("c")) : undefined;
  const s = sp.get("s") ? Number(sp.get("s")) : undefined;

  const [state, setState] = useState<LoadState>({ meta: null, events: [], frames: [], error: null, loading: true });

  useEffect(() => {
    if (!Number.isFinite(matchId) || matchId <= 0) {
      // defer to avoid synchronous setState lint rule inside effect body
      queueMicrotask(() => setState({ meta: null, events: [], frames: [], error: "No match ID provided. Open a match from the match browser.", loading: false }));
      return;
    }
    let cancelled = false;
    queueMicrotask(() => setState((prev) => ({ ...prev, loading: true, error: null })));
    async function load() {
      try {
        const [events, frames] = await Promise.all([getEvents(matchId), getThreeSixty(matchId)]);

        let meta: MatchMeta | null = null;
        if (c && s) {
          try {
            const [matches, comps] = await Promise.all([getMatches(c, s), getCompetitions()]);
            const m = matches.find((x) => x.match_id === matchId);
            const comp = comps.find((cc) => cc.competition_id === c && cc.season_id === s);
            if (m) {
              meta = {
                matchId, competitionId: c, seasonId: s,
                competitionName: comp?.competition_name || "Competition",
                seasonName: comp?.season_name || String(s),
                homeTeam: m.home_team.home_team_name,
                awayTeam: m.away_team.away_team_name,
                homeScore: m.home_score, awayScore: m.away_score,
                matchDate: m.match_date,
                stage: m.competition_stage?.name || "",
              };
            }
          } catch { /* fallback below */ }
        }
        if (!meta) {
          const home = events[0]?.team?.name || "Home";
          const away = events.find((e) => e.team?.name !== home)?.team?.name || "Away";
          meta = {
            matchId, competitionId: c || 0, seasonId: s || 0,
            competitionName: "Match", seasonName: "",
            homeTeam: home, awayTeam: away, homeScore: 0, awayScore: 0, matchDate: "", stage: "",
          };
        }

        if (!cancelled) setState({ meta, events, frames, error: null, loading: false });
      } catch (e) {
        if (!cancelled) setState({ meta: null, events: [], frames: [], error: e instanceof Error ? e.message : "Failed to load match data.", loading: false });
      }
    }
    load();
    return () => { cancelled = true; };
  }, [matchId, c, s]);

  if (state.loading) {
    return (
      <div className="mx-auto max-w-[1700px] px-5 py-10">
        <div className="panel p-8">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full border-2 border-[#2a6b4a] border-t-[#5ee6a0] animate-spin" />
            <div>
              <p className="text-[#eef4f8] font-medium">Loading match data…</p>
              <p className="text-sm text-[#7f93a6] mt-1">Fetching event stream and 360 freeze frames from StatsBomb Open Data. This can take a moment for large matches.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (state.error || !state.meta) {
    return (
      <div className="mx-auto max-w-[1200px] px-5 py-10">
        <div className="panel p-6">
          <h1 className="text-xl font-semibold text-[#f1f6fa] mb-2">Could not load match</h1>
          <p className="text-[#ffb3b3] mb-4">{state.error || "Unknown error"}</p>
          <p className="text-sm text-[#8ea0b2] mb-4">This match may not have public data available in the StatsBomb Open Data repository, or the request was blocked by the browser/network.</p>
          <Link href="/" className="btn btn-primary">Back to match browser</Link>
        </div>
      </div>
    );
  }

  return <MatchAnalyzer meta={state.meta} events={state.events} frames={state.frames} />;
}

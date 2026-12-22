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

function readParam(sp: URLSearchParams | null, key: string): string | null {
  // Prefer Next.js search params, but fall back to window.location for static export/hydration edge cases.
  const fromSp = sp?.get(key);
  if (fromSp) return fromSp;
  if (typeof window !== "undefined") {
    const fromWindow = new URLSearchParams(window.location.search).get(key);
    if (fromWindow) return fromWindow;
  }
  return null;
}

export default function MatchLoader() {
  const sp = useSearchParams();

  const idRaw = readParam(sp, "id");
  const cRaw = readParam(sp, "c");
  const sRaw = readParam(sp, "s");
  const matchId = Number(idRaw);
  const c = cRaw ? Number(cRaw) : undefined;
  const s = sRaw ? Number(sRaw) : undefined;

  const [state, setState] = useState<LoadState>({ meta: null, events: [], frames: [], error: null, loading: true });

  useEffect(() => {
    // Re-read from window on mount in case search params weren't available during initial render.
    const idFromWindow = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("id") : null;
    const cFromWindow = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("c") : null;
    const sFromWindow = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("s") : null;

    const effectiveId = Number(idRaw ?? idFromWindow);
    const effectiveC = (cRaw ?? cFromWindow) ? Number(cRaw ?? cFromWindow) : undefined;
    const effectiveS = (sRaw ?? sFromWindow) ? Number(sRaw ?? sFromWindow) : undefined;

    if (!Number.isFinite(effectiveId) || effectiveId <= 0) {
      queueMicrotask(() => setState({
        meta: null, events: [], frames: [],
        error: "No match ID provided. Open a match from the match browser.",
        loading: false
      }));
      return;
    }

    let cancelled = false;
    queueMicrotask(() => setState((prev) => ({ ...prev, loading: true, error: null })));

    async function load() {
      try {
        const [events, frames] = await Promise.all([getEvents(effectiveId), getThreeSixty(effectiveId)]);

        let meta: MatchMeta | null = null;
        if (effectiveC && effectiveS) {
          try {
            const [matches, comps] = await Promise.all([getMatches(effectiveC, effectiveS), getCompetitions()]);
            const m = matches.find((x) => x.match_id === effectiveId);
            const comp = comps.find((cc) => cc.competition_id === effectiveC && cc.season_id === effectiveS);
            if (m) {
              meta = {
                matchId: effectiveId, competitionId: effectiveC, seasonId: effectiveS,
                competitionName: comp?.competition_name || "Competition",
                seasonName: comp?.season_name || String(effectiveS),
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
            matchId: effectiveId,
            competitionId: effectiveC || 0,
            seasonId: effectiveS || 0,
            competitionName: "Match",
            seasonName: "",
            homeTeam: home,
            awayTeam: away,
            homeScore: 0,
            awayScore: 0,
            matchDate: "",
            stage: "",
          };
        }

        if (!cancelled) setState({ meta, events, frames, error: null, loading: false });
      } catch (e) {
        if (!cancelled) setState({
          meta: null, events: [], frames: [],
          error: e instanceof Error ? e.message : "Failed to load match data.",
          loading: false
        });
      }
    }

    load();
    return () => { cancelled = true; };
  }, [idRaw, cRaw, sRaw]);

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

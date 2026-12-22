import { Competition, MatchSummary, SBEvent, ThreeSixty } from "./types";

const BASE = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";

export async function fetchJSON<T>(url: string, revalidate = 3600): Promise<T> {
  const res = await fetch(url, { next: { revalidate } });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json() as Promise<T>;
}

export async function getCompetitions(): Promise<Competition[]> {
  const all = await fetchJSON<Competition[]>(`${BASE}/competitions.json`);
  // only those with 360 data available
  return all.filter((c) => c.match_available_360);
}

export async function getMatches(competitionId: number, seasonId: number): Promise<MatchSummary[]> {
  return fetchJSON<MatchSummary[]>(`${BASE}/matches/${competitionId}/${seasonId}.json`);
}

export async function getEvents(matchId: number): Promise<SBEvent[]> {
  return fetchJSON<SBEvent[]>(`${BASE}/events/${matchId}.json`);
}

export async function getThreeSixty(matchId: number): Promise<ThreeSixty[]> {
  try {
    return await fetchJSON<ThreeSixty[]>(`${BASE}/three-sixty/${matchId}.json`);
  } catch {
    // Some matches may not have 360 data available.
    return [];
  }
}

export function threeSixtyMap(frames: ThreeSixty[]): Map<string, ThreeSixty> {
  const m = new Map<string, ThreeSixty>();
  for (const f of frames) m.set(f.event_uuid, f);
  return m;
}

export type MatchMeta = {
  matchId: number;
  competitionId: number;
  seasonId: number;
  competitionName: string;
  seasonName: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  matchDate: string;
  stage: string;
};

import Link from "next/link";
import { getCompetitions, getMatches } from "@/lib/statsbomb";
import { Competition, MatchSummary } from "@/lib/types";
import MatchBrowser from "@/components/MatchBrowser";


type MatchWithMeta = MatchSummary & {
  competition_name: string;
  season_name: string;
  competition_id: number;
  season_id: number;
};

const FEATURED = [
  { competition_id: 43, season_id: 106, match_id: 3869685, label: "2022 World Cup Final", note: "Argentina 3–3 France (AET)" },
  { competition_id: 55, season_id: 282, match_id: 3943043, label: "Euro 2024 Final", note: "Spain vs England" },
  { competition_id: 72, season_id: 107, match_id: 3906390, label: "2023 Women's World Cup", note: "High-quality 360 coverage" },
];

function groupCompetitions(comps: Competition[]) {
  // pick one entry per competition/season that has 360; sort nicely
  const sorted = [...comps].sort((a, b) => {
    const an = a.competition_name + a.season_name;
    const bn = b.competition_name + b.season_name;
    return an.localeCompare(bn);
  });
  // prefer recent seasons / interesting ones: show all but unique by comp+season
  const seen = new Set<string>();
  const out: Competition[] = [];
  for (const c of sorted) {
    const k = `${c.competition_id}-${c.season_id}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
  // sort by "interestingness": World Cup, Euro, UCL/league recent
  const priority = (n: string) => {
    if (n.includes("FIFA World Cup")) return 0;
    if (n.includes("UEFA Euro")) return 1;
    if (n.includes("UEFA Women's Euro")) return 2;
    if (n.includes("Women's World Cup")) return 3;
    if (n.includes("Champions League")) return 4;
    return 5;
  };
  out.sort((a, b) => {
    const pa = priority(a.competition_name);
    const pb = priority(b.competition_name);
    if (pa !== pb) return pa - pb;
    return b.season_name.localeCompare(a.season_name);
  });
  return out;
}

async function getInitialMatches() {
  // Load a curated default: WC 2022 + Euro 2024 for a rich selector
  const targets: [number, number, string, string][] = [
    [43, 106, "FIFA World Cup", "2022"],
    [55, 282, "UEFA Euro", "2024"],
    [53, 315, "UEFA Women's Euro", "2025"],
  ];
  const results: MatchWithMeta[] = [];
  await Promise.all(
    targets.map(async ([cid, sid, cname, sname]) => {
      try {
        const matches = await getMatches(cid, sid);
        for (const m of matches) {
          results.push({ ...m, competition_name: cname, season_name: sname, competition_id: cid, season_id: sid });
        }
      } catch {
        // ignore
      }
    })
  );
  // sort by date desc
  results.sort((a, b) => b.match_date.localeCompare(a.match_date));
  return results;
}


export default async function Home() {
  let competitions: Competition[] = [];
  let matches: MatchWithMeta[] = [];
  let loadError: string | null = null;
  try {
    [competitions, matches] = await Promise.all([getCompetitions(), getInitialMatches()]);
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Failed to load data";
  }
  const grouped = groupCompetitions(competitions);

  // build unique team list for the filter UI (client will handle filtering, but we embed data)
  const matchPayload = matches.map((m) => ({
    match_id: m.match_id,
    match_date: m.match_date,
    stage: m.competition_stage?.name || "",
    home: m.home_team.home_team_name,
    away: m.away_team.away_team_name,
    home_score: m.home_score,
    away_score: m.away_score,
    competition: m.competition_name,
    season: m.season_name,
    competition_id: m.competition_id,
    season_id: m.season_id,
    label: `${m.home_team.home_team_name} vs ${m.away_team.away_team_name}`,
  }));

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="border-b border-[#182430] bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(61,220,132,0.12),transparent_70%)]">
        <div className="mx-auto max-w-[1600px] px-5 py-10 md:py-14">
          <div className="max-w-3xl">
            <p className="label mb-4 flex items-center gap-2">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#5ee6a0]"></span>
              Professional tactical review
            </p>
            <h1 className="text-3xl md:text-5xl font-semibold tracking-tight text-[#f1f6fa] leading-[1.1]">
              See the pass that <span className="text-[#6ee7a8]">should have happened.</span>
            </h1>
            <p className="mt-5 text-[16px] md:text-lg leading-8 text-[#93a5b6] max-w-2xl">
              PitchIQ replays real professional matches with StatsBomb 360 positional data to surface missed passing options,
              estimate completion probability and expected threat, and explain the tactical trade-offs behind every decision.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/match/?id=3869685&c=43&s=106" className="btn btn-primary">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4l14 8-14 8V4z" fill="currentColor"/></svg>
                Open World Cup 2022 Final
              </Link>
              <Link href="/model" className="btn">
                How the model works
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#7f92a5]">
              <span className="inline-flex items-center gap-2"><span className="w-1 h-1 rounded-full bg-[#5ee6a0]"></span>Real StatsBomb event + 360 data</span>
              <span className="inline-flex items-center gap-2"><span className="w-1 h-1 rounded-full bg-[#5ee6a0]"></span>Recorded outcomes vs. model estimates</span>
              <span className="inline-flex items-center gap-2"><span className="w-1 h-1 rounded-full bg-[#5ee6a0]"></span>Transparent xT-based value model</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-[1600px] px-5 py-8">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <p className="label mb-2">Featured analyses</p>
            <h2 className="text-xl font-semibold text-[#eef4f8]">Jump into a match</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {FEATURED.map((f) => (
            <Link
              key={f.match_id}
              href={`/match/?id=${f.match_id}&c=${f.competition_id}&s=${f.season_id}`}
              className="panel p-5 hover:border-[#34506a] hover:bg-[#141d27] transition-all group"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#7f93a6] mb-1">{f.label}</p>
                  <p className="text-[17px] font-semibold text-[#eef4f8] group-hover:text-white">{f.note}</p>
                </div>
                <span className="mt-1 text-[#5ee6a0] opacity-70 group-hover:opacity-100 transition-opacity">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
                </span>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <span className="pill pill-green">360 data</span>
                <span className="pill pill-muted">Interactive replay</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Match browser */}
      <section className="mx-auto max-w-[1600px] px-5 pb-12">
        <div className="panel">
          <div className="panel-header">
            <div>
              <p className="label mb-1">Match browser</p>
              <h2 className="text-lg font-semibold text-[#eef4f8]">Real matches with 360 positional data</h2>
              <p className="text-sm text-[#8296a9] mt-1">Select a match to open the interactive tactical replay. Showing curated competitions with full 360 coverage.</p>
            </div>
            <div className="hidden md:block text-right">
              <div className="text-2xl font-semibold text-[#eef4f8] stat-value">{matchPayload.length}</div>
              <div className="text-xs text-[#7f93a6]">matches loaded</div>
            </div>
          </div>

          {loadError && (
            <div className="p-5 text-sm text-[#ffb3b3] bg-[#2a1515] border-b border-[#4a2525]">
              Could not load live match data: {loadError}. You can still open a featured match above.
            </div>
          )}

          {/* Client-side filter + list */}
          <MatchBrowser matches={matchPayload} competitions={grouped.map(c => ({
            competition_id: c.competition_id,
            season_id: c.season_id,
            name: c.competition_name,
            season: c.season_name,
            country: c.country_name,
          }))} />
        </div>
      </section>

      {/* Value props */}
      <section className="border-t border-[#16202a] bg-[#0a1016]">
        <div className="mx-auto max-w-[1600px] px-5 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-1">
            <div className="w-9 h-9 rounded-lg bg-[#142a20] border border-[#244a38] text-[#6ee7a8] flex items-center justify-center mb-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 7h11M4 12h7M4 17h5M16 11l2 2 4-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
            </div>
            <h3 className="font-semibold text-[#eef4f8] mb-1.5">Decision quality, not just outcomes</h3>
            <p className="text-sm leading-6 text-[#879aab]">A completed pass isn&rsquo;t always the best pass. PitchIQ compares the chosen option against visible alternatives using spatial context.</p>
          </div>
          <div className="p-1">
            <div className="w-9 h-9 rounded-lg bg-[#14202a] border border-[#244055] text-[#8fc2ff] flex items-center justify-center mb-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.6"/><path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
            </div>
            <h3 className="font-semibold text-[#eef4f8] mb-1.5">360° match context</h3>
            <p className="text-sm leading-6 text-[#879aab]">Every freeze frame shows teammate and opponent positions around the ball, so alternative passing lanes are grounded in real match data.</p>
          </div>
          <div className="p-1">
            <div className="w-9 h-9 rounded-lg bg-[#2a2114] border border-[#554424] text-[#f5d58a] flex items-center justify-center mb-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3v18M5 9l7-6 7 6M7 21h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
            </div>
            <h3 className="font-semibold text-[#eef4f8] mb-1.5">Transparent estimates</h3>
            <p className="text-sm leading-6 text-[#879aab]">Completion probability and tactical value are model estimates. Actual outcomes are labeled separately so analysts can trust what they&rsquo;re seeing.</p>
          </div>
        </div>
      </section>
    </main>
  );
}


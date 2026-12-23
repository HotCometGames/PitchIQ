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
  { competition_id: 43, season_id: 106, match_id: 3869685, label: "2022 World Cup Final", home: "Argentina", away: "France", score: "3–3 (AET)" },
  { competition_id: 55, season_id: 282, match_id: 3943043, label: "Euro 2024 Final", home: "Spain", away: "England", score: "2–1" },
  { competition_id: 72, season_id: 107, match_id: 3906390, label: "2023 Women’s World Cup", home: "Spain", away: "England", score: "1–0" },
];

function groupCompetitions(comps: Competition[]) {
  const sorted = [...comps].sort((a, b) => {
    const an = a.competition_name + a.season_name;
    const bn = b.competition_name + b.season_name;
    return an.localeCompare(bn);
  });
  const seen = new Set<string>();
  const out: Competition[] = [];
  for (const c of sorted) {
    const k = `${c.competition_id}-${c.season_id}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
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
      <section className="border-b border-[#dddbd4]">
        <div className="mx-auto max-w-[1600px] px-5 py-10 md:py-14">
          <div className="max-w-3xl">
            <p className="text-[12px] tracking-[0.04em] uppercase text-[#6a726d] mb-4">Match replay & passing review</p>
            <h1 className="serif text-[34px] md:text-[52px] leading-[1.08] tracking-[-0.02em] text-[#1f2421] max-w-3xl">
              Review the pass that was played, and the options that were on.
            </h1>
            <p className="mt-5 text-[16px] md:text-[18px] leading-8 text-[#5f6762] max-w-2xl">
              PitchIQ uses real StatsBomb event and 360 freeze-frame data to show where teammates and opponents were at the moment of a pass.
              For each pass, it compares the recorded outcome with a simple model estimate for nearby alternatives.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/match/?id=3869685&c=43&s=106" className="btn btn-primary">
                Open the 2022 World Cup Final
              </Link>
              <Link href="/model" className="btn">
                Read the method
              </Link>
            </div>
            <p className="mt-5 text-[13px] text-[#6a726d]">
              Built on public StatsBomb Open Data. Model scores are estimates, not recorded outcomes.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1600px] px-5 py-8 border-b border-[#e4e2db]">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <p className="label mb-2">Start here</p>
            <h2 className="text-[22px] font-semibold text-[#1f2421] tracking-tight">Featured matches</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border border-[#dddbd4] bg-white rounded-md overflow-hidden">
          {FEATURED.map((f, i) => (
            <Link
              key={f.match_id}
              href={`/match/?id=${f.match_id}&c=${f.competition_id}&s=${f.season_id}`}
              className={`p-5 hover:bg-[#faf9f6] transition-colors ${i < FEATURED.length - 1 ? "border-b md:border-b-0 md:border-r border-[#e4e2db]" : ""}`}
            >
              <p className="text-[12px] text-[#6a726d] mb-2">{f.label}</p>
              <p className="text-[20px] serif text-[#1f2421] leading-snug">
                {f.home} <span className="text-[#747d77]">vs</span> {f.away}
              </p>
              <p className="mt-2 text-[13px] text-[#5f6762] font-mono stat-value">{f.score}</p>
              <p className="mt-4 text-[13px] text-[#1f5c3f] underline decoration-[#bfd6c9] underline-offset-2">Open replay</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1600px] px-5 py-8">
        <div className="panel">
          <div className="panel-header">
            <div>
              <p className="label mb-1">Match browser</p>
              <h2 className="text-[22px] font-semibold text-[#1f2421] tracking-tight">Matches with 360 freeze-frame data</h2>
              <p className="text-sm text-[#5f6762] mt-1.5 max-w-2xl">
                Choose a match to open the replay. The list below includes loaded competitions that contain StatsBomb 360 positional data.
              </p>
            </div>
            <div className="hidden md:block text-right shrink-0">
              <div className="text-2xl font-semibold text-[#1f2421] stat-value serif">{matchPayload.length}</div>
              <div className="text-xs text-[#6a726d] mt-1">matches loaded</div>
            </div>
          </div>

          {loadError && (
            <div className="p-4 text-sm text-[#8a3d34] bg-[#fbf4f3] border-b border-[#ecd9d7]">
              Could not load live match data: {loadError}. You can still open a featured match above.
            </div>
          )}

          <MatchBrowser matches={matchPayload} competitions={grouped.map(c => ({
            competition_id: c.competition_id,
            season_id: c.season_id,
            name: c.competition_name,
            season: c.season_name,
            country: c.country_name,
          }))} />
        </div>
      </section>

      <section className="border-t border-[#dddbd4] bg-[#f3f2ee]">
        <div className="mx-auto max-w-[1600px] px-5 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="text-[13px] font-semibold text-[#1f2421] mb-1.5">Recorded vs. estimated</p>
            <p className="text-sm leading-7 text-[#5f6762]">The pass, outcome, and player positions come from the match data. Completion probability, xT gain, and “missed opportunity” are model estimates shown alongside the real event.</p>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[#1f2421] mb-1.5">Freeze-frame context</p>
            <p className="text-sm leading-7 text-[#5f6762]">When a 360 freeze frame is available, PitchIQ shows nearby teammate and opponent positions so you can see why an option was safe, risky, or progressive.</p>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[#1f2421] mb-1.5">Transparent method</p>
            <p className="text-sm leading-7 text-[#5f6762]">The scoring is intentionally simple: pass distance, lane pressure, receiver pressure, and an xT pitch-value surface. <Link href="/model" className="text-[#1f5c3f] underline decoration-[#bfd6c9] underline-offset-2">Read the full method</Link>.</p>
          </div>
        </div>
      </section>
    </main>
  );
}

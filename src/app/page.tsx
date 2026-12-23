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
  { competition_id: 43, season_id: 106, match_id: 3869685, label: "FIFA World Cup / Final / 2022", home: "Argentina", away: "France", score: "3–3", note: "AET · Argentina won on penalties" },
  { competition_id: 55, season_id: 282, match_id: 3943043, label: "UEFA Euro / Final / 2024", home: "Spain", away: "England", score: "2–1", note: "90 minutes" },
  { competition_id: 72, season_id: 107, match_id: 3906390, label: "FIFA Women's World Cup / Final / 2023", home: "Spain", away: "England", score: "1–0", note: "90 minutes" },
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

function HeroPitch() {
  return (
    <svg viewBox="0 0 420 280" className="w-full h-full hero-loop" aria-label="Animated diagram showing a pass being compared to alternative options on a football pitch">
      <defs>
        <pattern id="hero-mow" x="0" y="0" width="42" height="28" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="42" height="14" fill="rgba(17,17,17,0.025)" />
        </pattern>
        <marker id="hl-arrow-red" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#e54b2e" />
        </marker>
        <marker id="hl-arrow-green" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#1f6a45" />
        </marker>
        <marker id="hl-arrow-ink" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#111" />
        </marker>
      </defs>
      <rect x="0" y="0" width="420" height="280" fill="#dde5d8" />
      <rect x="0" y="0" width="420" height="280" fill="url(#hero-mow)" />
      <g stroke="#111" strokeWidth="1.2" fill="none" opacity="0.9">
        <rect x="18" y="18" width="384" height="244" />
        <line x1="210" y1="18" x2="210" y2="262" />
        <circle cx="210" cy="140" r="38" />
        <circle cx="210" cy="140" r="2.5" fill="#111" />
        <rect x="18" y="78" width="58" height="124" />
        <rect x="344" y="78" width="58" height="124" />
        <rect x="18" y="108" width="20" height="64" />
        <rect x="382" y="108" width="20" height="64" />
        <rect x="8" y="122" width="10" height="36" />
        <rect x="402" y="122" width="10" height="36" />
      </g>

      {/* subtle scanning pulse */}
      <circle cx="136" cy="168" r="38" fill="none" stroke="#111" strokeWidth="0.8" className="hl-scan" />
      <circle cx="136" cy="168" r="62" fill="none" stroke="#111" strokeWidth="0.6" className="hl-scan" />

      {/* option lines */}
      <g>
        {/* option 1: short safe pass (actual played) */}
        <line x1="136" y1="168" x2="236" y2="214" stroke="#111" strokeWidth="1.8" className="hl-opt hl-opt3-line" />
        <circle cx="236" cy="214" r="4" fill="#f5f2ea" stroke="#111" strokeWidth="1.2" className="hl-opt3-label" />
        <text x="242" y="228" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="8" fill="#555" letterSpacing="1" className="hl-opt3-label">03</text>

        {/* option 2: central progressive */}
        <line x1="136" y1="168" x2="252" y2="118" stroke="#111" strokeWidth="1.8" className="hl-opt hl-opt2-line" />
        <circle cx="252" cy="118" r="4" fill="#f5f2ea" stroke="#111" strokeWidth="1.2" className="hl-opt2-label" />
        <text x="258" y="112" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="8" fill="#555" letterSpacing="1" className="hl-opt2-label">02</text>

        {/* option 3: wide progressive (best) */}
        <line x1="136" y1="168" x2="300" y2="176" stroke="#1f6a45" strokeWidth="2.2" className="hl-opt hl-opt1-line" />
        <circle cx="300" cy="176" r="4.5" fill="#f5f2ea" stroke="#1f6a45" strokeWidth="1.3" className="hl-opt1-label" />
        <text x="306" y="192" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="8" fill="#1f6a45" letterSpacing="1" className="hl-opt1-label">01</text>
      </g>

      {/* PASS PLAYED highlight (safe sideways pass) */}
      <g className="hl-played-tag">
        <line x1="136" y1="168" x2="236" y2="214" stroke="#e54b2e" strokeWidth="3.4" markerEnd="url(#hl-arrow-red)" className="hl-played-line" />
        <circle cx="236" cy="214" r="6" fill="#e54b2e" className="hl-played-line" />
        <g>
          <rect x="170" y="226" width="58" height="18" fill="#f5f2ea" stroke="#e54b2e" strokeWidth="0.8" />
          <text x="199" y="238" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="8" fill="#e54b2e" textAnchor="middle" fontWeight="700" letterSpacing="1">PLAYED</text>
        </g>
      </g>

      {/* BEST OPTION highlight */}
      <g className="hl-best-tag">
        <line x1="136" y1="168" x2="300" y2="176" stroke="#e54b2e" strokeWidth="3.6" markerEnd="url(#hl-arrow-red)" className="hl-best-line" />
        <circle cx="300" cy="176" r="6.5" fill="#e54b2e" className="hl-best-line" />
        <g>
          <rect x="296" y="146" width="72" height="18" fill="#111" />
          <text x="332" y="158" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="8" fill="#f5f2ea" textAnchor="middle" fontWeight="700" letterSpacing="1">BEST OPTION</text>
        </g>
      </g>

      {/* players */}
      <g>
        <circle cx="136" cy="168" r="9" fill="#111" className="hl-ball" />
        <circle cx="136" cy="168" r="15" fill="none" stroke="#111" strokeWidth="0.9" opacity="0.25" />
        <circle cx="252" cy="118" r="7" fill="#f5f2ea" stroke="#111" strokeWidth="1.5" />
        <circle cx="300" cy="176" r="7" fill="#f5f2ea" stroke="#111" strokeWidth="1.5" />
        <circle cx="236" cy="214" r="7" fill="#f5f2ea" stroke="#111" strokeWidth="1.5" />
        <circle cx="206" cy="150" r="7" fill="#f5f2ea" stroke="#111" strokeWidth="1.5" />
        <circle cx="318" cy="118" r="7" fill="#f5f2ea" stroke="#111" strokeWidth="1.5" opacity="0.7" />
        {/* opponents */}
        <circle cx="250" cy="156" r="7" fill="#111" opacity="0.16" stroke="#111" strokeWidth="1" />
        <circle cx="292" cy="146" r="7" fill="#111" opacity="0.16" stroke="#111" strokeWidth="1" />
        <circle cx="220" cy="190" r="7" fill="#111" opacity="0.16" stroke="#111" strokeWidth="1" />
        <circle cx="330" cy="170" r="7" fill="#111" opacity="0.16" stroke="#111" strokeWidth="1" />
        <circle cx="270" cy="204" r="7" fill="#111" opacity="0.16" stroke="#111" strokeWidth="1" />
      </g>

      {/* static labels */}
      <g fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="8" fill="#111">
        <text x="118" y="149" fontWeight="700" letterSpacing="1.2">BALL</text>
      </g>
      <g fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="8" fill="#555" letterSpacing="1.5">
        <text x="28" y="36">360 FREEZE FRAME / PASSING OPTIONS</text>
      </g>

      {/* readout panel */}
      <g>
        <rect x="18" y="236" width="188" height="34" fill="#f5f2ea" stroke="#111" strokeWidth="0.8" />
        <line x1="112" y1="236" x2="112" y2="270" stroke="#d6d2c8" strokeWidth="0.8" />
        <text x="26" y="249" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="7" fill="#6f6f68" letterSpacing="1.2">COMPLETION</text>
        <text x="120" y="249" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="7" fill="#6f6f68" letterSpacing="1.2">xT GAIN</text>

        {/* played readout */}
        <g className="hl-readout-played">
          <text x="26" y="264" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="12" fill="#111" fontWeight="600">62%</text>
          <text x="72" y="264" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="7" fill="#e54b2e" letterSpacing="1">PLAYED</text>
          <text x="120" y="264" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="12" fill="#111" fontWeight="600">+0.03</text>
        </g>
        {/* best readout */}
        <g className="hl-readout-best">
          <text x="26" y="264" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="12" fill="#111" fontWeight="600">84%</text>
          <text x="72" y="264" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="7" fill="#1f6a45" letterSpacing="1">BEST</text>
          <text x="120" y="264" fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="12" fill="#e54b2e" fontWeight="600">+0.11</text>
        </g>
      </g>

      {/* corner caption */}
      <g fontFamily="ui-monospace, SFMono-Regular, monospace" fontSize="7" fill="#6f6f68" letterSpacing="1">
        <text x="402" y="262" textAnchor="end">REAL POSITIONS / MODEL ESTIMATES</text>
      </g>
    </svg>
  );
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
      {/* HERO */}
      <section className="border-b border-[#111]">
        <div className="mx-auto max-w-[1680px] px-5 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[72vh]">
            <div className="lg:col-span-7 py-10 md:py-14 lg:py-16 lg:pr-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#111]">
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#e54b2e] mb-8 flex items-center gap-3">
                  <span className="inline-block w-8 h-[2px] bg-[#e54b2e]"></span>
                  Match Replay / Passing Decision Review
                </p>
                <h1 className="display text-[clamp(52px,8.5vw,132px)] text-[#111] max-w-[980px]">
                  <span className="block">The pass</span>
                  <span className="block">that was</span>
                  <span className="block text-[#e54b2e]">played.</span>
                </h1>
                <div className="mt-8 md:mt-10 max-w-[640px] border-l-2 border-[#111] pl-5 md:pl-6">
                  <p className="text-[17px] md:text-[20px] leading-[1.7] text-[#2f2f2a]">
                    Every pass is a choice. PitchIQ replays real matches with StatsBomb 360 freeze-frame data so you can see the options that were on &mdash; and how they compare.
                  </p>
                </div>
              </div>

              <div className="mt-10 md:mt-14 flex flex-col sm:flex-row sm:items-end gap-6 sm:gap-10">
                <div className="flex flex-wrap items-center gap-3">
                  <Link href="/match/?id=3869685&c=43&s=106" className="btn btn-primary">
                    Open the 2022 Final
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8"/></svg>
                  </Link>
                  <Link href="/model" className="btn">
                    Read the method
                  </Link>
                </div>
                <p className="text-[11px] leading-6 tracking-[0.04em] text-[#6f6f68] max-w-[280px]">
                  Real event data. Real player positions. Model scores are estimates, not recorded outcomes.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[340px] lg:min-h-0 bg-[#eae7de]">
              <div className="absolute inset-0 p-5 md:p-8 flex flex-col">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#5f5f58]">Featured replay</p>
                    <p className="mt-1 text-[13px] font-medium text-[#111]">Argentina vs France</p>
                  </div>
                  <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#5f5f58]">WC Final / 2022</p>
                </div>
                <div className="flex-1 border border-[#111] bg-[#dde5d8] min-h-[220px]">
                  <HeroPitch />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-0 border-t border-[#111] pt-4">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#6f6f68]">Score</p>
                    <p className="mt-1 font-mono text-[18px] font-medium text-[#111] stat-value">3–3</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#6f6f68]">Data</p>
                    <p className="mt-1 text-[13px] text-[#111]">360 freeze frames</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#6f6f68]">Source</p>
                    <p className="mt-1 text-[13px] text-[#111]">StatsBomb Open Data</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SIGNAL STRIP */}
      <section className="border-b border-[#111]">
        <div className="mx-auto max-w-[1680px] px-5 md:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4">
            <div className="py-5 md:py-6 pr-6 border-r border-[#d6d2c8]">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#6f6f68]">01 / Record</p>
              <p className="mt-2 text-[15px] leading-7 text-[#2f2f2a]">The actual pass, outcome, and player positions.</p>
            </div>
            <div className="py-5 md:py-6 px-0 md:px-6 border-r-0 md:border-r border-[#d6d2c8]">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#6f6f68]">02 / Reconstruct</p>
              <p className="mt-2 text-[15px] leading-7 text-[#2f2f2a]">Visible teammates and opponents from the 360 frame.</p>
            </div>
            <div className="py-5 md:py-6 pr-6 md:px-6 border-r border-[#d6d2c8] border-t md:border-t-0">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#6f6f68]">03 / Compare</p>
              <p className="mt-2 text-[15px] leading-7 text-[#2f2f2a]">Completion, xT gain, and value for nearby options.</p>
            </div>
            <div className="py-5 md:py-6 md:pl-6 border-t md:border-t-0">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#e54b2e]">04 / Judge</p>
              <p className="mt-2 text-[15px] leading-7 text-[#2f2f2a]">You make the call. The model shows its work.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED MATCHES */}
      <section className="border-b border-[#111]">
        <div className="mx-auto max-w-[1680px] px-5 md:px-8 py-10 md:py-14">
          <div className="flex items-end justify-between gap-6 mb-8 md:mb-10">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#e54b2e] mb-3 flex items-center gap-3">
                <span className="inline-block w-8 h-[2px] bg-[#e54b2e]"></span>
                Start here
              </p>
              <h2 className="display text-[clamp(36px,5vw,72px)] text-[#111]">Featured matches</h2>
            </div>
            <p className="hidden md:block text-[12px] tracking-[0.06em] text-[#6f6f68] max-w-[260px] text-right leading-6">
              Three finals. Real 360 data. Open a replay and inspect the decisions.
            </p>
          </div>

          <div className="border-t border-[#111]">
            {FEATURED.map((f, i) => (
              <Link
                key={f.match_id}
                href={`/match/?id=${f.match_id}&c=${f.competition_id}&s=${f.season_id}`}
                className="group grid grid-cols-12 gap-4 md:gap-6 py-6 md:py-7 border-b border-[#d6d2c8] items-start hover:bg-[#eeebe2] transition-colors -mx-3 px-3 md:-mx-4 md:px-4"
              >
                <div className="col-span-2 md:col-span-1">
                  <span className="display text-[28px] md:text-[34px] text-[#c8c4ba] group-hover:text-[#e54b2e] transition-colors">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="col-span-10 md:col-span-4">
                  <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#6f6f68] mb-2">{f.label}</p>
                  <p className="display text-[30px] md:text-[42px] leading-[0.95] text-[#111]">
                    {f.home}
                    <span className="text-[#a8a49a]"> / </span>
                    {f.away}
                  </p>
                </div>
                <div className="col-span-4 md:col-span-2 md:pt-6">
                  <p className="font-mono text-[22px] md:text-[28px] tracking-tight text-[#111] stat-value">{f.score}</p>
                  <p className="mt-1 text-[11px] text-[#6f6f68] tracking-[0.02em]">{f.note}</p>
                </div>
                <div className="col-span-5 md:col-span-3 md:pt-7">
                  <p className="text-[14px] leading-7 text-[#4f4f49] max-w-[280px]">
                    {i === 0 && "The most replayed final in modern football. Inspect every pass in context."}
                    {i === 1 && "Spain's control game, pass by pass, with real positional context."}
                    {i === 2 && "A world champion decided by margins. See the options behind them."}
                  </p>
                </div>
                <div className="col-span-3 md:col-span-2 md:pt-8 flex md:justify-end">
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] uppercase text-[#111] group-hover:text-[#e54b2e] transition-colors">
                    Open
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"><path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.6"/></svg>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* MATCH BROWSER */}
      <section className="border-b border-[#111]">
        <div className="mx-auto max-w-[1680px] px-5 md:px-8 py-10 md:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            <div className="lg:col-span-3">
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#e54b2e] mb-3 flex items-center gap-3">
                <span className="inline-block w-8 h-[2px] bg-[#e54b2e]"></span>
                Index
              </p>
              <h2 className="display text-[42px] md:text-[56px] text-[#111] leading-[0.9]">All<br/>matches</h2>
              <p className="mt-5 text-[15px] leading-7 text-[#4f4f49] max-w-[280px]">
                Browse matches with StatsBomb 360 freeze-frame data. Pick a match to open the replay.
              </p>
              <div className="mt-8 pt-5 border-t border-[#d6d2c8]">
                <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#6f6f68]">Loaded</p>
                <p className="mt-1 display text-[48px] text-[#111]">{matchPayload.length}</p>
                <p className="text-[12px] text-[#6f6f68] tracking-[0.04em]">matches ready to replay</p>
              </div>
            </div>
            <div className="lg:col-span-9 min-w-0">
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <p className="label mb-1">Match browser</p>
                    <h3 className="text-[20px] md:text-[24px] font-semibold tracking-tight text-[#111]">Find a match</h3>
                  </div>
                  <div className="hidden md:block text-right shrink-0">
                    <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#6f6f68]">Data</div>
                    <div className="text-[13px] text-[#111] mt-1">360 freeze frames</div>
                  </div>
                </div>

                {loadError && (
                  <div className="p-4 text-sm text-[#a33a2f] bg-[#fbf1ef] border-b border-[#e8cfca]">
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
            </div>
          </div>
        </div>
      </section>

      {/* METHOD / TRUST */}
      <section className="bg-[#ece9e0]">
        <div className="mx-auto max-w-[1680px] px-5 md:px-8 py-10 md:py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
            <div className="md:col-span-4">
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#e54b2e] mb-3 flex items-center gap-3">
                <span className="inline-block w-8 h-[2px] bg-[#e54b2e]"></span>
                Method
              </p>
              <h2 className="display text-[40px] md:text-[56px] text-[#111] leading-[0.92]">Real data.<br/>Honest model.</h2>
            </div>
            <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-0 border-t md:border-t-0 md:border-l border-[#b8b4aa]">
              <div className="py-5 sm:py-0 sm:px-6 border-b sm:border-b-0 sm:border-r border-[#d0ccc2]">
                <p className="font-mono text-[12px] text-[#6f6f68] mb-3">A</p>
                <p className="text-[15px] font-semibold text-[#111] mb-2">Recorded vs. estimated</p>
                <p className="text-[14px] leading-7 text-[#4f4f49]">The pass, outcome, and positions come from match data. Completion probability, xT gain, and &ldquo;missed opportunity&rdquo; are model estimates shown beside the real event.</p>
              </div>
              <div className="py-5 sm:py-0 sm:px-6 border-b sm:border-b-0 sm:border-r border-[#d0ccc2]">
                <p className="font-mono text-[12px] text-[#6f6f68] mb-3">B</p>
                <p className="text-[15px] font-semibold text-[#111] mb-2">Freeze-frame context</p>
                <p className="text-[14px] leading-7 text-[#4f4f49]">When a 360 freeze frame is available, PitchIQ shows nearby teammate and opponent positions so you can see why an option was safe, risky, or progressive.</p>
              </div>
              <div className="py-5 sm:py-0 sm:px-6">
                <p className="font-mono text-[12px] text-[#6f6f68] mb-3">C</p>
                <p className="text-[15px] font-semibold text-[#111] mb-2">Transparent scoring</p>
                <p className="text-[14px] leading-7 text-[#4f4f49]">The scoring is intentionally simple: pass distance, lane pressure, receiver pressure, and an xT pitch-value surface. <Link href="/model" className="text-[#111] underline decoration-[#b8b4aa] underline-offset-4 hover:decoration-[#e54b2e]">Read the full method</Link>.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

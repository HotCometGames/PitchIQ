"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MatchMeta } from "@/lib/statsbomb";
import { EnrichedEvent, PassAnalysis, PassOption, SBEvent, ThreeSixty } from "@/lib/types";
import { analyzePass, aggregatePlayerStats, isPassEvent, passCompleted, PITCH_H, PITCH_W } from "@/lib/analysis";
import Pitch from "./Pitch";
import Link from "next/link";

type Props = {
  meta: MatchMeta;
  events: SBEvent[];
  frames: ThreeSixty[];
};

type ViewMode = "all" | "passes" | "shots" | "missed";

function fmtTime(e: SBEvent) {
  return `${e.minute}:${String(e.second).padStart(2, "0")}`;
}

function pct(v: number) {
  return `${Math.round(v * 100)}%`;
}

function signed(n: number, digits = 2) {
  const v = n.toFixed(digits);
  return n > 0 ? `+${v}` : v;
}

function eventLabel(e: EnrichedEvent) {
  const t = e.type?.name || "Event";
  if (t === "Pass") {
    const outcome = e.pass?.outcome?.name;
    const recip = e.pass?.recipient?.name;
    const h = e.pass?.height?.name;
    let s = outcome ? `Pass (${outcome})` : "Pass (Complete)";
    if (recip) s += ` → ${recip}`;
    else if (h) s += ` · ${h}`;
    return s;
  }
  if (t === "Shot") return `Shot (${e.shot?.outcome?.name || ""}${e.shot?.statsbomb_xg != null ? `, xG ${e.shot.statsbomb_xg.toFixed(2)}` : ""})`;
  if (t === "Carry") return "Carry";
  if (t === "Ball Receipt*") return `Ball Receipt${e.ball_receipt?.outcome?.name ? ` (${e.ball_receipt.outcome.name})` : ""}`;
  if (t === "Pressure") return "Pressure";
  if (t === "Duel") return `Duel (${e.duel?.type?.name || ""})`;
  return t;
}

function eventIcon(name: string) {
  switch (name) {
    case "Pass": return "↗";
    case "Shot": return "◎";
    case "Carry": return "→";
    case "Pressure": return "•";
    case "Ball Recovery": return "◆";
    case "Interception": return "✕";
    case "Dribble": return "⤳";
    default: return "·";
  }
}

export default function MatchAnalyzer({ meta, events, frames }: Props) {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("passes");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<number | "all">("all");
  const [onlyAnalyzable, setOnlyAnalyzable] = useState(true);
  const [selectedAltKey, setSelectedAltKey] = useState<string | null>(null); // key is "eventId|x,y" 
  const [showMissedOnly, setShowMissedOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<"analysis" | "players" | "team">("analysis");
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackMs, setPlaybackMs] = useState(1000);
  const listRef = useRef<HTMLDivElement>(null);
  const playTimerRef = useRef<number | null>(null);

  const frameMap = useMemo(() => {
    const m = new Map<string, ThreeSixty>();
    for (const f of frames) m.set(f.event_uuid, f);
    return m;
  }, [frames]);

  const enriched: EnrichedEvent[] = useMemo(() => {
    return events.map((e) => ({
      ...e,
      _360: frameMap.get(e.id),
      _teamName: e.team?.name,
    }));
  }, [events, frameMap]);

  const teams = useMemo(() => {
    const names: string[] = [];
    for (const e of events) {
      if (e.team?.name && !names.includes(e.team.name)) names.push(e.team.name);
    }
    // prefer meta ordering
    const ordered = [meta.homeTeam, meta.awayTeam].filter((n) => names.includes(n));
    for (const n of names) if (!ordered.includes(n)) ordered.push(n);
    return ordered;
  }, [events, meta.homeTeam, meta.awayTeam]);

  // Precompute pass analyses for events that have 360
  const analyses = useMemo(() => {
    const m = new Map<string, PassAnalysis>();
    for (const e of enriched) {
      if (isPassEvent(e) && e._360?.freeze_frame) {
        const a = analyzePass(e);
        if (a) m.set(e.id, a);
      }
    }
    return m;
  }, [enriched]);

  const missedEvents = useMemo(() => {
    return enriched.filter((e) => analyses.get(e.id)?.missed);
  }, [enriched, analyses]);

  const filteredEvents = useMemo(() => {
    return enriched.filter((e) => {
      if (periodFilter !== "all" && e.period !== periodFilter) return false;
      if (teamFilter !== "all" && e.team?.name !== teamFilter) return false;
      if (viewMode === "passes" && e.type?.name !== "Pass") return false;
      if (viewMode === "shots" && e.type?.name !== "Shot") return false;
      if (viewMode === "missed") {
        const a = analyses.get(e.id);
        if (!a?.missed) return false;
      }
      if (showMissedOnly) {
        const a = analyses.get(e.id);
        if (!a?.missed) return false;
      }
      if (onlyAnalyzable && (viewMode === "passes" || viewMode === "all")) {
        // In passes/all mode, when onlyAnalyzable, keep pass events with 360 or any shot
        if (e.type?.name === "Pass") return !!e._360?.freeze_frame;
        if (viewMode === "passes") return false;
        // in 'all' mode allow key events through
        return ["Shot", "Goal Keeper", "Dribble"].includes(e.type?.name) || !!e._360?.freeze_frame;
      }
      // hide some noisy event types in "all"
      if (viewMode === "all" && ["Starting XI", "Half Start", "Half End", "Tactical Shift", "Referee Ball-Drop", "Injury Stoppage"].includes(e.type?.name)) return false;
      return true;
    });
  }, [enriched, periodFilter, teamFilter, viewMode, onlyAnalyzable, showMissedOnly, analyses]);

  // Pick a good default event (derived, no effect)
  const effectiveSelectedId = useMemo(() => {
    if (selectedEventId && filteredEvents.some((e) => e.id === selectedEventId)) return selectedEventId;
    const missed = filteredEvents.find((e) => analyses.get(e.id)?.missed);
    const firstAnalyzed = filteredEvents.find((e) => analyses.has(e.id));
    const fallback = filteredEvents[0];
    return (missed || firstAnalyzed || fallback)?.id || null;
  }, [filteredEvents, analyses, selectedEventId]);

  const selectedEvent = useMemo(() => enriched.find((e) => e.id === effectiveSelectedId) || null, [enriched, effectiveSelectedId]);
  const selectedAnalysis = selectedEvent ? analyses.get(selectedEvent.id) || null : null;

  const selectedAlt: PassOption | null = useMemo(() => {
    if (!selectedAnalysis) return null;
    const prefix = effectiveSelectedId + "|";
    if (selectedAltKey && selectedAltKey.startsWith(prefix)) {
      const raw = selectedAltKey.slice(prefix.length);
      const found = selectedAnalysis.alternatives.find((a) => `${a.targetLocation[0]},${a.targetLocation[1]}` === raw);
      if (found) return found;
    }
    return selectedAnalysis.bestAlternative;
  }, [selectedAnalysis, selectedAltKey, effectiveSelectedId]);

  const playerStats = useMemo(() => aggregatePlayerStats(enriched, analyses), [enriched, analyses]);

  // Team-level heatmap data (missed opportunities by pitch zone for selected team or all)
  const heatmap = useMemo(() => {
    const cols = 6;
    const rows = 4;
    const grid: { missed: number; total: number; value: number }[] = Array.from({ length: cols * rows }, () => ({ missed: 0, total: 0, value: 0 }));
    const sourceTeam = teamFilter === "all" ? null : teamFilter;
    for (const e of enriched) {
      if (!isPassEvent(e) || !e.location) continue;
      if (sourceTeam && e.team?.name !== sourceTeam) continue;
      const a = analyses.get(e.id);
      // count analyzed passes for context
      if (!a) continue;
      const [x, y] = e.location;
      const cx = Math.min(cols - 1, Math.floor((x / PITCH_W) * cols));
      const cy = Math.min(rows - 1, Math.floor((y / PITCH_H) * rows));
      const cell = grid[cy * cols + cx];
      cell.total++;
      if (a.missed) {
        cell.missed++;
        cell.value += a.missedValue;
      }
    }
    const maxMissed = Math.max(1, ...grid.map((g) => g.missed));
    const maxTotal = Math.max(1, ...grid.map((g) => g.total));
    return { cols, rows, grid, maxMissed, maxTotal };
  }, [enriched, analyses, teamFilter]);

  const summary = useMemo(() => {
    const totalPasses = enriched.filter((e) => isPassEvent(e)).length;
    const analyzedPasses = analyses.size;
    const completed = enriched.filter((e) => isPassEvent(e) && passCompleted(e)).length;
    const missed = missedEvents.length;
    const missedValue = missedEvents.reduce((acc, e) => acc + (analyses.get(e.id)?.missedValue || 0), 0);
    return { totalPasses, analyzedPasses, completed, missed, missedValue };
  }, [enriched, analyses, missedEvents]);

  // timeline markers
  const timelineMarkers = useMemo(() => {
    const maxIndex = Math.max(1, enriched[enriched.length - 1]?.index || 1);
    return missedEvents
      .filter((e) => teamFilter === "all" || e.team?.name === teamFilter)
      .filter((e) => periodFilter === "all" || e.period === periodFilter)
      .map((e) => ({ id: e.id, pct: (e.index / maxIndex) * 100, team: e.team?.name }));
  }, [missedEvents, enriched, teamFilter, periodFilter]);

  const selectedIndexInFiltered = filteredEvents.findIndex((e) => e.id === effectiveSelectedId);

  function go(delta: number) {
    if (filteredEvents.length === 0) return;
    const idx = selectedIndexInFiltered < 0 ? 0 : selectedIndexInFiltered;
    const next = Math.min(filteredEvents.length - 1, Math.max(0, idx + delta));
    setSelectedEventId(filteredEvents[next].id);
  }

  function goToNextMissed() {
    const idx = selectedIndexInFiltered < 0 ? -1 : selectedIndexInFiltered;
    for (let i = idx + 1; i < filteredEvents.length; i++) {
      if (analyses.get(filteredEvents[i].id)?.missed) { setSelectedEventId(filteredEvents[i].id); return; }
    }
    // wrap
    for (let i = 0; i <= idx; i++) {
      if (analyses.get(filteredEvents[i].id)?.missed) { setSelectedEventId(filteredEvents[i].id); return; }
    }
  }

  const effectiveIsPlaying = isPlaying && filteredEvents.length > 0;

  // Auto-play through the filtered event stream.
  useEffect(() => {
    if (!effectiveIsPlaying) return;

    playTimerRef.current = window.setInterval(() => {
      setSelectedEventId((current) => {
        const idx = current ? filteredEvents.findIndex((e) => e.id === current) : -1;
        const nextIdx = idx < 0 ? 0 : idx + 1;
        if (nextIdx >= filteredEvents.length) {
          // stop at end
          window.setTimeout(() => setIsPlaying(false), 0);
          return current ?? filteredEvents[filteredEvents.length - 1]?.id ?? null;
        }
        return filteredEvents[nextIdx].id;
      });
    }, playbackMs);

    return () => {
      if (playTimerRef.current) {
        window.clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }
    };
  }, [effectiveIsPlaying, playbackMs, filteredEvents]);

  // Keep the selected row visible inside the event list without scrolling the page.
  useEffect(() => {
    if (!effectiveSelectedId || !listRef.current) return;
    const container = listRef.current;
    const el = container.querySelector(`[data-event-id="${CSS.escape(effectiveSelectedId)}"]`) as HTMLElement | null;
    if (!el) return;
    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const padding = 8;
    if (eRect.top < cRect.top + padding) {
      container.scrollTop -= (cRect.top + padding - eRect.top);
    } else if (eRect.bottom > cRect.bottom - padding) {
      container.scrollTop += (eRect.bottom - cRect.bottom + padding);
    }
  }, [effectiveSelectedId]);

  const attackingRight = true; // keep consistent; StatsBomb coords assume 0->120 is attack direction for team in possession in that frame
  // But actually in 360 frames, coordinates are in the team's attacking orientation for that event.
  // StatsBomb 360 freeze frames are oriented so the team in possession attacks left-to-right (0 to 120).

  return (
    <div className="mx-auto max-w-[1680px] px-5 md:px-8 py-6 md:py-8">
      {/* Match header */}
      <div className="border-b border-[#111] pb-6 mb-6">
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.16em] uppercase text-[#6f6f68] mb-5">
          <Link href="/" className="hover:text-[#111] transition-colors">Matches</Link>
          <span className="text-[#b8b4aa]">/</span>
          <span>{meta.competitionName} {meta.seasonName}</span>
          {meta.stage && <><span className="text-[#b8b4aa]">/</span><span>{meta.stage}</span></>}
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-end">
          <div className="xl:col-span-7">
            <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#e54b2e] mb-3 flex items-center gap-3">
              <span className="inline-block w-8 h-[2px] bg-[#e54b2e]"></span>
              Replay / 360 Analysis
            </p>
            <h1 className="display text-[clamp(40px,6vw,92px)] text-[#111] leading-[0.9]">
              <span className="block">{meta.homeTeam}</span>
              <span className="block text-[#6f6f68]">
                <span className="text-[#e54b2e] font-mono tracking-[-0.04em]" style={{fontFamily:'var(--font-geist-mono)'}}>{meta.homeScore}–{meta.awayScore}</span>
                <span className="mx-3 md:mx-4">/</span>
                <span className="text-[#111]">{meta.awayTeam}</span>
              </span>
            </h1>
            <p className="mt-4 text-[13px] tracking-[0.02em] text-[#5f5f58]">
              {meta.matchDate ? new Date(meta.matchDate + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }) : "Match"}
              <span className="mx-2 text-[#b8b4aa]">/</span>
              <span>StatsBomb Open Data + 360 freeze frames</span>
            </p>
          </div>
          <div className="xl:col-span-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 border border-[#111]">
              <div className="px-4 py-3 border-r border-b sm:border-b-0 border-[#d6d2c8]">
                <div className="text-[10px] tracking-[0.14em] uppercase text-[#6f6f68] font-bold">Passes</div>
                <div className="text-[28px] font-semibold text-[#111] stat-value mt-1">{summary.totalPasses}</div>
              </div>
              <div className="px-4 py-3 sm:border-r border-b sm:border-b-0 border-[#d6d2c8]">
                <div className="text-[10px] tracking-[0.14em] uppercase text-[#6f6f68] font-bold">Analyzed</div>
                <div className="text-[28px] font-semibold text-[#111] stat-value mt-1">{summary.analyzedPasses}</div>
                <div className="text-[10px] text-[#6f6f68] tracking-[0.04em]">with 360</div>
              </div>
              <div className="px-4 py-3 border-r border-[#d6d2c8]">
                <div className="text-[10px] tracking-[0.14em] uppercase text-[#6f6f68] font-bold">Missed</div>
                <div className="text-[28px] font-semibold text-[#e54b2e] stat-value mt-1">{summary.missed}</div>
                <div className="text-[10px] text-[#6f6f68] tracking-[0.04em]">opportunities</div>
              </div>
              <div className="px-4 py-3">
                <div className="text-[10px] tracking-[0.14em] uppercase text-[#6f6f68] font-bold">Value gap</div>
                <div className="text-[28px] font-semibold text-[#e54b2e] stat-value mt-1">{summary.missedValue.toFixed(1)}</div>
                <div className="text-[10px] text-[#6f6f68] tracking-[0.04em]">model score</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-4 md:gap-5 items-start">
        {/* Left: Pitch + timeline */}
        <div className="space-y-4 min-w-0">
          <div className="panel overflow-hidden">
            <div className="panel-header">
              <div className="min-w-0">
                <p className="label mb-1">Tactical replay</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-[#111]">
                    {selectedEvent ? eventLabel(selectedEvent) : "Select an event"}
                  </span>
                  {selectedEvent && (
                    <span className="text-xs text-[#6f6f68] font-mono">{fmtTime(selectedEvent)} · P{selectedEvent.period} · {selectedEvent.team?.name}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {selectedAnalysis?.missed && <span className="pill pill-amber">Missed opportunity</span>}
                {selectedAnalysis && !selectedAnalysis.missed && <span className="pill pill-green">Good decision</span>}
                {selectedEvent && !selectedAnalysis && isPassEvent(selectedEvent) && <span className="pill pill-muted">No 360 frame</span>}
              </div>
            </div>
            <div className="p-3 sm:p-4">
              <div className="w-full overflow-x-auto">
                <div className="min-w-[320px] md:min-w-0">
                  <Pitch
                    freezeFrame={selectedEvent?._360?.freeze_frame}
                    ballLocation={selectedEvent?.location}
                    actualTarget={selectedEvent?.pass?.end_location}
                    alternatives={selectedAnalysis?.alternatives || []}
                    selectedAlternative={selectedAlt}
                    showAlternatives={!!selectedAnalysis}
                    onSelectAlternative={(opt) => setSelectedAltKey(`${effectiveSelectedId}|${opt.targetLocation[0]},${opt.targetLocation[1]}`)}
                    attackingRight={attackingRight}
                  />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <button className="btn" onClick={() => { setIsPlaying(false); go(-1); }} aria-label="Previous event">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                    Prev
                  </button>
                  <button
                    className={`btn ${effectiveIsPlaying ? "btn-primary" : ""}`}
                    onClick={() => {
                      if (!effectiveIsPlaying && selectedIndexInFiltered >= filteredEvents.length - 1 && filteredEvents.length > 0) {
                        setSelectedEventId(filteredEvents[0].id);
                      }
                      setIsPlaying((v) => !v);
                    }}
                    aria-label={effectiveIsPlaying ? "Pause autoplay" : "Play autoplay"}
                    aria-pressed={effectiveIsPlaying}
                    title={effectiveIsPlaying ? "Pause" : "Play through events automatically"}
                  >
                    {effectiveIsPlaying ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 6h2.5v12H8zM13.5 6H16v12h-2.5z" fill="currentColor"/></svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 5l11 7-11 7V5z" fill="currentColor"/></svg>
                    )}
                    {effectiveIsPlaying ? "Pause" : "Play"}
                  </button>
                  <button className="btn" onClick={() => { setIsPlaying(false); go(1); }} aria-label="Next event">
                    Next
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                  </button>
                  <button className="btn" onClick={() => { setIsPlaying(false); goToNextMissed(); }}>
                    Next missed opportunity
                  </button>
                  <label className="inline-flex items-center gap-2 text-xs text-[#4f4f49] ml-1">
                    <span className="whitespace-nowrap">Speed</span>
                    <select
                      value={String(playbackMs)}
                      onChange={(e) => setPlaybackMs(Number(e.target.value))}
                      className="!w-auto !py-1.5 !px-2 !text-xs"
                      aria-label="Playback speed"
                    >
                      <option value="2000">0.5x (2s)</option>
                      <option value="1000">1x (1s)</option>
                      <option value="700">1.5x (0.7s)</option>
                      <option value="400">2.5x (0.4s)</option>
                    </select>
                  </label>
                </div>
                <div className="text-xs text-[#6f6f68]">
                  {selectedIndexInFiltered >= 0 ? `${selectedIndexInFiltered + 1} / ${filteredEvents.length}` : `0 / ${filteredEvents.length}`} events in view
                  {effectiveIsPlaying ? <span className="ml-2 text-[#1f6a45]">• Playing</span> : null}
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="panel p-4">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div>
                <p className="label mb-1">Match timeline</p>
                <p className="text-xs text-[#6f6f68]">Red markers show missed opportunities. Click the track to jump.</p>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#6f6f68]">
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#e54b2e]"></span>missed</span>
              </div>
            </div>
            <div
              className="timeline-track"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / rect.width;
                const idx = Math.min(filteredEvents.length - 1, Math.max(0, Math.floor(ratio * filteredEvents.length)));
                if (filteredEvents[idx]) { setIsPlaying(false); setSelectedEventId(filteredEvents[idx].id); }
              }}
              role="slider"
              aria-label="Match timeline"
              aria-valuemin={0}
              aria-valuemax={filteredEvents.length - 1}
              aria-valuenow={Math.max(0, selectedIndexInFiltered)}
              tabIndex={0}
            >
              <div className="timeline-progress" style={{ width: `${filteredEvents.length > 0 ? ((Math.max(0, selectedIndexInFiltered) + 1) / filteredEvents.length) * 100 : 0}%` }} />
              {timelineMarkers.map((m) => (
                <button
                  key={m.id}
                  title="Missed opportunity"
                  className="timeline-marker"
                  style={{ left: `${m.pct}%`, background: "#e54b2e" }}
                  onClick={(ev) => { ev.stopPropagation(); setIsPlaying(false); setSelectedEventId(m.id); }}
                />
              ))}
            </div>
            <div className="flex justify-between mt-1.5 text-[10px] text-[#6f6f68] font-mono">
              <span>KO</span><span>HT</span><span>FT</span>
            </div>
          </div>

          {/* Event list */}
          <div className="panel overflow-hidden">
            <div className="panel-header flex-wrap">
              <div>
                <p className="label mb-1">Event stream</p>
                <p className="text-xs text-[#6f6f68]">Select an event to inspect its 360 context and passing options.</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} className="!w-auto !py-1.5 !text-xs">
                  <option value="all">Both teams</option>
                  {teams.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select value={periodFilter === "all" ? "all" : String(periodFilter)} onChange={(e) => setPeriodFilter(e.target.value === "all" ? "all" : Number(e.target.value))} className="!w-auto !py-1.5 !text-xs">
                  <option value="all">All periods</option>
                  {[1,2,3,4,5].map((p) => <option key={p} value={p}>Period {p}</option>)}
                </select>
                <select value={viewMode} onChange={(e) => setViewMode(e.target.value as ViewMode)} className="!w-auto !py-1.5 !text-xs">
                  <option value="passes">Passes</option>
                  <option value="missed">Missed opportunities</option>
                  <option value="shots">Shots</option>
                  <option value="all">Key events</option>
                </select>
              </div>
            </div>
            <div className="px-4 py-2 border-b border-[#dcd8ce] flex items-center gap-4 text-xs text-[#4f4f49]">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" checked={onlyAnalyzable} onChange={(e) => setOnlyAnalyzable(e.target.checked)} className="!w-auto accent-[#e54b2e]" />
                Only events with 360 data
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" checked={showMissedOnly} onChange={(e) => setShowMissedOnly(e.target.checked)} className="!w-auto accent-[#b85c1a]" />
                Missed only
              </label>
            </div>
            <div ref={listRef} className="max-h-[360px] overflow-auto">
              {filteredEvents.slice(0, 500).map((e) => {
                const a = analyses.get(e.id);
                const selected = e.id === effectiveSelectedId;
                return (
                  <button
                    key={e.id}
                    data-event-id={e.id}
                    onClick={() => { setIsPlaying(false); setSelectedEventId(e.id); }}
                    className={`w-full text-left px-4 py-2.5 border-b border-[#dcd8ce] flex items-center gap-3 hover:bg-[#ece9e0] transition-colors ${selected ? "bg-[#ece9e0] border-l-[3px] border-l-[#e54b2e]" : "border-l-[3px] border-l-transparent"}`}
                  >
                    <span className="font-mono text-[11px] text-[#6f6f68] w-[42px] shrink-0">{fmtTime(e)}</span>
                    <span className={`w-6 h-6 rounded flex items-center justify-center text-xs shrink-0 ${e.type?.name === "Pass" ? "bg-[#eef1f3] text-[#4e5f6d]" : e.type?.name === "Shot" ? "bg-[#fbf3e8] text-[#c45a12]" : "bg-[#eeebe2] text-[#6f6f68]"}`}>
                      {eventIcon(e.type?.name || "")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-[#1a1a18] truncate">{e.player?.name || "Unknown player"}</span>
                        <span className="text-[11px] text-[#6f6f68] truncate">{e.team?.name}</span>
                      </div>
                      <div className="text-[11px] text-[#6f6f68] truncate">{eventLabel(e)}</div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5">
                      {a?.missed && <span className="pill pill-amber">missed</span>}
                      {a && !a.missed && <span className="pill pill-green">ok</span>}
                      {e.type?.name === "Pass" && !a && e._360 && <span className="pill pill-muted">n/a</span>}
                    </div>
                  </button>
                );
              })}
              {filteredEvents.length > 500 && (
                <div className="px-4 py-3 text-xs text-[#6f6f68] text-center">Showing first 500 of {filteredEvents.length} events. Narrow filters to see more.</div>
              )}
              {filteredEvents.length === 0 && (
                <div className="px-4 py-10 text-center text-sm text-[#6f6f68]">No events match the current filters.</div>
              )}
            </div>
          </div>
        </div>
        {/* Right: Analysis panel */}
        <div className="space-y-4 min-w-0 xl:sticky xl:top-20 self-start">
          <div className="panel overflow-hidden">
            <div className="border-b border-[#d6d2c8] px-4 pt-3 flex gap-1">
              {([
                ["analysis", "Pass analysis"],
                ["players", "Player report"],
                ["team", "Team patterns"],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`px-3 py-3 text-[11px] font-bold tracking-[0.14em] uppercase border-b-2 transition-colors ${activeTab === id ? "border-[#e54b2e] text-[#111]" : "border-transparent text-[#6f6f68] hover:text-[#111]"}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "analysis" && (
              <div className="p-4 space-y-4">
                {!selectedEvent && <p className="text-sm text-[#6f6f68]">Select an event to see analysis.</p>}

                {selectedEvent && !isPassEvent(selectedEvent) && (
                  <div className="text-sm text-[#4f4f49]">
                    <p className="text-[#111] font-medium mb-1">{eventLabel(selectedEvent)}</p>
                    <p>This event is not a pass. Pass analysis is available for pass events with a 360 freeze frame.</p>
                    {selectedEvent.type?.name === "Shot" && selectedEvent.shot && (
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="bg-[#f5f2ea] border border-[#d6d2c8] p-3">
                          <div className="label mb-1">Shot outcome</div>
                          <div className="text-base text-[#111]">{selectedEvent.shot.outcome?.name}</div>
                        </div>
                        <div className="bg-[#f5f2ea] border border-[#d6d2c8] p-3">
                          <div className="label mb-1">StatsBomb xG (recorded)</div>
                          <div className="text-base text-[#111] stat-value">{selectedEvent.shot.statsbomb_xg != null ? selectedEvent.shot.statsbomb_xg.toFixed(3) : "N/A"}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedEvent && isPassEvent(selectedEvent) && !selectedAnalysis && (
                  <div className="text-sm text-[#4f4f49]">
                    <p className="text-[#111] font-medium mb-2">Pass selected, but no 360 analysis available</p>
                    <p>This pass does not have a 360 freeze frame in the open-data feed, so PitchIQ cannot reconstruct nearby teammate/opponent options for it.</p>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="bg-[#f5f2ea] border border-[#d6d2c8] p-3">
                        <div className="label mb-1">Recorded outcome</div>
                        <div className="text-base text-[#111]">{passCompleted(selectedEvent) ? "Completed" : (selectedEvent.pass?.outcome?.name || "Incomplete")}</div>
                      </div>
                      <div className="bg-[#f5f2ea] border border-[#d6d2c8] p-3">
                        <div className="label mb-1">Recipient</div>
                        <div className="text-base text-[#111]">{selectedEvent.pass?.recipient?.name || "—"}</div>
                      </div>
                    </div>
                  </div>
                )}

                {selectedAnalysis && selectedEvent && (
                  <>
                    {/* Verdict */}
                    <div className={`border p-4 ${selectedAnalysis.missed ? "bg-[#fbf4eb] border-[#e8d8c0]" : "bg-[#f1f7f3] border-[#c9dccf]"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className={`text-sm font-semibold ${selectedAnalysis.missed ? "text-[#c45a12]" : "text-[#1f6a45]"}`}>
                            {selectedAnalysis.missed ? "Missed higher-value option detected" : "Chosen pass compares well"}
                          </p>
                          <p className="text-sm text-[#333330] mt-1 leading-6">{selectedAnalysis.summary}</p>
                        </div>
                      </div>
                    </div>

                    {/* Comparison cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="bg-[#f5f2ea] border border-[#111] p-4">
                        <div className="flex items-center justify-between mb-3">
                          <span className="label text-[#c45a12]">Actual pass (recorded)</span>
                          <span className={`pill ${passCompleted(selectedEvent) ? "pill-green" : "pill-red"}`}>{selectedAnalysis.actual.outcomeLabel}</span>
                        </div>
                        <div className="space-y-2.5 text-sm">
                          <Row label="Target" value={selectedAnalysis.actual.receiverName || "Intended target"} />
                          <Row label="Distance" value={`${selectedAnalysis.actual.distance.toFixed(1)} m`} />
                          <Row label="Completion prob. (model)" value={pct(selectedAnalysis.actual.completionProb)} />
                          <Row label="xT gain (model)" value={signed(selectedAnalysis.actual.xtGain, 3)} valueClass={selectedAnalysis.actual.xtGain > 0 ? "text-[#1f6a45]" : "text-[#7a6a55]"} />
                          <Row label="Tactical value (model)" value={selectedAnalysis.actual.tacticalValue.toFixed(2)} />
                        </div>
                      </div>

                      <div className="bg-[#f5f2ea] border border-[#111] p-4">
                        <div className="flex items-center justify-between mb-3">
                          <span className="label text-[#1f6a45]">Best alternative (model)</span>
                          <span className="pill pill-blue">Hypothetical</span>
                        </div>
                        {selectedAlt ? (
                          <div className="space-y-2.5 text-sm">
                            <Row label="Target" value={selectedAlt.receiverName || "Teammate"} />
                            <Row label="Distance" value={`${selectedAlt.distance.toFixed(1)} m`} />
                            <Row label="Completion prob. (model)" value={pct(selectedAlt.completionProb)} highlight />
                            <Row label="xT gain (model)" value={signed(selectedAlt.xtGain, 3)} valueClass={selectedAlt.xtGain > 0 ? "text-[#1f6a45]" : "text-[#7a6a55]"} />
                            <Row label="Tactical value (model)" value={selectedAlt.tacticalValue.toFixed(2)} highlight />
                          </div>
                        ) : (
                          <p className="text-sm text-[#6f6f68]">No alternative available.</p>
                        )}
                      </div>
                    </div>

                    {/* Delta */}
                    {selectedAlt && (
                      <div className="bg-[#f1eee6] border border-[#d6d2c8] p-4">
                        <p className="label mb-3">Difference (alternative − actual)</p>
                        <div className="grid grid-cols-3 gap-3">
                          <Delta label="Completion" value={(selectedAlt.completionProb - selectedAnalysis.actual.completionProb) * 100} suffix=" pp" goodWhenPositive />
                          <Delta label="xT gain" value={(selectedAlt.xtGain - selectedAnalysis.actual.xtGain) * 100} suffix="" goodWhenPositive digits={2} />
                          <Delta label="Value" value={selectedAlt.tacticalValue - selectedAnalysis.actual.tacticalValue} suffix="" goodWhenPositive digits={2} />
                        </div>
                        <p className="text-[11px] text-[#6f6f68] mt-3">
                          &quot;pp&quot; = percentage points. xT delta shown in xT×100 for readability. Values are model estimates based on freeze-frame positions.
                        </p>
                      </div>
                    )}

                    {/* Why */}
                    <div className="bg-[#f1eee6] border border-[#d6d2c8] p-4">
                      <p className="label mb-3">Why this alternative is rated this way</p>
                      <div className="flex flex-wrap gap-2">
                        {(selectedAlt || selectedAnalysis.actual).reasons.map((r, i) => (
                          <span key={i} className="pill pill-muted">{r}</span>
                        ))}
                        {selectedAlt && selectedAlt.lanePressure < selectedAnalysis.actual.lanePressure - 0.15 && (
                          <span className="pill pill-green">clearer lane</span>
                        )}
                        {selectedAlt && selectedAlt.completionProb > selectedAnalysis.actual.completionProb + 0.1 && (
                          <span className="pill pill-green">higher completion chance</span>
                        )}
                        {selectedAlt && selectedAlt.xtGain > selectedAnalysis.actual.xtGain + 0.02 && (
                          <span className="pill pill-green">more progressive threat</span>
                        )}
                      </div>
                    </div>

                    {/* Alternatives list */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="label">Alternative options (ranked by model value)</p>
                        <span className="text-[11px] text-[#6f6f68]">{selectedAnalysis.alternatives.length} options</span>
                      </div>
                      <div className="space-y-2">
                        {selectedAnalysis.alternatives.map((opt, i) => {
                          const key = `${opt.targetLocation[0]},${opt.targetLocation[1]}`;
                          const isSel = key === selectedAltKey;
                          return (
                            <button
                              key={key}
                              onClick={() => setSelectedAltKey(`${effectiveSelectedId}|${key}`)}
                              className={`w-full text-left p-3 rounded-lg border transition-colors ${isSel ? "bg-[#eef5f1] border-[#9fc0aa]" : "bg-[#f5f2ea] border-[#d6d2c8] hover:border-[#b8b4aa]"}`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold ${i === 0 ? "bg-[#e8f1ec] text-[#1f6a45]" : "bg-[#ece9e0] text-[#4f4f49]"}`}>{i + 1}</span>
                                  <div>
                                    <div className="text-sm text-[#1a1a18]">{opt.receiverName || "Teammate"} <span className="text-[#6f6f68]">· {opt.distance.toFixed(0)}m</span></div>
                                    <div className="text-[11px] text-[#6f6f68]">{opt.reasons.slice(0, 2).join(" · ")}</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4 text-right">
                                  <div>
                                    <div className="text-[10px] text-[#6f6f68] uppercase tracking-wide">Complete</div>
                                    <div className="text-sm font-medium text-[#1a1a18] stat-value">{pct(opt.completionProb)}</div>
                                  </div>
                                  <div>
                                    <div className="text-[10px] text-[#6f6f68] uppercase tracking-wide">xT gain</div>
                                    <div className={`text-sm font-medium stat-value ${opt.xtGain > 0 ? "text-[#1f6a45]" : "text-[#7a6a55]"}`}>{signed(opt.xtGain, 3)}</div>
                                  </div>
                                  <div>
                                    <div className="text-[10px] text-[#6f6f68] uppercase tracking-wide">Value</div>
                                    <div className="text-sm font-medium text-[#111] stat-value">{opt.tacticalValue.toFixed(2)}</div>
                                  </div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                        {selectedAnalysis.alternatives.length === 0 && (
                          <p className="text-sm text-[#6f6f68] p-3 bg-[#f5f2ea] border border-[#d6d2c8] rounded-lg">No safe alternative teammates were identified in this freeze frame.</p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === "players" && (
              <div className="p-4">
                <p className="text-sm text-[#4f4f49] mb-4">
                  Player passing summary based on recorded events and model estimates for passes with 360 freeze frames.
                  &quot;Missed value&quot; is cumulative (best alternative value − actual value) for flagged missed opportunities.
                </p>
                <div className="overflow-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[11px] tracking-[0.06em] uppercase text-[#6f6f68] border-b border-[#d6d2c8]">
                        <th className="font-semibold py-2 pr-3">Player</th>
                        <th className="font-semibold py-2 pr-3">Passes</th>
                        <th className="font-semibold py-2 pr-3">Cmp%</th>
                        <th className="font-semibold py-2 pr-3">Analyzed</th>
                        <th className="font-semibold py-2 pr-3">Missed</th>
                        <th className="font-semibold py-2 pr-3">Missed value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {playerStats.filter(p => teamFilter === "all" || p.teamName === teamFilter).slice(0, 20).map((p) => (
                        <tr key={p.playerId} className="border-b border-[#dcd8ce]">
                          <td className="py-2.5 pr-3">
                            <div className="text-[#111] font-medium">{p.playerName}</div>
                            <div className="text-[11px] text-[#6f6f68]">{p.teamName}</div>
                          </td>
                          <td className="py-2.5 pr-3 stat-value text-[#333330]">{p.totalPasses}</td>
                          <td className="py-2.5 pr-3 stat-value text-[#333330]">{p.totalPasses ? Math.round((p.completedPasses / p.totalPasses) * 100) : 0}%</td>
                          <td className="py-2.5 pr-3 stat-value text-[#333330]">{p.analyzedPasses}</td>
                          <td className="py-2.5 pr-3">
                            {p.missedOpportunities > 0 ? <span className="pill pill-amber">{p.missedOpportunities}</span> : <span className="text-[#6f6f68]">0</span>}
                          </td>
                          <td className="py-2.5 pr-3 stat-value text-[#c45a12]">{p.totalMissedValue.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "team" && (
              <div className="p-4 space-y-4">
                <p className="text-sm text-[#4f4f49]">
                  Where missed passing opportunities occurred (based on passer location at the time of the pass). 
                  Darker green = more analyzed passes; amber overlay indicates missed-opportunity concentration.
                </p>
                <div className="flex items-center gap-2">
                  <span className="label">Showing:</span>
                  <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} className="!w-auto !py-1.5 !text-xs">
                    <option value="all">Both teams</option>
                    {teams.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                {/* Heatmap grid */}
                <div className="bg-[#f5f2ea] border border-[#d6d2c8] p-4">
                  <div className="grid grid-cols-6 gap-1.5">
                    {heatmap.grid.map((cell, i) => {
                      const missedIntensity = cell.missed / heatmap.maxMissed;
                      void (cell.total / heatmap.maxTotal);
                      const bg = `rgba(245, 199, 106, ${0.04 + missedIntensity * 0.55})`;
                      const border = `rgba(245, 199, 106, ${0.08 + missedIntensity * 0.35})`;
                      return (
                        <div key={i} className="p-2 min-h-[64px] border" style={{ background: bg, borderColor: border }}>
                          <div className="text-[10px] text-[#6f6f68]">Zone {i + 1}</div>
                          <div className="text-sm font-semibold text-[#111] stat-value">{cell.missed} <span className="text-[10px] font-normal text-[#4f4f49]">missed</span></div>
                          <div className="text-[10px] text-[#6f6f68]">{cell.total} analyzed</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between mt-2 text-[10px] text-[#6f6f68]">
                    <span>← Own goal</span>
                    <span>Attacking direction →</span>
                    <span>Opponent goal →</span>
                  </div>
                </div>

                {/* Notable missed opportunities */}
                <div>
                  <p className="label mb-2">Notable missed opportunities</p>
                  <div className="space-y-2 max-h-[420px] overflow-auto pr-1">
                    {missedEvents
                      .filter((e) => teamFilter === "all" || e.team?.name === teamFilter)
                      .slice()
                      .sort((a, b) => (analyses.get(b.id)?.missedValue || 0) - (analyses.get(a.id)?.missedValue || 0))
                      .slice(0, 12)
                      .map((e) => {
                        const a = analyses.get(e.id)!;
                        return (
                          <button key={e.id} onClick={() => { setSelectedEventId(e.id); setActiveTab("analysis"); }} className="w-full text-left p-3 rounded-lg bg-[#f5f2ea] border border-[#e3d8c4] hover:border-[#c9b48f] transition-colors">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="text-sm text-[#111] font-medium">{e.player?.name} <span className="text-[#6f6f68] font-normal">· {e.team?.name}</span></div>
                                <div className="text-[11px] text-[#6f6f68] mt-0.5">{fmtTime(e)} · P{e.period} · {e.pass?.recipient?.name ? `pass to ${e.pass.recipient.name}` : "pass"}</div>
                                <div className="text-xs text-[#5f5f58] mt-1.5">{a.summary}</div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-[10px] text-[#6f6f68] uppercase">Value gap</div>
                                <div className="text-base font-semibold text-[#c45a12] stat-value">+{a.missedValue.toFixed(2)}</div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    {missedEvents.filter((e) => teamFilter === "all" || e.team?.name === teamFilter).length === 0 && (
                      <p className="text-sm text-[#6f6f68] p-3 bg-[#f5f2ea] border border-[#d6d2c8] rounded-lg">No missed opportunities flagged for this filter.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Method note */}
          <div className="panel p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 w-8 h-8 rounded-lg bg-[#f0f2f4] border border-[#ccd5dd] text-[#4e5f6d] flex items-center justify-center shrink-0">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.6"/><path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
              </div>
              <div>
                <p className="text-sm font-medium text-[#1a1a18]">How to read this</p>
                <p className="text-xs leading-5 text-[#4f4f49] mt-1">
                  <span className="text-[#333330]">Recorded</span> = what actually happened in the match data (pass outcome, recipient, locations).
                  <span className="text-[#333330]"> Model estimate</span> = PitchIQ&rsquo;s calculation from the 360 freeze frame (completion probability, xT gain, tactical value).
                  Alternatives are hypothetical and were not attempted.
                </p>
                <Link href="/model" className="inline-flex items-center gap-1 text-xs text-[#1f6a45] mt-2 hover:underline">
                  Read the full methodology
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M7 17L17 7M7 7h10v10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, highlight, valueClass }: { label: string; value: string; highlight?: boolean; valueClass?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[#4f4f49]">{label}</span>
      <span className={`font-medium stat-value ${valueClass || (highlight ? "text-[#1f6a45]" : "text-[#1a1a18]")}`}>{value}</span>
    </div>
  );
}

function Delta({ label, value, suffix, goodWhenPositive, digits = 1 }: { label: string; value: number; suffix: string; goodWhenPositive: boolean; digits?: number }) {
  const good = goodWhenPositive ? value > 0.01 : value < -0.01;
  const bad = goodWhenPositive ? value < -0.01 : value > 0.01;
  const color = good ? "text-[#1f6a45]" : bad ? "text-[#c44a3a]" : "text-[#4f4f49]";
  const sign = value > 0 ? "+" : "";
  return (
    <div className="bg-[#efede6] p-3 border border-[#d6d2c8]">
      <div className="text-[10px] uppercase tracking-[0.06em] text-[#6f6f68] mb-1">{label}</div>
      <div className={`text-lg font-semibold stat-value ${color}`}>{sign}{value.toFixed(digits)}{suffix}</div>
    </div>
  );
}

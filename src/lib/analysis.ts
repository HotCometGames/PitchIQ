import { EnrichedEvent, PassAnalysis, PassOption } from "./types";

// Pitch dimensions (StatsBomb)
export const PITCH_W = 120;
export const PITCH_H = 80;

// Expected Threat (xT) surface: 12 (x) x 8 (y) grid.
// Values inspired by open xT models (possession value of controlling the ball in a zone).
// Higher near opponent goal and central areas. This is a transparent, precomputed surface.
const XT_GRID: number[][] = [
  // y bands from 0 (left touchline) to 80 (right touchline), x bands 0->120
  // rows = y (8), cols = x (12)
  [0.006, 0.007, 0.008, 0.009, 0.011, 0.012, 0.015, 0.020, 0.027, 0.038, 0.058, 0.090],
  [0.007, 0.008, 0.009, 0.011, 0.013, 0.015, 0.019, 0.026, 0.037, 0.055, 0.085, 0.130],
  [0.008, 0.009, 0.011, 0.013, 0.015, 0.018, 0.024, 0.034, 0.050, 0.075, 0.120, 0.190],
  [0.009, 0.010, 0.012, 0.014, 0.017, 0.021, 0.028, 0.040, 0.060, 0.095, 0.160, 0.260],
  [0.009, 0.010, 0.012, 0.014, 0.017, 0.021, 0.028, 0.040, 0.060, 0.095, 0.160, 0.260],
  [0.008, 0.009, 0.011, 0.013, 0.015, 0.018, 0.024, 0.034, 0.050, 0.075, 0.120, 0.190],
  [0.007, 0.008, 0.009, 0.011, 0.013, 0.015, 0.019, 0.026, 0.037, 0.055, 0.085, 0.130],
  [0.006, 0.007, 0.008, 0.009, 0.011, 0.012, 0.015, 0.020, 0.027, 0.038, 0.058, 0.090],
];

export function xtAt(x: number, y: number): number {
  // clamp
  const cx = Math.max(0, Math.min(PITCH_W - 0.001, x));
  const cy = Math.max(0, Math.min(PITCH_H - 0.001, y));
  const gx = (cx / PITCH_W) * 12; // 0..12
  const gy = (cy / PITCH_H) * 8;  // 0..8
  const x0 = Math.min(11, Math.floor(gx));
  const y0 = Math.min(7, Math.floor(gy));
  const x1 = Math.min(11, x0 + 1);
  const y1 = Math.min(7, y0 + 1);
  const tx = gx - x0;
  const ty = gy - y0;
  // bilinear interpolation
  const v00 = XT_GRID[y0][x0];
  const v10 = XT_GRID[y0][x1];
  const v01 = XT_GRID[y1][x0];
  const v11 = XT_GRID[y1][x1];
  return (1 - ty) * ((1 - tx) * v00 + tx * v10) + ty * ((1 - tx) * v01 + tx * v11);
}

export function distance(a: [number, number], b: [number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function sigmoid(z: number) {
  return 1 / (1 + Math.exp(-z));
}

// Estimate lane pressure: how many opponents are close to the pass line segment.
export function lanePressure(
  from: [number, number],
  to: [number, number],
  opponents: [number, number][]
): { count: number; nearest: number; pressure: number } {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  let count = 0;
  let nearest = Infinity;
  for (const o of opponents) {
    // project opponent onto segment
    const t = clamp(((o[0] - from[0]) * dx + (o[1] - from[1]) * dy) / (len * len), 0, 1);
    const proj: [number, number] = [from[0] + t * dx, from[1] + t * dy];
    const d = distance(o, proj);
    // also consider distance from passer (don't count passer's own marker behind)
    const fromDist = distance(o, from);
    if (d < nearest) nearest = d;
    // within corridor: tighter near start, a bit wider overall
    const corridor = 2.5 + (len / 30);
    if (d < corridor && fromDist > 2 && t > 0.05 && t < 0.95) {
      count += d < corridor * 0.5 ? 1 : 0.5;
    }
  }
  if (!isFinite(nearest)) nearest = 99;
  // pressure 0..1
  const pressure = clamp(1 - (nearest - 1) / 10, 0, 1) * 0.6 + clamp(count / 3, 0, 1) * 0.4;
  return { count, nearest, pressure: clamp(pressure, 0, 1) };
}

// Heuristic pass completion probability model.
// Transparent: logistic model using distance, lane pressure, receiver pressure, and forwardness.
export function estimateCompletionProb(
  from: [number, number],
  to: [number, number],
  opponents: [number, number][],
  underPressure: boolean
): { prob: number; lane: number; recvPressure: number } {
  const dist = distance(from, to);
  const lane = lanePressure(from, to, opponents);
  // pressure on receiver (nearest opponent to target)
  let recvNearest = Infinity;
  for (const o of opponents) {
    const d = distance(o, to);
    if (d < recvNearest) recvNearest = d;
  }
  if (!isFinite(recvNearest)) recvNearest = 99;
  const recvPressure = clamp(1 - (recvNearest - 1) / 8, 0, 1);

  // forward pass is slightly harder
  const forward = (to[0] - from[0]) / Math.max(dist, 1);
  const progressive = Math.max(0, to[0] - from[0]);

  // logistic model (coefficients chosen for plausible football behavior)
  let z = 2.2;
  z += -0.045 * dist;                 // longer = harder
  z += -1.4 * lane.pressure;          // blocked lane = harder
  z += -0.9 * recvPressure;           // marked receiver = harder
  z += -0.25 * Math.max(0, forward);  // forward passes slightly harder
  z += -0.003 * progressive;          // progressive distance penalty
  z += underPressure ? -0.35 : 0;     // passer under pressure
  // very short passes are easy
  if (dist < 8) z += 0.4;
  // into the box is harder (congestion)
  if (to[0] > 102 && to[1] > 18 && to[1] < 62) z -= 0.25;

  const prob = clamp(sigmoid(z), 0.03, 0.99);
  return { prob, lane: lane.pressure, recvPressure };
}

export function isPassEvent(e: EnrichedEvent): boolean {
  return e.type?.name === "Pass" && !!e.pass && !!e.location && !!e.pass.end_location;
}

export function passCompleted(e: EnrichedEvent): boolean {
  // In StatsBomb data, incomplete passes have pass.outcome
  return !e.pass?.outcome;
}

export function actualPassName(e: EnrichedEvent): string {
  if (passCompleted(e)) return "Completed";
  return e.pass?.outcome?.name || "Incomplete";
}

function normalize(v: number, min: number, max: number) {
  if (max === min) return 0.5;
  return clamp((v - min) / (max - min), 0, 1);
}

export function analyzePass(event: EnrichedEvent): PassAnalysis | null {
  if (!isPassEvent(event) || !event._360?.freeze_frame) return null;
  const from = event.location as [number, number];
  const actualTo = event.pass!.end_location as [number, number];
  const frame = event._360.freeze_frame;
  const opponents = frame.filter((p) => !p.teammate).map((p) => p.location);
  const teammates = frame
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.teammate && !p.actor); // exclude actor

  const originXT = xtAt(from[0], from[1]);

  function buildOption(to: [number, number], teammateIndex: number, isActual: boolean, receiverName?: string): PassOption {
    const dist = distance(from, to);
    const est = estimateCompletionProb(from, to, opponents, !!event.under_pressure);
    const targetXT = xtAt(to[0], to[1]);
    const xtGain = targetXT - originXT;
    // tactical value: expected value gain. Reward progressive / danger-increasing passes.
    // Also small bonus for moving into high xT zones even if gain is modest.
    const tacticalValue = est.prob * xtGain * 100 + est.prob * targetXT * 8;
    const reasons: string[] = [];
    if (dist < 15) reasons.push("short, safe distance");
    else if (dist > 30) reasons.push("long-range ball");
    if (est.lane < 0.25) reasons.push("open passing lane");
    else if (est.lane > 0.6) reasons.push("lane under pressure");
    if (est.recvPressure < 0.25) reasons.push("receiver in space");
    else if (est.recvPressure > 0.6) reasons.push("receiver tightly marked");
    if (xtGain > 0.03) reasons.push("progresses into danger zone");
    else if (xtGain < -0.01) reasons.push("moves play backward");
    if (to[0] > 102 && to[1] > 18 && to[1] < 62) reasons.push("into penalty area");

    return {
      targetLocation: to,
      receiverName,
      teammateIndex,
      distance: dist,
      completionProb: est.prob,
      xtGain,
      tacticalValue,
      lanePressure: est.lane,
      isActual,
      outcomeLabel: isActual ? actualPassName(event) : "Hypothetical",
      reasons,
    };
  }

  const actual = buildOption(actualTo, -1, true, event.pass?.recipient?.name || "Intended target");
  // annotate actual with real outcome context
  if (passCompleted(event)) actual.reasons.unshift("actual pass completed");
  else actual.reasons.unshift(`actual pass ${actual.outcomeLabel.toLowerCase()}`);

  // build alternatives from teammate positions (dedupe by proximity and skip very close to actual target)
  const alternatives: PassOption[] = [];
  const seen: [number, number][] = [];
  for (const { p, i } of teammates) {
    const to = p.location;
    // skip if basically same as actual target
    if (distance(to, actualTo) < 5) continue;
    // skip if too close to passer
    if (distance(from, to) < 5) continue;
    // skip keeper as a normal progressive option unless very close (often not interesting)
    if (p.keeper && distance(from, to) > 25) continue;
    // dedupe nearby teammates
    if (seen.some((s) => distance(s, to) < 4)) continue;
    seen.push(to);
    alternatives.push(buildOption(to, i, false, p.keeper ? "Goalkeeper" : "Teammate"));
  }

  // rank alternatives by tactical value
  alternatives.sort((a, b) => b.tacticalValue - a.tacticalValue);
  const top = alternatives.slice(0, 5);
  // re-normalize tactical value labels? keep raw but also compute a 0-100 score for display
  const allVals = [actual, ...top].map((o) => o.tacticalValue);
  const minV = Math.min(...allVals);
  const maxV = Math.max(...allVals);
  for (const o of [actual, ...top]) {
    (o as PassOption & { score?: number }).score = Math.round(normalize(o.tacticalValue, minV, maxV) * 100);
  }

  const bestAlternative = top[0] || null;
  // missed if best alternative is meaningfully better than actual
  const missedValue = bestAlternative ? bestAlternative.tacticalValue - actual.tacticalValue : 0;
  // threshold: noticeable improvement in expected value
  const missed = !!bestAlternative && missedValue > 0.8 && bestAlternative.xtGain > actual.xtGain + 0.01 && bestAlternative.completionProb > 0.35;

  let summary = "";
  if (!bestAlternative) {
    summary = "No clear alternative passing option was visible in the 360 snapshot.";
  } else if (missed) {
    const gainPct = ((bestAlternative.xtGain - actual.xtGain) * 100).toFixed(1);
    summary = `A higher-value option was available. The alternative offered +${gainPct} xT gain with ${(bestAlternative.completionProb * 100).toFixed(0)}% estimated completion, versus ${(actual.completionProb * 100).toFixed(0)}% for the chosen pass.`;
  } else if (actual.tacticalValue >= (bestAlternative?.tacticalValue ?? -999)) {
    summary = "The chosen pass was the strongest option among visible teammates by this model.";
  } else {
    summary = "Alternatives existed, but the chosen pass was comparable in overall value given risk and reward.";
  }

  return { eventId: event.id, actual, alternatives: top, bestAlternative, missed, missedValue, summary };
}

// Convenience for aggregations
export type PlayerPassingStats = {
  playerId: number;
  playerName: string;
  teamName: string;
  totalPasses: number;
  completedPasses: number;
  analyzedPasses: number;
  missedOpportunities: number;
  totalMissedValue: number;
  avgCompletionProb: number;
  avgActualValue: number;
  avgBestAltValue: number;
  progressivePasses: number;
};

export function aggregatePlayerStats(events: EnrichedEvent[], analyses: Map<string, PassAnalysis>): PlayerPassingStats[] {
  const byPlayer = new Map<number, PlayerPassingStats & { _probSum: number; _actSum: number; _altSum: number }>();
  for (const e of events) {
    if (!isPassEvent(e) || !e.player) continue;
    const id = e.player.id;
    if (!byPlayer.has(id)) {
      byPlayer.set(id, {
        playerId: id,
        playerName: e.player.name,
        teamName: e.team?.name || "",
        totalPasses: 0,
        completedPasses: 0,
        analyzedPasses: 0,
        missedOpportunities: 0,
        totalMissedValue: 0,
        avgCompletionProb: 0,
        avgActualValue: 0,
        avgBestAltValue: 0,
        progressivePasses: 0,
        _probSum: 0,
        _actSum: 0,
        _altSum: 0,
      });
    }
    const s = byPlayer.get(id)!;
    s.totalPasses++;
    if (passCompleted(e)) s.completedPasses++;
    const dx = (e.pass!.end_location![0] - e.location![0]);
    if (dx > 10) s.progressivePasses++;
    const a = analyses.get(e.id);
    if (a) {
      s.analyzedPasses++;
      s._probSum += a.actual.completionProb;
      s._actSum += a.actual.tacticalValue;
      s._altSum += (a.bestAlternative?.tacticalValue ?? a.actual.tacticalValue);
      if (a.missed) {
        s.missedOpportunities++;
        s.totalMissedValue += a.missedValue;
      }
    }
  }
  return Array.from(byPlayer.values()).map((s) => ({
    playerId: s.playerId,
    playerName: s.playerName,
    teamName: s.teamName,
    totalPasses: s.totalPasses,
    completedPasses: s.completedPasses,
    analyzedPasses: s.analyzedPasses,
    missedOpportunities: s.missedOpportunities,
    totalMissedValue: Number(s.totalMissedValue.toFixed(2)),
    avgCompletionProb: s.analyzedPasses ? s._probSum / s.analyzedPasses : 0,
    avgActualValue: s.analyzedPasses ? s._actSum / s.analyzedPasses : 0,
    avgBestAltValue: s.analyzedPasses ? s._altSum / s.analyzedPasses : 0,
    progressivePasses: s.progressivePasses,
  })).sort((a, b) => b.totalPasses - a.totalPasses);
}

"use client";

import React from "react";
import { FreezeFramePlayer, PassOption } from "@/lib/types";
import { PITCH_W, PITCH_H } from "@/lib/analysis";

export type PitchProps = {
  freezeFrame?: FreezeFramePlayer[] | null;
  ballLocation?: [number, number];
  actualTarget?: [number, number];
  selectedAlternative?: PassOption | null;
  alternatives?: PassOption[];
  showAlternatives?: boolean;
  onSelectAlternative?: (opt: PassOption) => void;
  // orientation: which team is attacking left->right (we always show as attacking right)
  attackingRight?: boolean;
  compact?: boolean;
};

function toSvg(x: number, y: number, flip: boolean): [number, number] {
  // StatsBomb: x 0-120 length, y 0-80 width (0 is top in their coords, but we'll map naturally)
  // We'll display with y increasing downward in SVG (same as SB).
  if (flip) return [PITCH_W - x, PITCH_H - y];
  return [x, y];
}

function Arrow({
  x1, y1, x2, y2, color, width = 1.6, dashed = false, opacity = 1, glow = false, markerId,
}: {
  x1: number; y1: number; x2: number; y2: number;
  color: string; width?: number; dashed?: boolean; opacity?: number; glow?: boolean; markerId: string;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return null;
  // shorten end so arrowhead sits nicely
  const ux = dx / len;
  const uy = dy / len;
  const ex = x2 - ux * 1.8;
  const ey = y2 - uy * 1.8;
  return (
    <g opacity={opacity}>
      {glow && (
        <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={width + 2.5} strokeLinecap="round" opacity={0.25} />
      )}
      <line
        x1={x1} y1={y1} x2={ex} y2={ey}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={dashed ? "3 2.5" : undefined}
        markerEnd={`url(#${markerId})`}
      />
    </g>
  );
}

export default function Pitch({
  freezeFrame,
  ballLocation,
  actualTarget,
  selectedAlternative,
  alternatives = [],
  showAlternatives = true,
  onSelectAlternative,
  attackingRight = true,
  compact = false,
}: PitchProps) {
  const flip = !attackingRight; // if attacking left, flip so they attack right
  const pad = 3;
  const W = PITCH_W + pad * 2;
  const H = PITCH_H + pad * 2;

  const ball = ballLocation ? toSvg(ballLocation[0], ballLocation[1], flip) : null;
  const actual = actualTarget ? toSvg(actualTarget[0], actualTarget[1], flip) : null;

  const players = (freezeFrame || []).map((p, i) => {
    const [x, y] = toSvg(p.location[0], p.location[1], flip);
    return { ...p, x, y, i };
  });

  // Separate actor
  const actor = players.find((p) => p.actor);
  const teammates = players.filter((p) => p.teammate && !p.actor);
  const opponents = players.filter((p) => !p.teammate);

  const altList = showAlternatives ? alternatives : [];

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block rounded-lg"
        style={{ background: "linear-gradient(180deg, #1f6a3f 0%, #195735 100%)" }}
        role="img"
        aria-label="Soccer pitch showing player positions and passing options"
      >
        <defs>
          <pattern id="mow" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="16" height="8" fill="rgba(255,255,255,0.025)" />
          </pattern>
          <marker id="arrow-actual" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L6,3 L0,6 z" fill="#f5c76a" />
          </marker>
          <marker id="arrow-alt" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L6,3 L0,6 z" fill="#5ee6a0" />
          </marker>
          <marker id="arrow-alt-sel" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L6,3 L0,6 z" fill="#7fffb8" />
          </marker>
          <filter id="softGlow">
            <feGaussianBlur stdDeviation="0.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${pad}, ${pad})`}>
          {/* grass stripes */}
          <rect x="0" y="0" width={PITCH_W} height={PITCH_H} fill="url(#mow)" />

          {/* pitch outline */}
          <rect x="0" y="0" width={PITCH_W} height={PITCH_H} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          {/* halfway */}
          <line x1={PITCH_W / 2} y1="0" x2={PITCH_W / 2} y2={PITCH_H} stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <circle cx={PITCH_W / 2} cy={PITCH_H / 2} r="9.15" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <circle cx={PITCH_W / 2} cy={PITCH_H / 2} r="0.8" fill="rgba(255,255,255,0.75)" />

          {/* left penalty area */}
          <rect x="0" y={(PITCH_H - 40.32) / 2} width="16.5" height="40.32" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <rect x="0" y={(PITCH_H - 18.32) / 2} width="5.5" height="18.32" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <circle cx="11" cy={PITCH_H / 2} r="0.6" fill="rgba(255,255,255,0.75)" />
          <path d={`M 16.5 ${(PITCH_H / 2) - 7.5} A 9.15 9.15 0 0 1 16.5 ${(PITCH_H / 2) + 7.5}`} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          {/* left goal */}
          <rect x="-1.5" y={(PITCH_H - 7.32) / 2} width="1.5" height="7.32" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.4" />

          {/* right penalty area */}
          <rect x={PITCH_W - 16.5} y={(PITCH_H - 40.32) / 2} width="16.5" height="40.32" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <rect x={PITCH_W - 5.5} y={(PITCH_H - 18.32) / 2} width="5.5" height="18.32" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <circle cx={PITCH_W - 11} cy={PITCH_H / 2} r="0.6" fill="rgba(255,255,255,0.75)" />
          <path d={`M ${PITCH_W - 16.5} ${(PITCH_H / 2) - 7.5} A 9.15 9.15 0 0 0 ${PITCH_W - 16.5} ${(PITCH_H / 2) + 7.5}`} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          {/* right goal */}
          <rect x={PITCH_W} y={(PITCH_H - 7.32) / 2} width="1.5" height="7.32" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.4" />

          {/* corner arcs */}
          <path d="M 0 1.5 A 1.5 1.5 0 0 0 1.5 0" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <path d="M 0 78.5 A 1.5 1.5 0 0 1 1.5 80" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <path d="M 118.5 0 A 1.5 1.5 0 0 0 120 1.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
          <path d="M 120 78.5 A 1.5 1.5 0 0 0 118.5 80" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />

          {/* alternative pass lines */}
          {ball && altList.map((opt, idx) => {
            const [tx, ty] = toSvg(opt.targetLocation[0], opt.targetLocation[1], flip);
            const isSel = !!(selectedAlternative && 
              Math.abs(selectedAlternative.targetLocation[0] - opt.targetLocation[0]) < 0.5 &&
              Math.abs(selectedAlternative.targetLocation[1] - opt.targetLocation[1]) < 0.5);
            return (
              <g key={`alt-${idx}`} onClick={() => onSelectAlternative?.(opt)} style={{ cursor: onSelectAlternative ? "pointer" : "default" }}>
                <Arrow
                  x1={ball[0]} y1={ball[1]} x2={tx} y2={ty}
                  color={isSel ? "#7fffb8" : "#5ee6a0"}
                  width={isSel ? 1.8 : 1.1}
                  dashed={!isSel}
                  opacity={isSel ? 1 : 0.55}
                  glow={isSel}
                  markerId={isSel ? "arrow-alt-sel" : "arrow-alt"}
                />
                {/* target marker */}
                <circle cx={tx} cy={ty} r={isSel ? 2.2 : 1.6} fill={isSel ? "#7fffb8" : "#5ee6a0"} fillOpacity={isSel ? 0.95 : 0.55} stroke="#0b2a1a" strokeWidth="0.4" />
                {isSel && (
                  <text x={tx} y={ty - 3.2} fontSize="3" fill="#d9fff0" textAnchor="middle" fontWeight="700" style={{ paintOrder: 'stroke', stroke: '#0f2a1c', strokeWidth: 0.8 }}>
                    ALT {Math.round(opt.completionProb * 100)}%
                  </text>
                )}
              </g>
            );
          })}

          {/* actual pass line */}
          {ball && actual && (
            <g>
              <Arrow
                x1={ball[0]} y1={ball[1]} x2={actual[0]} y2={actual[1]}
                color="#f5c76a"
                width={2}
                opacity={0.95}
                glow={true}
                markerId="arrow-actual"
              />
              <circle cx={actual[0]} cy={actual[1]} r="2.4" fill="none" stroke="#f5c76a" strokeWidth="0.7" />
              <circle cx={actual[0]} cy={actual[1]} r="0.8" fill="#f5c76a" />
            </g>
          )}

          {/* opponents */}
          {opponents.map((p, idx) => (
            <g key={`o-${idx}`}>
              <circle cx={p.x} cy={p.y} r={p.keeper ? 2.6 : 2.2} fill="#d35f5f" fillOpacity="0.9" stroke="#5a1f1f" strokeWidth="0.5" />
              {p.keeper && <text x={p.x} y={p.y + 0.9} fontSize="2.4" fill="#fff" textAnchor="middle" fontWeight="700">GK</text>}
            </g>
          ))}

          {/* teammates */}
          {teammates.map((p, idx) => (
            <g key={`t-${idx}`}>
              <circle cx={p.x} cy={p.y} r={p.keeper ? 2.6 : 2.2} fill="#4aa3ff" fillOpacity="0.9" stroke="#163a63" strokeWidth="0.5" />
              {p.keeper && <text x={p.x} y={p.y + 0.9} fontSize="2.4" fill="#fff" textAnchor="middle" fontWeight="700">GK</text>}
            </g>
          ))}

          {/* actor / ball carrier */}
          {actor && (
            <g>
              <circle cx={actor.x} cy={actor.y} r="3.2" fill="#4aa3ff" stroke="#eaf6ff" strokeWidth="0.9" />
              <circle cx={actor.x} cy={actor.y} r="5.2" fill="none" stroke="#ffffff" strokeWidth="0.4" opacity="0.6" />
            </g>
          )}

          {/* ball */}
          {ball && (
            <g>
              <circle cx={ball[0]} cy={ball[1]} r="1.6" fill="#ffffff" stroke="#1a1a1a" strokeWidth="0.5" />
              <circle cx={ball[0]} cy={ball[1]} r="0.5" fill="#1a1a1a" />
            </g>
          )}

          {/* no frame message */}
          {!freezeFrame && (
            <g>
              <rect x={PITCH_W/2 - 34} y={PITCH_H/2 - 6} width="68" height="12" rx="2" fill="rgba(0,0,0,0.45)" />
              <text x={PITCH_W/2} y={PITCH_H/2 + 1.5} fontSize="4" fill="#e6edf3" textAnchor="middle">
                No 360 freeze frame for this event
              </text>
            </g>
          )}
        </g>
      </svg>

      {/* Legend */}
      {!compact && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 px-1 text-[11px] text-[#93a4b6]">
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#4aa3ff] border border-white/50"></span>Attacking team</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#d35f5f]"></span>Defending team</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-4 h-0 border-t-2 border-[#f5c76a]"></span>Actual pass</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-4 h-0 border-t-2 border-dashed border-[#5ee6a0]"></span>Alternative option</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-white border border-[#333]"></span>Ball</span>
        </div>
      )}
    </div>
  );
}

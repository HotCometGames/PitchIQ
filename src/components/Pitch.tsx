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
  if (flip) return [PITCH_W - x, PITCH_H - y];
  return [x, y];
}

function Arrow({
  x1, y1, x2, y2, color, width = 1.6, dashed = false, opacity = 1, markerId,
}: {
  x1: number; y1: number; x2: number; y2: number;
  color: string; width?: number; dashed?: boolean; opacity?: number; markerId: string;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return null;
  const ux = dx / len;
  const uy = dy / len;
  const ex = x2 - ux * 1.8;
  const ey = y2 - uy * 1.8;
  return (
    <g opacity={opacity}>
      <line
        x1={x1} y1={y1} x2={ex} y2={ey}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={dashed ? "3 2.2" : undefined}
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

  const actor = players.find((p) => p.actor);
  const teammates = players.filter((p) => p.teammate && !p.actor);
  const opponents = players.filter((p) => !p.teammate);

  const altList = showAlternatives ? alternatives : [];

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block rounded-[4px] border border-[#587a63]"
        style={{ background: "#6f9a76" }}
        role="img"
        aria-label="Soccer pitch showing player positions and passing options"
      >
        <defs>
          <pattern id="mow" x="0" y="0" width="24" height="16" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="24" height="8" fill="rgba(255,255,255,0.035)" />
          </pattern>
          <marker id="arrow-actual" markerWidth="5" markerHeight="5" refX="4.5" refY="2.5" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L5,2.5 L0,5 z" fill="#d59a2a" />
          </marker>
          <marker id="arrow-alt" markerWidth="5" markerHeight="5" refX="4.5" refY="2.5" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L5,2.5 L0,5 z" fill="#2f7d57" />
          </marker>
          <marker id="arrow-alt-sel" markerWidth="5" markerHeight="5" refX="4.5" refY="2.5" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L5,2.5 L0,5 z" fill="#1f6142" />
          </marker>
        </defs>

        <g transform={`translate(${pad}, ${pad})`}>
          <rect x="0" y="0" width={PITCH_W} height={PITCH_H} fill="url(#mow)" />

          {/* pitch markings */}
          <g stroke="rgba(255,255,255,0.82)" strokeWidth="0.45" fill="none">
            <rect x="0" y="0" width={PITCH_W} height={PITCH_H} />
            <line x1={PITCH_W / 2} y1="0" x2={PITCH_W / 2} y2={PITCH_H} />
            <circle cx={PITCH_W / 2} cy={PITCH_H / 2} r="9.15" />
            <rect x="0" y={(PITCH_H - 40.32) / 2} width="16.5" height="40.32" />
            <rect x="0" y={(PITCH_H - 18.32) / 2} width="5.5" height="18.32" />
            <rect x={PITCH_W - 16.5} y={(PITCH_H - 40.32) / 2} width="16.5" height="40.32" />
            <rect x={PITCH_W - 5.5} y={(PITCH_H - 18.32) / 2} width="5.5" height="18.32" />
            <path d={`M 16.5 ${(PITCH_H / 2) - 7.5} A 9.15 9.15 0 0 1 16.5 ${(PITCH_H / 2) + 7.5}`} />
            <path d={`M ${PITCH_W - 16.5} ${(PITCH_H / 2) - 7.5} A 9.15 9.15 0 0 0 ${PITCH_W - 16.5} ${(PITCH_H / 2) + 7.5}`} />
            <path d="M 0 1.5 A 1.5 1.5 0 0 0 1.5 0" />
            <path d="M 0 78.5 A 1.5 1.5 0 0 1 1.5 80" />
            <path d="M 118.5 0 A 1.5 1.5 0 0 0 120 1.5" />
            <path d="M 120 78.5 A 1.5 1.5 0 0 0 118.5 80" />
          </g>
          <g fill="rgba(255,255,255,0.82)">
            <circle cx={PITCH_W / 2} cy={PITCH_H / 2} r="0.7" />
            <circle cx="11" cy={PITCH_H / 2} r="0.55" />
            <circle cx={PITCH_W - 11} cy={PITCH_H / 2} r="0.55" />
          </g>
          <g stroke="rgba(255,255,255,0.55)" strokeWidth="0.4" fill="none">
            <rect x="-1.5" y={(PITCH_H - 7.32) / 2} width="1.5" height="7.32" />
            <rect x={PITCH_W} y={(PITCH_H - 7.32) / 2} width="1.5" height="7.32" />
          </g>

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
                  color={isSel ? "#1f6142" : "#2f7d57"}
                  width={isSel ? 1.7 : 1.05}
                  dashed={!isSel}
                  opacity={isSel ? 1 : 0.6}
                  markerId={isSel ? "arrow-alt-sel" : "arrow-alt"}
                />
                <circle cx={tx} cy={ty} r={isSel ? 2.1 : 1.5} fill={isSel ? "#1f6142" : "#edf7f2"} fillOpacity={isSel ? 0.95 : 0.9} stroke={isSel ? "#163f2c" : "#2f7d57"} strokeWidth="0.45" />
                {isSel && (
                  <text x={tx} y={ty - 3.2} fontSize="3" fill="#f7fbf9" textAnchor="middle" fontWeight="700" style={{ paintOrder: 'stroke', stroke: '#214433', strokeWidth: 0.7 }}>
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
                color="#d59a2a"
                width={1.9}
                opacity={0.98}
                markerId="arrow-actual"
              />
              <circle cx={actual[0]} cy={actual[1]} r="2.2" fill="none" stroke="#d59a2a" strokeWidth="0.7" />
              <circle cx={actual[0]} cy={actual[1]} r="0.75" fill="#d59a2a" />
            </g>
          )}

          {/* opponents */}
          {opponents.map((p, idx) => (
            <g key={`o-${idx}`}>
              <circle cx={p.x} cy={p.y} r={p.keeper ? 2.4 : 2.05} fill="#cf6a5f" fillOpacity="0.95" stroke="#7a3a34" strokeWidth="0.45" />
              {p.keeper && <text x={p.x} y={p.y + 0.85} fontSize="2.2" fill="#fff" textAnchor="middle" fontWeight="700">GK</text>}
            </g>
          ))}

          {/* teammates */}
          {teammates.map((p, idx) => (
            <g key={`t-${idx}`}>
              <circle cx={p.x} cy={p.y} r={p.keeper ? 2.4 : 2.05} fill="#4f86b8" fillOpacity="0.95" stroke="#274862" strokeWidth="0.45" />
              {p.keeper && <text x={p.x} y={p.y + 0.85} fontSize="2.2" fill="#fff" textAnchor="middle" fontWeight="700">GK</text>}
            </g>
          ))}

          {/* actor / ball carrier */}
          {actor && (
            <g>
              <circle cx={actor.x} cy={actor.y} r="4.6" fill="none" stroke="#ffffff" strokeWidth="0.45" opacity="0.75" />
              <circle cx={actor.x} cy={actor.y} r="2.9" fill="#4f86b8" stroke="#f4f8fb" strokeWidth="0.8" />
            </g>
          )}

          {/* ball */}
          {ball && (
            <g>
              <circle cx={ball[0]} cy={ball[1]} r="1.45" fill="#ffffff" stroke="#2b2b2b" strokeWidth="0.45" />
              <circle cx={ball[0]} cy={ball[1]} r="0.45" fill="#2b2b2b" />
            </g>
          )}

          {!freezeFrame && (
            <g>
              <rect x={PITCH_W/2 - 34} y={PITCH_H/2 - 6} width="68" height="12" rx="1.5" fill="rgba(31,36,33,0.42)" />
              <text x={PITCH_W/2} y={PITCH_H/2 + 1.5} fontSize="3.8" fill="#f7f6f2" textAnchor="middle">
                No 360 freeze frame for this event
              </text>
            </g>
          )}
        </g>
      </svg>

      {!compact && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 px-0.5 text-[11px] text-[#5f6762]">
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#4f86b8] border border-[#274862]"></span>Team in possession</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#cf6a5f] border border-[#7a3a34]"></span>Opponents</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-4 h-0 border-t-2 border-[#d59a2a]"></span>Actual pass</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-4 h-0 border-t-2 border-dashed border-[#2f7d57]"></span>Alternative option</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-white border border-[#666]"></span>Ball</span>
        </div>
      )}
    </div>
  );
}

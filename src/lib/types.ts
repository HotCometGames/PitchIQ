export type Competition = {
  competition_id: number;
  season_id: number;
  country_name: string;
  competition_name: string;
  competition_gender: string;
  season_name: string;
  match_available_360: string | null;
};

export type MatchSummary = {
  match_id: number;
  match_date: string;
  competition_stage: { id: number; name: string };
  home_team: { home_team_id: number; home_team_name: string };
  away_team: { away_team_id: number; away_team_name: string };
  home_score: number;
  away_score: number;
};

export type FreezeFramePlayer = {
  teammate: boolean;
  actor: boolean;
  keeper: boolean;
  location: [number, number];
};

export type ThreeSixty = {
  event_uuid: string;
  visible_area: number[];
  freeze_frame: FreezeFramePlayer[] | null;
};

export type SBEvent = {
  id: string;
  index: number;
  period: number;
  timestamp: string;
  minute: number;
  second: number;
  type: { id: number; name: string };
  possession: number;
  possession_team: { id: number; name: string };
  play_pattern: { id: number; name: string };
  team: { id: number; name: string };
  player?: { id: number; name: string };
  position?: { id: number; name: string };
  location?: [number, number];
  duration?: number;
  under_pressure?: boolean;
  pass?: {
    recipient?: { id: number; name: string };
    length?: number;
    angle?: number;
    height?: { id: number; name: string };
    end_location?: [number, number];
    outcome?: { id: number; name: string }; // if missing => complete
    type?: { id: number; name: string };
    body_part?: { id: number; name: string };
    shot_assist?: boolean;
    goal_assist?: boolean;
    cross?: boolean;
    through_ball?: boolean;
    deflected?: boolean;
  };
  carry?: { end_location: [number, number] };
  shot?: {
    outcome: { id: number; name: string };
    statsbomb_xg?: number;
    end_location?: number[];
    body_part?: { id: number; name: string };
    type?: { id: number; name: string };
  };
  ball_receipt?: { outcome?: { id: number; name: string } };
  interception?: { outcome: { id: number; name: string } };
  duel?: { outcome?: { id: number; name: string }; type?: { id: number; name: string } };
  goalkeeper?: Record<string, unknown>;
};

export type EnrichedEvent = SBEvent & {
  _360?: ThreeSixty;
  _teamName?: string;
};

export type PassOption = {
  targetLocation: [number, number];
  receiverName?: string; // "Teammate" if unknown
  teammateIndex: number; // index in freeze frame
  distance: number;
  completionProb: number;
  xtGain: number;
  tacticalValue: number;
  lanePressure: number;
  isActual: boolean;
  outcomeLabel: string; // for actual
  reasons: string[];
};

export type PassAnalysis = {
  eventId: string;
  actual: PassOption;
  alternatives: PassOption[];
  bestAlternative: PassOption | null;
  missed: boolean;
  missedValue: number; // how much better best alt was
  summary: string;
};

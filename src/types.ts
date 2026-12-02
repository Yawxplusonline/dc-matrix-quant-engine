export type BookmakerName = 'Betwinner Ghana' | 'SportyBet' | '1xBet';

export type CurrencyCode = 'GHS' | 'USD';

export type FilterMode = 'strict' | 'audit';

export type DirectionCode = '1&GG' | '2&GG';

export type DirectionFilter = 'ALL' | DirectionCode | 'HOME_100' | 'AWAY_100';

export type FavoriteSide = 'home' | 'away';

export type ExecutionTier = 'safe' | 'yield';

export type CalibrationMode = 'calibrated' | 'legacy';

export type ActiveTab = 'scanner' | 'ledger' | 'backtest';

export type BetStatus = 'pending' | 'won' | 'lost' | 'void';

export interface LeagueIntelligence {
  rank: number;
  country: string;
  tier: string;
  bttsPct: number;
  baseMult: number;
  prime1GG: boolean;
  prime2GG: boolean;
  awayGoalsPerGame: number;
  profile: string;
}

export interface ClubBttsProfile {
  club: string;
  league: string;
  overallBttsPct: number;
  recordLabel: string;
  homeBttsPct: number | null;
  awayBttsPct: number | null;
  perfectHomeBtts?: boolean;
  perfectAwayBtts?: boolean;
  zeroFts?: boolean;
  note: string;
}

export interface BlacklistedLeague {
  name: string;
  under25Stat: string;
  reason: string;
}

export interface BookmakerOdds {
  fav: number;
  dog05: number;
  btts: number;
  favbtts: number;
}

export interface MatchContextFlags {
  favMidweekFatigue?: boolean;
  dogKeyStrikerOut?: boolean;
  favKeyDefenderOut?: boolean;
}

export interface Fixture {
  id: string;
  home: string;
  away: string;
  league: string;
  kickoff: string;
  favSide: FavoriteSide;
  homeXg: number;
  awayXg: number;
  rho: number;
  favCleanSheetPct: number;
  dogFailedToScorePct: number;
  dogVenueFtsPct?: number; // Venue-specific Home/Away FTS % (Hard rule: <= 33%)
  dogScoredLast5?: number; // Matches scored out of last 5 (Quick filter: >= 4)
  homeTeamBttsPct?: number; // Hard exclusion: >= 55%
  awayTeamBttsPct?: number; // Hard exclusion: >= 55%
  combinedXga?: number; // Quick filter: >= 2.0
  setPieceMismatch: boolean;
  context?: MatchContextFlags;
  odds: BookmakerOdds;
  isCustom?: boolean;
  source?: 'seed' | 'custom' | 'csv' | 'live-api';
}

export interface EngineSettings {
  calibrationMode: CalibrationMode;
  marketBlendWeight: number; // 0.0 to 0.5 (default 0.30 in calibrated mode)
  maxSlateExposurePct: number; // 5 to 30 (default 15%)
}

export interface TargetScoreline {
  label: string;
  home: number;
  away: number;
  prob: number;
}

export interface ClubRadarMatch {
  homeProfile: ClubBttsProfile | null;
  awayProfile: ClubBttsProfile | null;
  perfectHomeVenueHit: boolean;
  perfectAwayVenueHit: boolean;
  hasAnyWatchlistClub: boolean;
}

export interface GateAudit {
  gate0Pass: boolean; // 12-Core-Club Lock + League Blacklist
  isCoreClubMatch: boolean;
  gate1Pass: boolean; // DC Sum & EV + Odds Fingerprint
  gate2Pass: boolean; // Shutout Favorite (Fav CS < 30%, Hard cap <= 35%)
  gate3Pass: boolean; // Toothless Underdog (FTS <= 25%, Venue FTS <= 33%, xG >= 1.0, 4/5 form)
  gate4Pass: boolean; // Low-BTTS Outlier (>= 55% both clubs) & Openness (Comb xG > 3.0 & xGA > 2.0)
  gate4LowBttsOk: boolean;
  gate4OpennessOk: boolean;
  gate4Bonus: boolean; // Set-Piece Mismatch
  gate5Bonus: boolean; // Whitelisted league / Directional / Watchlist
  oddsFavOk: boolean;
  oddsDog05Ok: boolean;
}

export interface MarketDeVigMetrics {
  estVigPct: number;
  impliedDog05Prob: number;
  deviggedDog05Prob: number;
  rawDcDog05Prob: number;
  impliedFavBttsProb: number;
  deviggedFavBttsProb: number;
  rawDcFavBttsProb: number;
}

export interface MatchEvaluation {
  adjOdds: BookmakerOdds;
  blacklistEntry: BlacklistedLeague | null;
  leagueIntel: LeagueIntelligence | null;
  clubRadar: ClubRadarMatch;
  directionCode: DirectionCode;
  effectiveMultiplier: number;
  directionalBonusLabel: string;
  hasDirectionalBoost: boolean;
  requiredMaxCS: number;
  resolvedHomeBttsPct: number;
  resolvedAwayBttsPct: number;
  resolvedDogVenueFtsPct: number;
  resolvedDogScoredLast5: number;
  resolvedCombinedXg: number;
  resolvedCombinedXga: number;
  adjustedHomeLambda: number;
  adjustedAwayLambda: number;
  displayMatrix: number[][];
  probFavWin: number;
  probDraw: number;
  probDogWin: number;
  probDogOver05: number;
  probBTTS: number;
  probOver25: number;
  probFavWinAndBTTS: number;
  fairOddsDog05: number;
  fairOddsFavBTTS: number;
  evDog05: number;
  evFavBTTS: number;
  kellyQuarterDog05: number;
  kellyQuarterFavBTTS: number;
  marketMetrics: MarketDeVigMetrics;
  targetScorelines: TargetScoreline[];
  dogXg: number;
  gates: GateAudit;
  isQualified: boolean;
}

export interface SlipLeg {
  key: string; // `${fixtureId}:${tier}`
  fixtureId: string;
  tier: ExecutionTier;
}

export interface BetRecord {
  id: string;
  createdAt: string;
  bookmaker: BookmakerName;
  league: string;
  matchLabel: string;
  marketLabel: string;
  tier: ExecutionTier | 'multi';
  placedOdds: number;
  closingOdds: number | null;
  modelProb: number;
  devigMarketProb: number;
  expectedEvPct: number;
  stake: number;
  currency: CurrencyCode;
  status: BetStatus;
}

export interface HistoricalMatch {
  id: string;
  season: string;
  date: string;
  league: string;
  home: string;
  away: string;
  favSide: FavoriteSide;
  homeXg: number;
  awayXg: number;
  rho: number;
  favCleanSheetPct: number;
  dogFailedToScorePct: number;
  setPieceMismatch: boolean;
  odds: BookmakerOdds;
  homeGoals: number;
  awayGoals: number;
}

export interface ToastItem {
  id: number;
  message: string;
  isError?: boolean;
}

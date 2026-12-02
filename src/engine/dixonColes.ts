import { findClubWatchlistProfile } from '../data/clubWatchlist';
import { BLACKLISTED_LEAGUES, BOOKMAKER_ODDS_OFFSET } from '../data/leagues';
import type {
  BlacklistedLeague,
  BookmakerName,
  CurrencyCode,
  DirectionCode,
  EngineSettings,
  Fixture,
  LeagueIntelligence,
  MatchEvaluation,
  TargetScoreline,
} from '../types';

const FACTORIALS = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800];

export const DEFAULT_ENGINE_SETTINGS: EngineSettings = {
  calibrationMode: 'calibrated',
  marketBlendWeight: 0.3,
  maxSlateExposurePct: 15,
};

function factorial(n: number): number {
  if (n < FACTORIALS.length) return FACTORIALS[n];
  let res = FACTORIALS[FACTORIALS.length - 1];
  for (let i = FACTORIALS.length; i <= n; i++) res *= i;
  return res;
}

export function poissonPMF(k: number, lambda: number): number {
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

export function dixonColesTau(
  x: number,
  y: number,
  l1: number,
  l2: number,
  rho: number
): number {
  if (x === 0 && y === 0) return 1 - l1 * l2 * rho;
  if (x === 0 && y === 1) return 1 + l1 * rho;
  if (x === 1 && y === 0) return 1 + l2 * rho;
  if (x === 1 && y === 1) return 1 - rho;
  return 1.0;
}

export function findBlacklistedLeague(leagueName: string): BlacklistedLeague | null {
  return BLACKLISTED_LEAGUES.find((b) => b.name === leagueName) ?? null;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const sign = safeAmount < 0 ? '-' : '';
  const sym = currency === 'GHS' ? 'GHS ' : '$';
  return `${sign}${sym}${Math.abs(safeAmount).toFixed(2)}`;
}

export function formatSignedMoney(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const sign = safeAmount > 0 ? '+' : safeAmount < 0 ? '-' : '';
  const sym = currency === 'GHS' ? 'GHS ' : '$';
  return `${sign}${sym}${Math.abs(safeAmount).toFixed(2)}`;
}

/**
 * Estimates the de-vigged fair probability of a 2-way or combo market by stripping
 * typical bookmaker margin (e.g., ~6.5% on Dog O0.5 and ~9.5% on 1&GG/2&GG combos).
 */
function devigProbability(bookOdds: number, assumedOverround: number): number {
  const rawImplied = 1 / Math.max(1.01, bookOdds);
  return Math.max(0.02, Math.min(0.95, rawImplied / (1 + assumedOverround)));
}

/**
 * Infers baseline Poisson lambdas (homeXg, awayXg) from 1X2 decimal odds and an estimated
 * expected total goals line (defaults to 2.85 or derived from Over 2.5 odds).
 * Used when ingesting live upcoming fixtures from The Odds API.
 */
export function inferLambdasFromMarketOdds(
  homeOdds: number,
  drawOdds: number,
  awayOdds: number,
  over25Odds?: number
): { homeXg: number; awayXg: number } {
  const invH = 1 / Math.max(1.02, homeOdds);
  const invD = 1 / Math.max(1.02, drawOdds);
  const invA = 1 / Math.max(1.02, awayOdds);
  const sum = invH + invD + invA;
  const pHome = invH / sum;
  const pAway = invA / sum;

  // Estimate expected total goals from Over 2.5 odds when available
  let totalGoals = 2.85;
  if (over25Odds && over25Odds > 1.05 && over25Odds < 5.0) {
    const pOver25 = devigProbability(over25Odds, 0.055);
    // Monotonic lookup/approximation for Poisson(lambda) P(X >= 3)
    // At total = 2.65 -> P(O2.5) ~ 0.50; 3.20 -> ~0.62; 2.15 -> ~0.37
    totalGoals = Math.max(1.8, Math.min(4.2, 2.65 + (pOver25 - 0.5) * 4.4));
  }

  // Share of expected goals tracks non-draw win share smoothly
  const strengthDiff = pHome - pAway; // -1..1
  const homeShare = Math.max(0.22, Math.min(0.78, 0.52 + strengthDiff * 0.34));
  const homeXg = +(totalGoals * homeShare).toFixed(2);
  const awayXg = +(totalGoals * (1 - homeShare)).toFixed(2);

  return { homeXg, awayXg };
}

export function evaluateMatch(
  match: Fixture,
  activeBookmaker: BookmakerName,
  leagueDatabase: Record<string, LeagueIntelligence>,
  settings: EngineSettings = DEFAULT_ENGINE_SETTINGS
): MatchEvaluation {
  const bmOffset = BOOKMAKER_ODDS_OFFSET[activeBookmaker] ?? {
    fav: 0,
    dog05: 0,
    btts: 0,
    favbtts: 0,
  };

  const adjOdds = {
    fav: Math.max(1.01, +(match.odds.fav + bmOffset.fav).toFixed(2)),
    dog05: Math.max(1.01, +(match.odds.dog05 + bmOffset.dog05).toFixed(2)),
    btts: Math.max(1.01, +(match.odds.btts + bmOffset.btts).toFixed(2)),
    favbtts: Math.max(1.01, +(match.odds.favbtts + bmOffset.favbtts).toFixed(2)),
  };

  const blacklistEntry = findBlacklistedLeague(match.league);
  const leagueIntel = leagueDatabase[match.league] ?? null;
  const homeProfile = findClubWatchlistProfile(match.home);
  const awayProfile = findClubWatchlistProfile(match.away);
  const clubRadar = {
    homeProfile,
    awayProfile,
    perfectHomeVenueHit: Boolean(homeProfile?.perfectHomeBtts),
    perfectAwayVenueHit: Boolean(awayProfile?.perfectAwayBtts),
    hasAnyWatchlistClub: Boolean(homeProfile || awayProfile),
  };

  const isHomeFav = match.favSide === 'home';
  const directionCode: DirectionCode = isHomeFav ? '1&GG' : '2&GG';
  const isCalibrated = settings.calibrationMode === 'calibrated';

  // Directional Home vs. Away Underdog Weighting Rules
  let effectiveMultiplier = 1.0;
  let directionalBonusLabel = 'Standard Directional Weight';
  let hasDirectionalBoost = false;

  if (leagueIntel) {
    if (isCalibrated) {
      // Anti-double-counting calibration: center around 60% BTTS baseline with gentle shrinkage
      // because team base xG already embeds most of the league scoring rate.
      const bttsExcess = Math.max(-0.04, (leagueIntel.bttsPct - 60.0) / 100);
      effectiveMultiplier = +(1.0 + bttsExcess * 0.4).toFixed(3);
      if (!isHomeFav && leagueIntel.prime2GG) {
        effectiveMultiplier = +(effectiveMultiplier + 0.025).toFixed(3);
        directionalBonusLabel = '2&GG Home Dog Crowd Push (+2.5% Cal)';
        hasDirectionalBoost = true;
      } else if (isHomeFav && leagueIntel.prime1GG) {
        effectiveMultiplier = +(effectiveMultiplier + 0.015).toFixed(3);
        directionalBonusLabel = '1&GG Away Dog Specialist (+1.5% Cal)';
        hasDirectionalBoost = true;
      }
    } else {
      // Legacy Prototype mode (original aggressive multipliers)
      effectiveMultiplier = leagueIntel.baseMult;
      if (!isHomeFav && leagueIntel.prime2GG) {
        effectiveMultiplier = +(effectiveMultiplier + 0.04).toFixed(2);
        directionalBonusLabel = '2&GG Home Dog Crowd Push (+4%)';
        hasDirectionalBoost = true;
      } else if (isHomeFav && leagueIntel.prime1GG) {
        effectiveMultiplier = +(effectiveMultiplier + 0.03).toFixed(2);
        directionalBonusLabel = '1&GG Away Dog Specialist (+3%)';
        hasDirectionalBoost = true;
      }
    }
  }

  // Contextual tactical modifiers (set-piece, fatigue, injuries)
  const ctx = match.context ?? {};
  const spFactor = match.setPieceMismatch ? (isCalibrated ? 1.02 : 1.03) : 1.0;
  const fatigueDogFactor = ctx.favMidweekFatigue ? 1.05 : 1.0;
  const fatigueFavFactor = ctx.favMidweekFatigue ? 0.96 : 1.0;
  const strikerOutFactor = ctx.dogKeyStrikerOut ? 0.82 : 1.0;
  const defenderOutFactor = ctx.favKeyDefenderOut ? 1.08 : 1.0;

  const dogMultiplier =
    (isCalibrated ? effectiveMultiplier : Math.sqrt(effectiveMultiplier)) *
    spFactor *
    fatigueDogFactor *
    strikerOutFactor *
    defenderOutFactor;

  const favMultiplier =
    (isCalibrated ? 1 + (effectiveMultiplier - 1) * 0.15 : 1 + (effectiveMultiplier - 1) * 0.25) *
    fatigueFavFactor;

  const l1 = Math.max(0.05, match.homeXg * (isHomeFav ? favMultiplier : dogMultiplier));
  const l2 = Math.max(0.05, match.awayXg * (!isHomeFav ? favMultiplier : dogMultiplier));
  const rho = match.rho;

  const MAX_GOALS = 10;
  const rawMatrix: number[][] = Array.from({ length: MAX_GOALS }, () =>
    Array<number>(MAX_GOALS).fill(0)
  );
  let totalProb = 0;

  for (let h = 0; h < MAX_GOALS; h++) {
    for (let a = 0; a < MAX_GOALS; a++) {
      const baseP = poissonPMF(h, l1) * poissonPMF(a, l2);
      const tau = Math.max(0.01, dixonColesTau(h, a, l1, l2, rho));
      const p = baseP * tau;
      rawMatrix[h][a] = p;
      totalProb += p;
    }
  }

  for (let h = 0; h < MAX_GOALS; h++) {
    for (let a = 0; a < MAX_GOALS; a++) {
      rawMatrix[h][a] /= totalProb;
    }
  }

  // Calibrated Score-State Consolation Adjustment (2-0 -> 2-1 & 3-0 -> 3-1)
  // Models favorite game-management relaxation when leading by 2+ goals against a leaky CS%
  if (isCalibrated && !blacklistEntry) {
    const leakiness = Math.max(-0.08, Math.min(0.12, (28 - match.favCleanSheetPct) * 0.004));
    if (Math.abs(leakiness) > 0.005) {
      const shiftPairs: [number, number, number, number][] = isHomeFav
        ? [
            [2, 0, 2, 1],
            [3, 0, 3, 1],
          ]
        : [
            [0, 2, 1, 2],
            [0, 3, 1, 3],
          ];
      for (const [fh, fa, th, ta] of shiftPairs) {
        const delta = rawMatrix[fh][fa] * leakiness;
        if (rawMatrix[fh][fa] - delta > 0.001 && rawMatrix[th][ta] + delta > 0.001) {
          rawMatrix[fh][fa] -= delta;
          rawMatrix[th][ta] += delta;
        }
      }
    }
  }

  const displayMatrix: number[][] = Array.from({ length: 6 }, () => Array<number>(6).fill(0));
  let probFavWin = 0;
  let probDraw = 0;
  let probDogWin = 0;
  let rawDcDogOver05 = 0;
  let probBTTS = 0;
  let probOver25 = 0;
  let rawDcFavWinAndBTTS = 0;
  const targetScorelines: TargetScoreline[] = [];

  for (let h = 0; h < MAX_GOALS; h++) {
    for (let a = 0; a < MAX_GOALS; a++) {
      const p = rawMatrix[h][a];
      const dh = Math.min(5, h);
      const da = Math.min(5, a);
      displayMatrix[dh][da] += p;

      const favGoals = isHomeFav ? h : a;
      const dogGoals = isHomeFav ? a : h;

      if (favGoals > dogGoals) probFavWin += p;
      else if (favGoals === dogGoals) probDraw += p;
      else probDogWin += p;

      if (dogGoals >= 1) rawDcDogOver05 += p;
      if (h >= 1 && a >= 1) probBTTS += p;
      if (h + a >= 3) probOver25 += p;

      if (favGoals > dogGoals && dogGoals >= 1) {
        rawDcFavWinAndBTTS += p;
        if (h <= 5 && a <= 5) {
          targetScorelines.push({ label: `${h}-${a}`, home: h, away: a, prob: p });
        }
      }
    }
  }

  targetScorelines.sort((a, b) => b.prob - a.prob);

  // Market De-Vig & Sharp Anchor Blending (reduces phantom EV in calibrated mode)
  const dog05Overround = 0.065; // Typical ~6.5% 2-way team totals margin
  const comboOverround = 0.095; // Typical ~9.5% Match Result & BTTS combo margin
  const impliedDog05Prob = 1 / adjOdds.dog05;
  const deviggedDog05Prob = devigProbability(adjOdds.dog05, dog05Overround);
  const impliedFavBttsProb = 1 / adjOdds.favbtts;
  const deviggedFavBttsProb = devigProbability(adjOdds.favbtts, comboOverround);

  const blendAlpha = isCalibrated
    ? Math.max(0, Math.min(0.5, settings.marketBlendWeight))
    : 0;

  const probDogOver05 = (1 - blendAlpha) * rawDcDogOver05 + blendAlpha * deviggedDog05Prob;
  const probFavWinAndBTTS =
    (1 - blendAlpha) * rawDcFavWinAndBTTS + blendAlpha * deviggedFavBttsProb;

  const fairOddsDog05 = probDogOver05 > 0 ? 1 / probDogOver05 : 99;
  const fairOddsFavBTTS = probFavWinAndBTTS > 0 ? 1 / probFavWinAndBTTS : 99;

  const evDog05 = (probDogOver05 * adjOdds.dog05 - 1) * 100;
  const evFavBTTS = (probFavWinAndBTTS * adjOdds.favbtts - 1) * 100;

  const kellyFullDog05 =
    adjOdds.dog05 > 1 ? Math.max(0, (probDogOver05 * adjOdds.dog05 - 1) / (adjOdds.dog05 - 1)) : 0;
  const kellyQuarterDog05 = Math.min(0.08, kellyFullDog05 * 0.25);

  const kellyFullFavBTTS =
    adjOdds.favbtts > 1
      ? Math.max(0, (probFavWinAndBTTS * adjOdds.favbtts - 1) / (adjOdds.favbtts - 1))
      : 0;
  const kellyQuarterFavBTTS = Math.min(0.06, kellyFullFavBTTS * 0.25);

  // Bookmaker Odds Fingerprint Checks (real competitive + clear favorite range)
  const oddsFavOk = adjOdds.fav >= 1.18 && adjOdds.fav <= 2.35;
  const oddsDog05Ok = adjOdds.dog05 <= 2.35;
  const oddsInFingerprint = oddsFavOk && oddsDog05Ok;

  // Quick Filter: Favorite Clean Sheet Rate < 30% (Hard Exclusion > 35%)
  const requiredMaxCS = 30;
  const dogXg = isHomeFav ? match.awayXg : match.homeXg;
  const resolvedCombinedXg = +(match.homeXg + match.awayXg).toFixed(2);
  const resolvedCombinedXga =
    match.combinedXga !== undefined
      ? match.combinedXga
      : +(resolvedCombinedXg * 0.78).toFixed(2);

  const fallbackLeagueBtts = leagueIntel
    ? Math.round(leagueIntel.bttsPct)
    : blacklistEntry
      ? 38
      : 58;
  const resolvedHomeBttsPct =
    match.homeTeamBttsPct ?? homeProfile?.overallBttsPct ?? fallbackLeagueBtts;
  const resolvedAwayBttsPct =
    match.awayTeamBttsPct ?? awayProfile?.overallBttsPct ?? fallbackLeagueBtts;
  const resolvedDogVenueFtsPct =
    match.dogVenueFtsPct ?? Math.min(100, Math.round(match.dogFailedToScorePct * 1.15));
  const resolvedDogScoredLast5 =
    match.dogScoredLast5 ?? (match.dogFailedToScorePct <= 25 ? 4 : 2);

  // Exclusive 12-Core-Club Lock + Hard Exclusion Rules & Quick Filters
  const isCoreClubMatch = clubRadar.hasAnyWatchlistClub;
  const gate0Pass = isCoreClubMatch && !blacklistEntry;
  const gate1Pass = evFavBTTS >= 3.0 && oddsInFingerprint;
  const gate2Pass = match.favCleanSheetPct < requiredMaxCS && match.favCleanSheetPct <= 35;
  const gate3Pass =
    match.dogFailedToScorePct <= 25 &&
    resolvedDogVenueFtsPct <= 33 &&
    dogXg >= 1.0 &&
    resolvedDogScoredLast5 >= 4 &&
    !ctx.dogKeyStrikerOut;

  const gate4LowBttsOk = resolvedHomeBttsPct >= 55 && resolvedAwayBttsPct >= 55;
  const gate4OpennessOk = resolvedCombinedXg > 3.0 && resolvedCombinedXga > 2.0;
  const gate4Pass = gate4LowBttsOk && gate4OpennessOk;

  const gate4Bonus = match.setPieceMismatch;
  const gate5Bonus = isCoreClubMatch;

  const isQualified = gate0Pass && gate1Pass && gate2Pass && gate3Pass && gate4Pass;

  return {
    adjOdds,
    blacklistEntry,
    leagueIntel,
    clubRadar,
    directionCode,
    effectiveMultiplier,
    directionalBonusLabel,
    hasDirectionalBoost,
    requiredMaxCS,
    resolvedHomeBttsPct,
    resolvedAwayBttsPct,
    resolvedDogVenueFtsPct,
    resolvedDogScoredLast5,
    resolvedCombinedXg,
    resolvedCombinedXga,
    adjustedHomeLambda: l1,
    adjustedAwayLambda: l2,
    displayMatrix,
    probFavWin,
    probDraw,
    probDogWin,
    probDogOver05,
    probBTTS,
    probOver25,
    probFavWinAndBTTS,
    fairOddsDog05,
    fairOddsFavBTTS,
    evDog05,
    evFavBTTS,
    kellyQuarterDog05,
    kellyQuarterFavBTTS,
    marketMetrics: {
      estVigPct: +(comboOverround * 100).toFixed(1),
      impliedDog05Prob,
      deviggedDog05Prob,
      rawDcDog05Prob: rawDcDogOver05,
      impliedFavBttsProb,
      deviggedFavBttsProb,
      rawDcFavBttsProb: rawDcFavWinAndBTTS,
    },
    targetScorelines,
    dogXg,
    gates: {
      gate0Pass,
      isCoreClubMatch,
      gate1Pass,
      gate2Pass,
      gate3Pass,
      gate4Pass,
      gate4LowBttsOk,
      gate4OpennessOk,
      gate4Bonus,
      gate5Bonus,
      oddsFavOk,
      oddsDog05Ok,
    },
    isQualified,
  };
}

export interface SlateRiskSummary {
  qualifiedCount: number;
  rawTotalYieldKellyPct: number;
  rawTotalSafeKellyPct: number;
  maxSlateExposurePct: number;
  yieldScaleFactor: number;
  safeScaleFactor: number;
  isYieldCapped: boolean;
  isSafeCapped: boolean;
}

export function computeSlateRiskSummary(
  evaluations: MatchEvaluation[],
  maxSlateExposurePct: number
): SlateRiskSummary {
  const qualified = evaluations.filter((ev) => ev.isQualified);
  const rawTotalYield = qualified.reduce((sum, ev) => sum + ev.kellyQuarterFavBTTS * 100, 0);
  const rawTotalSafe = qualified.reduce((sum, ev) => sum + ev.kellyQuarterDog05 * 100, 0);

  const cap = Math.max(5, Math.min(35, maxSlateExposurePct));
  const yieldScaleFactor = rawTotalYield > cap ? cap / rawTotalYield : 1;
  const safeScaleFactor = rawTotalSafe > cap ? cap / rawTotalSafe : 1;

  return {
    qualifiedCount: qualified.length,
    rawTotalYieldKellyPct: rawTotalYield,
    rawTotalSafeKellyPct: rawTotalSafe,
    maxSlateExposurePct: cap,
    yieldScaleFactor,
    safeScaleFactor,
    isYieldCapped: rawTotalYield > cap,
    isSafeCapped: rawTotalSafe > cap,
  };
}

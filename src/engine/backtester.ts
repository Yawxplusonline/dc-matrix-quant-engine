import { evaluateMatch } from './dixonColes';
import type {
  BookmakerName,
  CalibrationMode,
  Fixture,
  HistoricalMatch,
  LeagueIntelligence,
} from '../types';

export interface BacktestConfig {
  minEvPct: number;
  maxHomeFavCs: number;
  maxAwayFavCs: number;
  maxDogFts: number;
  enforceBlacklist: boolean;
  calibrationMode: CalibrationMode;
  marketBlendWeight: number;
  tier: 'yield' | 'safe';
  stakingMode: 'quarter-kelly' | 'eighth-kelly' | 'flat-2';
  startingBankroll: number;
}

export interface BacktestBetResult {
  matchId: string;
  date: string;
  league: string;
  matchLabel: string;
  direction: '1&GG' | '2&GG';
  score: string;
  odds: number;
  modelProb: number;
  evPct: number;
  stake: number;
  won: boolean;
  pnl: number;
  bankrollAfter: number;
}

export interface LeagueBacktestBreakdown {
  league: string;
  isBlacklisted: boolean;
  bets: number;
  wins: number;
  staked: number;
  pnl: number;
  roiPct: number;
}

export interface BacktestSummary {
  totalMatchesScanned: number;
  betsPlaced: number;
  wins: number;
  hitRatePct: number;
  totalStaked: number;
  netProfit: number;
  roiPct: number;
  finalBankroll: number;
  maxDrawdownPct: number;
  brierScore: number;
  avgModelProbPct: number;
  avgOdds: number;
  equityCurve: { index: number; date: string; bankroll: number }[];
  leagueBreakdown: LeagueBacktestBreakdown[];
  recentBets: BacktestBetResult[];
}

export function runHistoricalBacktest(
  matches: HistoricalMatch[],
  config: BacktestConfig,
  bookmaker: BookmakerName,
  leagueDatabase: Record<string, LeagueIntelligence>
): BacktestSummary {
  let bankroll = config.startingBankroll;
  let peakBankroll = bankroll;
  let maxDrawdownPct = 0;

  let wins = 0;
  let totalStaked = 0;
  let brierSum = 0;
  let probSum = 0;
  let oddsSum = 0;

  const equityCurve: { index: number; date: string; bankroll: number }[] = [
    { index: 0, date: matches[0]?.date ?? 'Start', bankroll },
  ];
  const betResults: BacktestBetResult[] = [];
  const leagueMap = new Map<
    string,
    { isBlacklisted: boolean; bets: number; wins: number; staked: number; pnl: number }
  >();

  for (const hm of matches) {
    const asFixture: Fixture = {
      id: hm.id,
      home: hm.home,
      away: hm.away,
      league: hm.league,
      kickoff: hm.date,
      favSide: hm.favSide,
      homeXg: hm.homeXg,
      awayXg: hm.awayXg,
      rho: hm.rho,
      favCleanSheetPct: hm.favCleanSheetPct,
      dogFailedToScorePct: hm.dogFailedToScorePct,
      setPieceMismatch: hm.setPieceMismatch,
      odds: hm.odds,
    };

    const ev = evaluateMatch(asFixture, bookmaker, leagueDatabase, {
      calibrationMode: config.calibrationMode,
      marketBlendWeight: config.marketBlendWeight,
      maxSlateExposurePct: 15,
    });

    const isHomeFav = hm.favSide === 'home';
    const maxAllowedCs = isHomeFav ? config.maxHomeFavCs : config.maxAwayFavCs;
    const targetEv = config.tier === 'yield' ? ev.evFavBTTS : ev.evDog05;
    const targetOdds = config.tier === 'yield' ? ev.adjOdds.favbtts : ev.adjOdds.dog05;
    const targetProb = config.tier === 'yield' ? ev.probFavWinAndBTTS : ev.probDogOver05;

    const passCoreLock = ev.gates.isCoreClubMatch;
    const passBlacklist = config.enforceBlacklist ? !ev.blacklistEntry : true;
    const passEv = targetEv >= config.minEvPct && ev.gates.oddsFavOk && ev.gates.oddsDog05Ok;
    const passCs = hm.favCleanSheetPct < maxAllowedCs && hm.favCleanSheetPct <= 35;
    const passFts = hm.dogFailedToScorePct <= config.maxDogFts && ev.dogXg >= 1.0;
    const passOpenness = ev.gates.gate4Pass;

    if (!(passCoreLock && passBlacklist && passEv && passCs && passFts && passOpenness)) continue;
    if (bankroll <= 1) break;

    let stakeFraction = 0.02;
    if (config.stakingMode === 'quarter-kelly') {
      stakeFraction =
        config.tier === 'yield' ? ev.kellyQuarterFavBTTS : ev.kellyQuarterDog05;
    } else if (config.stakingMode === 'eighth-kelly') {
      stakeFraction =
        (config.tier === 'yield' ? ev.kellyQuarterFavBTTS : ev.kellyQuarterDog05) * 0.5;
    }
    stakeFraction = Math.max(0.005, Math.min(0.06, stakeFraction));

    const stake = +(bankroll * stakeFraction).toFixed(2);
    const favGoals = isHomeFav ? hm.homeGoals : hm.awayGoals;
    const dogGoals = isHomeFav ? hm.awayGoals : hm.homeGoals;

    const won =
      config.tier === 'yield'
        ? favGoals > dogGoals && dogGoals >= 1
        : dogGoals >= 1;

    const pnl = won ? +(stake * (targetOdds - 1)).toFixed(2) : -stake;
    bankroll = +(bankroll + pnl).toFixed(2);
    if (bankroll > peakBankroll) peakBankroll = bankroll;
    const dd = peakBankroll > 0 ? ((peakBankroll - bankroll) / peakBankroll) * 100 : 0;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;

    if (won) wins++;
    totalStaked += stake;
    const outcome = won ? 1 : 0;
    brierSum += Math.pow(targetProb - outcome, 2);
    probSum += targetProb;
    oddsSum += targetOdds;

    betResults.push({
      matchId: hm.id,
      date: hm.date,
      league: hm.league,
      matchLabel: `${hm.home} vs ${hm.away}`,
      direction: ev.directionCode,
      score: `${hm.homeGoals}-${hm.awayGoals}`,
      odds: targetOdds,
      modelProb: targetProb,
      evPct: targetEv,
      stake,
      won,
      pnl,
      bankrollAfter: bankroll,
    });

    equityCurve.push({
      index: betResults.length,
      date: hm.date,
      bankroll,
    });

    const entry = leagueMap.get(hm.league) ?? {
      isBlacklisted: Boolean(ev.blacklistEntry),
      bets: 0,
      wins: 0,
      staked: 0,
      pnl: 0,
    };
    entry.bets++;
    if (won) entry.wins++;
    entry.staked += stake;
    entry.pnl += pnl;
    leagueMap.set(hm.league, entry);
  }

  const betsPlaced = betResults.length;
  const netProfit = +(bankroll - config.startingBankroll).toFixed(2);
  const roiPct = totalStaked > 0 ? (netProfit / totalStaked) * 100 : 0;
  const hitRatePct = betsPlaced > 0 ? (wins / betsPlaced) * 100 : 0;
  const brierScore = betsPlaced > 0 ? brierSum / betsPlaced : 0;
  const avgModelProbPct = betsPlaced > 0 ? (probSum / betsPlaced) * 100 : 0;
  const avgOdds = betsPlaced > 0 ? oddsSum / betsPlaced : 0;

  const leagueBreakdown: LeagueBacktestBreakdown[] = Array.from(leagueMap.entries())
    .map(([league, stats]) => ({
      league,
      isBlacklisted: stats.isBlacklisted,
      bets: stats.bets,
      wins: stats.wins,
      staked: +stats.staked.toFixed(2),
      pnl: +stats.pnl.toFixed(2),
      roiPct: stats.staked > 0 ? (stats.pnl / stats.staked) * 100 : 0,
    }))
    .sort((a, b) => b.pnl - a.pnl);

  return {
    totalMatchesScanned: matches.length,
    betsPlaced,
    wins,
    hitRatePct,
    totalStaked: +totalStaked.toFixed(2),
    netProfit,
    roiPct,
    finalBankroll: bankroll,
    maxDrawdownPct,
    brierScore,
    avgModelProbPct,
    avgOdds,
    equityCurve,
    leagueBreakdown,
    recentBets: [...betResults].reverse().slice(0, 25),
  };
}

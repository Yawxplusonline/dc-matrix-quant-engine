import { BookmarkCheck, Copy, Cpu, Lock, ShieldCheck, Zap } from 'lucide-react';
import { computeAutoConfidence } from '../engine/autoPipeline';
import { formatMoney, type SlateRiskSummary } from '../engine/dixonColes';
import type {
  BookmakerName,
  CurrencyCode,
  EngineSettings,
  ExecutionTier,
  Fixture,
  MatchEvaluation,
} from '../types';
import { ScorelineMatrix } from './ScorelineMatrix';

interface MatchDetailPanelProps {
  match: Fixture;
  evaluation: MatchEvaluation;
  engineSettings: EngineSettings;
  slateRisk: SlateRiskSummary;
  activeBookmaker: BookmakerName;
  currency: CurrencyCode;
  bankroll: number;
  isSafeLogged: boolean;
  isYieldLogged: boolean;
  onCopySignal: (tier: ExecutionTier) => void;
  onLogBet: (tier: ExecutionTier, stake: number) => void;
}

export function MatchDetailPanel({
  match,
  evaluation,
  engineSettings,
  slateRisk,
  activeBookmaker,
  currency,
  bankroll,
  isSafeLogged,
  isYieldLogged,
  onCopySignal,
  onLogBet,
}: MatchDetailPanelProps) {
  const isHomeFav = match.favSide === 'home';
  const targetCode = isHomeFav ? '1 & GG (Home Win & Yes)' : '2 & GG (Away Win & Yes)';
  const shortMarketCode = isHomeFav ? '1 & GG' : '2 & GG';
  const favTeam = isHomeFav ? match.home : match.away;
  const dogTeam = isHomeFav ? match.away : match.home;
  const conf = computeAutoConfidence(evaluation);

  const gateItems = [
    {
      title: '0. 12-Club Lock',
      pass: evaluation.gates.gate0Pass,
      isBonus: false,
      metric: evaluation.gates.isCoreClubMatch ? 'VERIFIED' : 'BLOCKED',
      sub: 'Exclusive Core Squad',
    },
    {
      title: '1. DC Sum & EV',
      pass: evaluation.gates.gate1Pass,
      isBonus: false,
      metric: `${evaluation.evFavBTTS >= 0 ? '+' : ''}${evaluation.evFavBTTS.toFixed(1)}% EV`,
      sub: 'Req: ≥ +3% & Odds',
    },
    {
      title: '2. Shutout Fav',
      pass: evaluation.gates.gate2Pass,
      isBonus: false,
      metric: `${match.favCleanSheetPct}% CS`,
      sub: 'Req: <30% (Max 35%)',
    },
    {
      title: '3. Toothless Dog',
      pass: evaluation.gates.gate3Pass,
      isBonus: false,
      metric: `${match.dogFailedToScorePct}% / ${evaluation.resolvedDogVenueFtsPct}%v`,
      sub: `xG ${evaluation.dogXg.toFixed(2)}≥1.0 • ${evaluation.resolvedDogScoredLast5}/5`,
    },
    {
      title: '4. BTTS & Open',
      pass: evaluation.gates.gate4Pass,
      isBonus: false,
      metric: !evaluation.gates.gate4LowBttsOk
        ? `OUTLIER ${Math.min(evaluation.resolvedHomeBttsPct, evaluation.resolvedAwayBttsPct)}%`
        : `${evaluation.resolvedHomeBttsPct}% / ${evaluation.resolvedAwayBttsPct}%`,
      sub: `ΣxG ${evaluation.resolvedCombinedXg.toFixed(1)} • xGA ${evaluation.resolvedCombinedXga.toFixed(1)}`,
    },
    {
      title: '5. Auto Grade',
      pass: evaluation.isQualified,
      isBonus: true,
      metric: conf.grade,
      sub: evaluation.isQualified ? `Score ${conf.score}/100` : 'Auto-Skipped',
    },
  ];

  const effectiveSafeKelly = evaluation.kellyQuarterDog05 * slateRisk.safeScaleFactor;
  const effectiveYieldKelly = evaluation.kellyQuarterFavBTTS * slateRisk.yieldScaleFactor;
  const safeStakeAmt = bankroll * effectiveSafeKelly;
  const yieldStakeAmt = bankroll * effectiveYieldKelly;

  return (
    <section className="xl:col-span-7 flex flex-col gap-5">
      {/* Read-Only Autopilot Engine Status Strip (Zero Manual Inputs) */}
      <div className="bg-slate-900/95 border border-emerald-500/25 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
            <Cpu className="w-3.5 h-3.5" />
            Auto-Optimizer Locked:
          </span>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-950 text-slate-200 border border-slate-800">
            Calibrated Dixon-Coles
          </span>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-950 text-amber-300 border border-slate-800">
            {Math.round(engineSettings.marketBlendWeight * 100)}% De-Vig Anchor
          </span>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-800">
            Score-State Adj ON
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
            <Lock className="w-3 h-3" />
            Slate Risk Cap: {slateRisk.maxSlateExposurePct}%
            {slateRisk.isYieldCapped
              ? ` (Scaled ${(slateRisk.yieldScaleFactor * 100).toFixed(0)}%)`
              : ` (Active ${slateRisk.rawTotalYieldKellyPct.toFixed(1)}%)`}
          </span>
        </div>
      </div>

      {/* Selected Match Header & Automated Intelligence Banner */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700">
                {match.league}
              </span>

              {evaluation.leagueIntel && (
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  2026/27 BTTS: {evaluation.leagueIntel.bttsPct.toFixed(1)}% (
                  {evaluation.effectiveMultiplier.toFixed(2)}x)
                </span>
              )}

              {match.setPieceMismatch && (
                <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  <Zap className="w-3 h-3" /> Auto Set-Piece Edge
                </span>
              )}

              {evaluation.clubRadar.perfectHomeVenueHit && (
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/45">
                  ★ {match.home}: 100% HOME BTTS
                </span>
              )}

              {evaluation.clubRadar.perfectAwayVenueHit && (
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/45">
                  ★ {match.away}: 100% AWAY BTTS
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {match.home} vs {match.away}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Favorite: <span className="text-white font-medium">{favTeam}</span> vs{' '}
              {isHomeFav ? 'Away' : 'Home'} Underdog:{' '}
              <span className="text-white font-medium">{dogTeam}</span> • Target:{' '}
              <span className="text-emerald-400 font-mono font-semibold">{targetCode}</span>
            </p>
          </div>

          {evaluation.isQualified ? (
            <div className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {conf.grade} • {conf.score}/100
            </div>
          ) : (
            <div className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-rose-500/20 text-rose-400 border border-rose-500/40">
              ⛔ AUTO-REJECTED BY HARD RULES
            </div>
          )}
        </div>

        {/* Auto-Intel & De-Vig Comparison */}
        <div className="mt-3 grid grid-cols-1 lg:grid-cols-12 gap-2.5 text-xs">
          <div className="lg:col-span-7 px-3 py-2 rounded-lg bg-slate-950/90 border border-slate-800/90 text-slate-300 flex items-start gap-2">
            <span className="text-amber-400 font-bold shrink-0">AUTO INTEL:</span>
            <span>
              {evaluation.leagueIntel?.profile ??
                'Core Club Match verified through automated Dixon-Coles and Hard Exclusion pipeline.'}
            </span>
          </div>

          <div className="lg:col-span-5 px-3 py-2 rounded-lg bg-slate-950/90 border border-slate-800/90 font-mono text-[11px] flex flex-col justify-center gap-0.5">
            <div className="flex justify-between text-slate-400">
              <span>De-Vig Market ({shortMarketCode}):</span>
              <span className="text-slate-200">
                {(evaluation.marketMetrics.deviggedFavBttsProb * 100).toFixed(1)}%{' '}
                <span className="text-slate-500">
                  (Vig ~{evaluation.marketMetrics.estVigPct}%)
                </span>
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Raw DC → Calibrated:</span>
              <span className="text-emerald-400 font-semibold">
                {(evaluation.marketMetrics.rawDcFavBttsProb * 100).toFixed(1)}% →{' '}
                {(evaluation.probFavWinAndBTTS * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* 6-Gate Automated Audit Strip */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Automated 6-Gate Zero-Mistake Filter Audit
            </span>
            <span className="text-[11px] font-mono text-emerald-400">
              100% System-Computed • Read-Only
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {gateItems.map((g) => {
              const style = g.isBonus
                ? g.pass
                  ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400'
                : g.pass
                  ? 'bg-emerald-950/25 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-950/30 border-rose-500/45 text-rose-300';
              const icon = g.isBonus ? (g.pass ? '★' : '•') : g.pass ? '✓' : '✕';

              return (
                <div key={g.title} className={`p-2.5 rounded-lg border ${style}`}>
                  <div className="flex items-center justify-between text-[10px] font-semibold opacity-90">
                    <span className="truncate">{g.title}</span>
                    <span>{icon}</span>
                  </div>
                  <div className="font-mono text-xs font-bold mt-1">{g.metric}</div>
                  <div className="text-[10px] opacity-75 mt-0.5 truncate">{g.sub}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Autonomous Read-Only Telemetry & 6x6 Scoreline Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Auto-Telemetry Panel (5 cols, ZERO manual inputs) */}
        <div className="lg:col-span-5 bg-slate-900/95 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
              <span>Auto-Calibrated Parameters</span>
              <span className="text-[10px] font-mono text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25">
                AUTO-LOCKED
              </span>
            </h3>

            {/* Auto-Computed Poisson Lambdas & Rho */}
            <div className="grid grid-cols-3 gap-2 mb-3 text-center">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-[10px] text-slate-400">Home λ₁</div>
                <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                  {match.homeXg.toFixed(2)}
                </div>
                <div className="text-[9px] font-mono text-emerald-400">
                  Adj {evaluation.adjustedHomeLambda.toFixed(2)}
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-[10px] text-slate-400">Away λ₂</div>
                <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                  {match.awayXg.toFixed(2)}
                </div>
                <div className="text-[9px] font-mono text-emerald-400">
                  Adj {evaluation.adjustedAwayLambda.toFixed(2)}
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-[10px] text-slate-400">DC Rho ρ</div>
                <div className="font-mono text-base font-bold text-amber-400 tabular-nums mt-0.5">
                  {match.rho.toFixed(2)}
                </div>
                <div className="text-[9px] text-slate-500">Low-Score</div>
              </div>
            </div>

            {/* Auto-Verified Hard Rule Telemetry Grid */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/70 text-xs">
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[9px] text-slate-400">Fav CS% (&lt;30)</div>
                <div
                  className={`font-mono font-bold mt-0.5 tabular-nums ${
                    evaluation.gates.gate2Pass ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {match.favCleanSheetPct}%
                </div>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[9px] text-slate-400">Dog FTS (≤25)</div>
                <div
                  className={`font-mono font-bold mt-0.5 tabular-nums ${
                    match.dogFailedToScorePct <= 25 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {match.dogFailedToScorePct}%
                </div>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[9px] text-slate-400">Venue FTS (≤33)</div>
                <div
                  className={`font-mono font-bold mt-0.5 tabular-nums ${
                    evaluation.resolvedDogVenueFtsPct <= 33 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {evaluation.resolvedDogVenueFtsPct}%
                </div>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[9px] text-slate-400">Home BTTS (≥55)</div>
                <div
                  className={`font-mono font-bold mt-0.5 tabular-nums ${
                    evaluation.resolvedHomeBttsPct >= 55 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {evaluation.resolvedHomeBttsPct}%
                </div>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[9px] text-slate-400">Away BTTS (≥55)</div>
                <div
                  className={`font-mono font-bold mt-0.5 tabular-nums ${
                    evaluation.resolvedAwayBttsPct >= 55 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {evaluation.resolvedAwayBttsPct}%
                </div>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[9px] text-slate-400">Form / ΣxGA</div>
                <div className="font-mono font-bold mt-0.5 text-amber-300 tabular-nums">
                  {evaluation.resolvedDogScoredLast5}/5 • {evaluation.resolvedCombinedXga.toFixed(1)}
                </div>
              </div>
            </div>
          </div>

          {/* Read-Only Auto-Synced Bookmaker Odds Fingerprint */}
          <div className="pt-3 border-t border-slate-800">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2.5 flex items-center justify-between">
              <span>Auto-Synced Odds ({activeBookmaker})</span>
              <span className="text-[10px] font-mono text-slate-500">Live Feed</span>
            </h4>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">Fav Win</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {evaluation.adjOdds.fav.toFixed(2)}
                </span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">Dog O0.5</span>
                <span className="font-mono font-bold text-amber-300 tabular-nums">
                  {evaluation.adjOdds.dog05.toFixed(2)}
                </span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">BTTS GG</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {evaluation.adjOdds.btts.toFixed(2)}
                </span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-emerald-500/40 flex items-center justify-between">
                <span className="text-[10px] text-emerald-400">{shortMarketCode}</span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  {evaluation.adjOdds.favbtts.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 6x6 Scoreline Matrix */}
        <ScorelineMatrix
          evaluation={evaluation}
          favSide={match.favSide}
          homeTeam={match.home}
          awayTeam={match.away}
        />
      </div>

      {/* TWO-TIER AUTOMATED EXECUTION CARDS */}
      {evaluation.isQualified ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* TIER 1: SAFE TIER (AMBER ACCENT) */}
          <div className="bg-gradient-to-b from-slate-900 to-[#090D16] border border-amber-500/35 rounded-xl p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 px-2.5 py-1 bg-amber-500/15 border-b border-l border-amber-500/35 rounded-bl-lg text-[10px] font-mono font-bold text-amber-300 uppercase">
              Safe Tier • Auto-Verified
            </div>

            <div>
              <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
                Tier 1: Consolation Insurance
              </div>
              <h3 className="text-base font-bold text-white pr-32">
                {dogTeam} Over 0.5 Team Goals
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Wins even if the underdog shocks the favorite with a 1-1 draw or 1-2 upset.
              </p>

              <div className="grid grid-cols-3 gap-2 my-4 bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Cal Prob</div>
                  <div className="font-mono text-base font-bold text-white tabular-nums">
                    {(evaluation.probDogOver05 * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Fair / Book</div>
                  <div className="font-mono text-sm font-bold text-slate-200 tabular-nums">
                    <span className="text-slate-400">{evaluation.fairOddsDog05.toFixed(2)}</span> /{' '}
                    <span className="text-amber-300">{evaluation.adjOdds.dog05.toFixed(2)}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Expected Val</div>
                  <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                    +{evaluation.evDog05.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
              <div>
                <div className="text-[10px] text-slate-400 uppercase">Auto-Sized Kelly Stake</div>
                <div className="font-mono text-sm font-bold text-white tabular-nums">
                  {formatMoney(safeStakeAmt, currency)}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    ({(effectiveSafeKelly * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSafeLogged}
                  onClick={() => onLogBet('safe', Math.max(1, +safeStakeAmt.toFixed(2)))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  {isSafeLogged ? 'Logged' : 'Track'}
                </button>
                <button
                  type="button"
                  onClick={() => onCopySignal('safe')}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Safe Tip
                </button>
              </div>
            </div>
          </div>

          {/* TIER 2: HIGH-YIELD TIER (EMERALD ACCENT) */}
          <div className="bg-gradient-to-b from-slate-900 to-[#090D16] border border-emerald-500/45 rounded-xl p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden shadow-lg shadow-emerald-950/25">
            <div className="absolute top-0 right-0 px-2.5 py-1 bg-emerald-500/20 border-b border-l border-emerald-500/45 rounded-bl-lg text-[10px] font-mono font-bold text-emerald-300 uppercase">
              High-Yield • {conf.grade}
            </div>

            <div>
              <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
                Tier 2: Primary Alpha Target
              </div>
              <h3 className="text-base font-bold text-white pr-32">
                {favTeam} Win &amp; BTTS ({shortMarketCode})
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Maximum payout when favorite wins{' '}
                {isHomeFav ? '2-1, 3-1, 3-2, 4-1, or 4-2' : '1-2, 1-3, 2-3, 1-4, or 2-4'}.
              </p>

              <div className="grid grid-cols-3 gap-2 my-4 bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Cal Prob</div>
                  <div className="font-mono text-base font-bold text-white tabular-nums">
                    {(evaluation.probFavWinAndBTTS * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Fair / Book</div>
                  <div className="font-mono text-sm font-bold text-slate-200 tabular-nums">
                    <span className="text-slate-400">{evaluation.fairOddsFavBTTS.toFixed(2)}</span> /{' '}
                    <span className="text-emerald-300">{evaluation.adjOdds.favbtts.toFixed(2)}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Expected Val</div>
                  <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                    +{evaluation.evFavBTTS.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
              <div>
                <div className="text-[10px] text-slate-400 uppercase">Auto-Sized Kelly Stake</div>
                <div className="font-mono text-sm font-bold text-white tabular-nums">
                  {formatMoney(yieldStakeAmt, currency)}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    ({(effectiveYieldKelly * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isYieldLogged}
                  onClick={() => onLogBet('yield', Math.max(1, +yieldStakeAmt.toFixed(2)))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-emerald-300 border border-emerald-500/35 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  {isYieldLogged ? 'Logged' : 'Track'}
                </button>
                <button
                  type="button"
                  onClick={() => onCopySignal('yield')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy {shortMarketCode} Tip
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-rose-950/20 border border-rose-500/40 rounded-xl p-5 text-center">
          <div className="text-sm font-bold text-rose-300 uppercase tracking-wider">
            ⛔ Tip Execution Auto-Blocked — Mistake Prevention Active
          </div>
          <p className="text-xs text-slate-300 mt-1 max-w-xl mx-auto">
            This fixture failed one or more mandatory Hard Exclusion Rules (Low-BTTS Outlier &lt;55%,
            Toothless Underdog FTS/Venue split, Shutout Favorite CS, or Minimum +5.0% Calibrated EV).
            The autonomous engine automatically refuses to generate a tip here.
          </p>
        </div>
      )}
    </section>
  );
}

import { useMemo } from 'react';
import { Cpu, ShieldCheck } from 'lucide-react';
import { HISTORICAL_DATASET_120 } from '../data/historicalDataset';
import { findOptimalBacktestStrategy } from '../engine/autoPipeline';
import { formatMoney, formatSignedMoney } from '../engine/dixonColes';
import type { BookmakerName, CurrencyCode, LeagueIntelligence } from '../types';
import { EquityChart } from './EquityChart';

interface BacktestPanelProps {
  activeBookmaker: BookmakerName;
  currency: CurrencyCode;
  bankroll: number;
  leagueDatabase: Record<string, LeagueIntelligence>;
}

export function BacktestPanel({
  activeBookmaker,
  currency,
  bankroll,
  leagueDatabase,
}: BacktestPanelProps) {
  // Zero manual sliders: the Grid Optimizer automatically sweeps parameter sets and locks onto the optimal configuration
  const optimized = useMemo(
    () =>
      findOptimalBacktestStrategy(
        HISTORICAL_DATASET_120,
        bankroll,
        activeBookmaker,
        leagueDatabase
      ),
    [bankroll, activeBookmaker, leagueDatabase]
  );

  const { bestConfig, summary: result, combinationsEvaluated } = optimized;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-slate-900/95 border border-emerald-500/30 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white">
              Autonomous Grid-Optimized Historical Backtester
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[10px] font-bold">
              <Cpu className="w-3 h-3" /> {combinationsEvaluated} STRATEGIES TESTED
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Automatically evaluated {combinationsEvaluated} parameter combinations on the{' '}
            <span className="text-emerald-300 font-semibold">
              12 Core BTTS Clubs Historical Sample (120 matches)
            </span>{' '}
            and locked onto the highest risk-adjusted ROI configuration with zero manual tuning.
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4" />
          Optimal Config Auto-Locked
        </div>
      </div>

      {/* Auto-Selected Optimal Parameters Strip (Read-Only, Zero Sliders) */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">Auto Min EV Gate</div>
          <div className="font-mono text-sm font-bold text-emerald-400 mt-0.5">
            ≥ +{bestConfig.minEvPct.toFixed(1)}%
          </div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">Auto Fav CS Cap</div>
          <div className="font-mono text-sm font-bold text-white mt-0.5">
            &lt; {bestConfig.maxHomeFavCs}%
          </div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">Auto Dog FTS Cap</div>
          <div className="font-mono text-sm font-bold text-white mt-0.5">
            ≤ {bestConfig.maxDogFts}%
          </div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">De-Vig Anchor Blend</div>
          <div className="font-mono text-sm font-bold text-amber-300 mt-0.5">
            {Math.round(bestConfig.marketBlendWeight * 100)}% Market
          </div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">Optimal Staking</div>
          <div className="font-mono text-sm font-bold text-cyan-300 mt-0.5">
            {bestConfig.stakingMode === 'quarter-kelly' ? 'Quarter-Kelly' : 'Eighth-Kelly'}
          </div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">Club Scope Lock</div>
          <div className="font-mono text-sm font-bold text-emerald-300 mt-0.5">12 Core Clubs</div>
        </div>
      </div>

      {/* Backtest KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Qualified Bets</div>
          <div className="font-mono text-lg font-bold text-white tabular-nums mt-1">
            {result.betsPlaced}{' '}
            <span className="text-xs font-normal text-slate-500">
              / {result.totalMatchesScanned}
            </span>
          </div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Hit Rate / Avg Pred</div>
          <div className="font-mono text-base font-bold text-white tabular-nums mt-1">
            {result.hitRatePct.toFixed(1)}%{' '}
            <span className="text-xs text-slate-400">/ {result.avgModelProbPct.toFixed(1)}%</span>
          </div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Net Profit</div>
          <div
            className={`font-mono text-lg font-bold tabular-nums mt-1 ${
              result.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatSignedMoney(result.netProfit, currency)}
          </div>
        </div>
        <div className="bg-slate-900/95 border border-emerald-500/30 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-emerald-400">Simulated ROI</div>
          <div
            className={`font-mono text-lg font-bold tabular-nums mt-1 ${
              result.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {result.roiPct >= 0 ? '+' : ''}
            {result.roiPct.toFixed(1)}%
          </div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Max Drawdown</div>
          <div className="font-mono text-lg font-bold text-rose-400 tabular-nums mt-1">
            {result.maxDrawdownPct.toFixed(1)}%
          </div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Brier / Avg Odds</div>
          <div className="font-mono text-base font-bold text-amber-300 tabular-nums mt-1">
            {result.brierScore.toFixed(3)}{' '}
            <span className="text-xs text-slate-400">@ {result.avgOdds.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Equity Curve + League ROI Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <EquityChart
            points={result.equityCurve.map((pt) => ({
              index: pt.index,
              label: pt.date,
              value: pt.bankroll,
            }))}
            baseline={bankroll}
            currency={currency}
            title="Auto-Optimized 12-Core-Club Bankroll Curve"
          />
        </div>

        <div className="lg:col-span-5 bg-slate-900/95 border border-slate-800 rounded-xl p-4 overflow-hidden">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
            Core Division Performance
          </h3>
          <div className="max-h-56 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                <tr>
                  <th className="py-1.5 pr-2">Division</th>
                  <th className="py-1.5 px-2 text-right">W/Bets</th>
                  <th className="py-1.5 px-2 text-right">ROI</th>
                  <th className="py-1.5 pl-2 text-right">P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono">
                {result.leagueBreakdown.map((row) => (
                  <tr key={row.league}>
                    <td className="py-1.5 pr-2 font-sans text-slate-200 truncate max-w-[165px]">
                      {row.league}
                    </td>
                    <td className="py-1.5 px-2 text-right text-slate-400">
                      {row.wins}/{row.bets}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-right font-semibold ${
                        row.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {row.roiPct >= 0 ? '+' : ''}
                      {row.roiPct.toFixed(0)}%
                    </td>
                    <td
                      className={`py-1.5 pl-2 text-right font-semibold ${
                        row.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {row.pnl >= 0 ? '+' : ''}
                      {row.pnl.toFixed(0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Simulated Bet Log Preview */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Recent Auto-Simulated Executions (Latest 25)
          </h3>
          <span className="text-[11px] text-slate-400">
            Final Bankroll:{' '}
            <strong className="font-mono text-white">
              {formatMoney(result.finalBankroll, currency)}
            </strong>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-2.5">Date</th>
                <th className="p-2.5">Match</th>
                <th className="p-2.5">League</th>
                <th className="p-2.5 text-center">Score</th>
                <th className="p-2.5 text-right">Odds</th>
                <th className="p-2.5 text-right">Cal Prob</th>
                <th className="p-2.5 text-right">EV</th>
                <th className="p-2.5 text-center">Result</th>
                <th className="p-2.5 text-right">P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {result.recentBets.map((b) => (
                <tr key={b.matchId} className="hover:bg-slate-800/30">
                  <td className="p-2.5 font-mono text-slate-400">{b.date}</td>
                  <td className="p-2.5 font-medium text-white">{b.matchLabel}</td>
                  <td className="p-2.5 text-slate-400">{b.league}</td>
                  <td className="p-2.5 text-center font-mono font-bold text-slate-200">
                    {b.score}
                  </td>
                  <td className="p-2.5 text-right font-mono text-slate-200">{b.odds.toFixed(2)}</td>
                  <td className="p-2.5 text-right font-mono text-slate-300">
                    {(b.modelProb * 100).toFixed(1)}%
                  </td>
                  <td className="p-2.5 text-right font-mono text-emerald-400">
                    +{b.evPct.toFixed(1)}%
                  </td>
                  <td className="p-2.5 text-center">
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                        b.won
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {b.won ? 'WON' : 'LOST'}
                    </span>
                  </td>
                  <td
                    className={`p-2.5 text-right font-mono font-bold ${
                      b.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatSignedMoney(b.pnl, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

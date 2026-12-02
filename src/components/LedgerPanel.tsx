import { Cpu, Download, RefreshCw } from 'lucide-react';
import { formatMoney, formatSignedMoney } from '../engine/dixonColes';
import type { BetRecord, BetStatus, CurrencyCode } from '../types';
import { EquityChart } from './EquityChart';

interface LedgerPanelProps {
  bets: BetRecord[];
  startingBankroll: number;
  currency: CurrencyCode;
  onUpdateBetStatus: (id: string, status: BetStatus) => void;
  onAutoSyncDailyTips: () => void;
}

function calcBetPnl(bet: BetRecord): number {
  if (bet.status === 'won') return +(bet.stake * (bet.placedOdds - 1)).toFixed(2);
  if (bet.status === 'lost') return -bet.stake;
  return 0;
}

export function LedgerPanel({
  bets,
  startingBankroll,
  currency,
  onUpdateBetStatus,
  onAutoSyncDailyTips,
}: LedgerPanelProps) {
  const settled = bets.filter((b) => b.status === 'won' || b.status === 'lost');
  const wins = settled.filter((b) => b.status === 'won').length;
  const totalStaked = settled.reduce((s, b) => s + b.stake, 0);
  const netPnl = settled.reduce((s, b) => s + calcBetPnl(b), 0);
  const roiPct = totalStaked > 0 ? (netPnl / totalStaked) * 100 : 0;
  const winRatePct = settled.length > 0 ? (wins / settled.length) * 100 : 0;

  const clvBets = bets.filter((b) => b.closingOdds !== null && b.closingOdds > 1.01);
  const avgClvPct =
    clvBets.length > 0
      ? clvBets.reduce((s, b) => s + (b.placedOdds / (b.closingOdds as number) - 1) * 100, 0) /
        clvBets.length
      : null;

  const brierScore =
    settled.length > 0
      ? settled.reduce((s, b) => {
          const outcome = b.status === 'won' ? 1 : 0;
          return s + Math.pow(b.modelProb - outcome, 2);
        }, 0) / settled.length
      : null;

  const chronoSettled = [...settled].reverse();
  let running = startingBankroll;
  let peak = startingBankroll;
  let maxDd = 0;
  const equityPoints = [{ index: 0, label: 'Start', value: startingBankroll }];
  chronoSettled.forEach((b, idx) => {
    running = +(running + calcBetPnl(b)).toFixed(2);
    if (running > peak) peak = running;
    const dd = peak > 0 ? ((peak - running) / peak) * 100 : 0;
    if (dd > maxDd) maxDd = dd;
    equityPoints.push({ index: idx + 1, label: b.matchLabel, value: running });
  });

  const buckets = [
    { label: '25% – 40%', min: 0.25, max: 0.4 },
    { label: '40% – 55%', min: 0.4, max: 0.55 },
    { label: '55% – 70%', min: 0.55, max: 0.7 },
    { label: '70% – 100%', min: 0.7, max: 1.01 },
  ].map((bucket) => {
    const inBucket = settled.filter((b) => b.modelProb >= bucket.min && b.modelProb < bucket.max);
    const avgPred =
      inBucket.length > 0
        ? (inBucket.reduce((s, b) => s + b.modelProb, 0) / inBucket.length) * 100
        : null;
    const actualHit =
      inBucket.length > 0
        ? (inBucket.filter((b) => b.status === 'won').length / inBucket.length) * 100
        : null;
    return { ...bucket, count: inBucket.length, avgPred, actualHit };
  });

  function handleExportCsv() {
    if (bets.length === 0) return;
    const header =
      'Date,Bookmaker,League,Match,Market,Tier,PlacedOdds,AutoClosingOdds,CLV_Pct,ModelProb,ExpectedEV,Stake,Status,PnL';
    const rows = bets.map((b) => {
      const clv =
        b.closingOdds && b.closingOdds > 1.01
          ? ((b.placedOdds / b.closingOdds - 1) * 100).toFixed(2)
          : '';
      return [
        b.createdAt,
        `"${b.bookmaker}"`,
        `"${b.league}"`,
        `"${b.matchLabel}"`,
        `"${b.marketLabel}"`,
        b.tier,
        b.placedOdds.toFixed(2),
        b.closingOdds ? b.closingOdds.toFixed(2) : '',
        clv,
        (b.modelProb * 100).toFixed(1),
        b.expectedEvPct.toFixed(1),
        b.stake.toFixed(2),
        b.status,
        calcBetPnl(b).toFixed(2),
      ].join(',');
    });
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dc-matrix-auto-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white">
              Autonomous Bet Ledger, CLV &amp; Auto-Compounding Bankroll
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[10px] font-bold">
              <Cpu className="w-3 h-3" /> AUTO-TRACKED
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Closing odds, CLV edge, Brier calibration, and compounded bankroll are computed automatically for your 12 Core Clubs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAutoSyncDailyTips}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Auto-Sync Today&rsquo;s Qualified Tips
          </button>
          <button
            type="button"
            disabled={bets.length === 0}
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Tracked / Settled</div>
          <div className="font-mono text-lg font-bold text-white tabular-nums mt-1">
            {bets.length} / {settled.length}
          </div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Net P&amp;L</div>
          <div
            className={`font-mono text-lg font-bold tabular-nums mt-1 ${
              netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatSignedMoney(netPnl, currency)}
          </div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Actual ROI</div>
          <div
            className={`font-mono text-lg font-bold tabular-nums mt-1 ${
              roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {roiPct >= 0 ? '+' : ''}
            {roiPct.toFixed(1)}%
          </div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Hit Rate</div>
          <div className="font-mono text-lg font-bold text-white tabular-nums mt-1">
            {settled.length > 0 ? `${winRatePct.toFixed(1)}%` : '—'}
          </div>
        </div>
        <div className="bg-slate-900/95 border border-emerald-500/30 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-emerald-400">Avg CLV Edge</div>
          <div
            className={`font-mono text-lg font-bold tabular-nums mt-1 ${
              avgClvPct === null
                ? 'text-slate-500'
                : avgClvPct >= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
            }`}
          >
            {avgClvPct === null ? '—' : `${avgClvPct >= 0 ? '+' : ''}${avgClvPct.toFixed(2)}%`}
          </div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Brier Score</div>
          <div className="font-mono text-lg font-bold text-amber-300 tabular-nums mt-1">
            {brierScore === null ? '—' : brierScore.toFixed(3)}
          </div>
          <div className="text-[9px] text-slate-500">Lower = better (&lt;0.23)</div>
        </div>
        <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Max Drawdown</div>
          <div className="font-mono text-lg font-bold text-rose-400 tabular-nums mt-1">
            {maxDd.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Equity Curve & Calibration Buckets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <EquityChart
            points={equityPoints}
            baseline={startingBankroll}
            currency={currency}
            title="Auto-Compounded 12-Club Bankroll Curve"
          />
        </div>

        <div className="lg:col-span-4 bg-slate-900/95 border border-slate-800 rounded-xl p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
            Automated Probability Calibration
          </h3>
          <div className="space-y-2.5 text-xs">
            {buckets.map((b) => (
              <div
                key={b.label}
                className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between"
              >
                <div>
                  <div className="font-mono font-semibold text-white">{b.label}</div>
                  <div className="text-[10px] text-slate-500">{b.count} settled bets</div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-[11px] text-slate-400">
                    Pred:{' '}
                    <span className="text-slate-200">
                      {b.avgPred !== null ? `${b.avgPred.toFixed(1)}%` : '—'}
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-400">
                    Actual:{' '}
                    <strong>{b.actualHit !== null ? `${b.actualHit.toFixed(1)}%` : '—'}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Read-Only Closing Odds Ledger Table (Zero Text Inputs) */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Core-Club Execution Ledger ({bets.length} Bets)
          </h3>
          <span className="text-[11px] text-slate-400">
            Closing Odds &amp; CLV auto-computed • Click status badge to settle live results
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">Match &amp; League</th>
                <th className="p-3">Market / Feed</th>
                <th className="p-3 text-right">Placed</th>
                <th className="p-3 text-right">Auto Closing</th>
                <th className="p-3 text-right">CLV %</th>
                <th className="p-3 text-right">Cal Prob</th>
                <th className="p-3 text-right">Auto Stake</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {bets.map((bet) => {
                const pnl = calcBetPnl(bet);
                const clv =
                  bet.closingOdds && bet.closingOdds > 1.01
                    ? (bet.placedOdds / bet.closingOdds - 1) * 100
                    : null;

                return (
                  <tr key={bet.id} className="hover:bg-slate-800/30">
                    <td className="p-3">
                      <div className="font-semibold text-white">{bet.matchLabel}</div>
                      <div className="text-[10px] text-slate-400">
                        {bet.league} • {bet.createdAt}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="text-slate-200 font-medium">{bet.marketLabel}</div>
                      <div className="text-[10px] text-slate-500">{bet.bookmaker}</div>
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-white tabular-nums">
                      {bet.placedOdds.toFixed(2)}
                    </td>
                    <td className="p-3 text-right font-mono text-amber-300 tabular-nums">
                      {bet.closingOdds ? bet.closingOdds.toFixed(2) : '—'}
                    </td>
                    <td className="p-3 text-right font-mono font-semibold tabular-nums">
                      {clv === null ? (
                        <span className="text-slate-600">—</span>
                      ) : (
                        <span className={clv >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {clv >= 0 ? '+' : ''}
                          {clv.toFixed(1)}%
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-300 tabular-nums">
                      {(bet.modelProb * 100).toFixed(1)}%
                    </td>
                    <td className="p-3 text-right font-mono text-white tabular-nums">
                      {formatMoney(bet.stake, bet.currency)}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        {(['won', 'lost', 'pending'] as const).map((st) => {
                          const active = bet.status === st;
                          const activeStyle =
                            st === 'won'
                              ? 'bg-emerald-500 text-slate-950 font-bold'
                              : st === 'lost'
                                ? 'bg-rose-500 text-white font-bold'
                                : 'bg-amber-500/25 text-amber-300 border border-amber-500/40 font-semibold';
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => onUpdateBetStatus(bet.id, st)}
                              className={`px-1.5 py-0.5 rounded text-[10px] uppercase cursor-pointer transition-colors ${
                                active
                                  ? activeStyle
                                  : 'bg-slate-950 text-slate-500 hover:text-slate-200 border border-slate-800'
                              }`}
                            >
                              {st === 'pending' ? 'Pend' : st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td
                      className={`p-3 text-right font-mono font-bold tabular-nums ${
                        bet.status === 'pending' || bet.status === 'void'
                          ? 'text-slate-500'
                          : pnl >= 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                      }`}
                    >
                      {bet.status === 'pending' || bet.status === 'void'
                        ? '—'
                        : formatSignedMoney(pnl, bet.currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { RefreshCw, X } from 'lucide-react';
import { CLUB_BTTS_WATCHLIST_2026 } from '../data/clubWatchlist';
import { BLACKLISTED_LEAGUES } from '../data/leagues';
import type { LeagueIntelligence } from '../types';

interface LeagueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  leagueDatabase: Record<string, LeagueIntelligence>;
  isSyncing: boolean;
  lastSyncLabel: string;
  onSync: () => void;
}

export function LeagueDrawer({
  isOpen,
  onClose,
  leagueDatabase,
  isSyncing,
  lastSyncLabel,
  onSync,
}: LeagueDrawerProps) {
  if (!isOpen) return null;

  const entries = Object.entries(leagueDatabase).sort((a, b) => a[1].rank - b[1].rank);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#090D16]/85 backdrop-blur-sm flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-slate-900 border-l border-slate-700/90 w-full max-w-4xl h-full overflow-y-auto p-5 sm:p-6 shadow-2xl flex flex-col justify-between gap-6">
        <div>
          {/* Drawer Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">
                  12 Approved Core BTTS Clubs &amp; Hard Exclusion Rules
                </h3>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[10px] font-bold border border-emerald-500/30">
                  EXCLUSIVE LOCK
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                System generates tips ONLY from these 12 approved clubs • All other teams are auto-excluded
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onSync}
                disabled={isSyncing}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-60 text-emerald-300 border border-emerald-500/35 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Sync OddAlerts BTS'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close League Matrix"
                className="text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Filters & Three Hard Exclusion Rules Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 my-4 text-xs">
            <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3.5 space-y-1">
              <div className="font-bold text-emerald-400 uppercase tracking-wider">
                ✓ 3 Quick Filters (Strong vs. Weak BTTS)
              </div>
              <ul className="text-slate-300 space-y-1 leading-snug list-disc pl-4">
                <li><strong>Favorite Clean Sheet &lt; 30%:</strong> Concedes regularly.</li>
                <li><strong>Underdog Scoring &gt; 75%:</strong> Scored in ≥ 4 of last 5 &amp; xG ≥ 1.0.</li>
                <li><strong>Openness Gate:</strong> Combined xG &gt; 3.0 &amp; Combined xGA &gt; 2.0.</li>
              </ul>
            </div>

            <div className="bg-slate-950 border border-rose-500/35 rounded-xl p-3.5 space-y-1">
              <div className="font-bold text-rose-400 uppercase tracking-wider">
                ⛔ 3 Hard Exclusion Rules (Auto-Reject)
              </div>
              <ul className="text-slate-300 space-y-1 leading-snug list-disc pl-4">
                <li><strong>Toothless Underdog:</strong> FTS &gt; 25% overall or &gt; 33% Home/Away split.</li>
                <li><strong>Shutout Favorite:</strong> Favorite Clean Sheet &gt; 35%.</li>
                <li><strong>Low-BTTS Outlier:</strong> Either club&rsquo;s season BTTS &lt; 55%.</li>
              </ul>
            </div>
          </div>

          {/* 10 Whitelisted High-BTTS Leagues Table */}
          <div className="mb-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2 flex items-center justify-between">
              <span>1. Whitelisted 2026/27 High-BTTS Divisions ({entries.length} Active)</span>
              <span className="text-[11px] font-mono font-normal text-slate-400">
                {lastSyncLabel}
              </span>
            </h4>
            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-2.5">#</th>
                    <th className="p-2.5">League (Country)</th>
                    <th className="p-2.5">BTTS %</th>
                    <th className="p-2.5">Base Mult</th>
                    <th className="p-2.5">Directional Edge</th>
                    <th className="p-2.5">2026/27 Tactical Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-900/50">
                  {entries.map(([name, info]) => (
                    <tr key={name} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-2.5 font-mono text-slate-400">{info.rank}</td>
                      <td className="p-2.5">
                        <div className="font-semibold text-white">{name}</div>
                        <div className="text-[10px] text-slate-400">
                          {info.tier} • {info.awayGoalsPerGame.toFixed(2)} away g/gm
                        </div>
                      </td>
                      <td className="p-2.5 font-mono font-bold text-emerald-400 tabular-nums">
                        {info.bttsPct.toFixed(1)}%
                      </td>
                      <td className="p-2.5 font-mono font-semibold text-white tabular-nums">
                        +{Math.round((info.baseMult - 1) * 100)}%
                      </td>
                      <td className="p-2.5">
                        <div className="flex gap-1">
                          {info.prime1GG && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[10px]">
                              1&amp;GG
                            </span>
                          )}
                          {info.prime2GG && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono text-[10px]">
                              2&amp;GG
                            </span>
                          )}
                          {!info.prime1GG && !info.prime2GG && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[10px]">
                              Balanced
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-300 max-w-xs">{info.profile}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Club-Level BTTS Specialist Radar (100% Home & Away Splits) */}
          <div className="mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                2. 2026/27 Club BTTS Specialist Radar ({CLUB_BTTS_WATCHLIST_2026.length} Clubs)
              </h4>
              <span className="text-[10px] text-amber-300 font-mono">
                Guardrail: Radar Badge Only (No Streak λ Inflation)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3 text-xs">
              <div className="bg-cyan-950/20 border border-cyan-500/35 rounded-xl p-3">
                <div className="font-bold text-cyan-300 uppercase tracking-wider text-[11px] mb-1">
                  ★ 100% Home BTTS Specialists
                </div>
                <div className="text-slate-200 leading-relaxed">
                  {CLUB_BTTS_WATCHLIST_2026.filter((c) => c.perfectHomeBtts)
                    .map((c) => c.club)
                    .join(' • ')}
                </div>
              </div>
              <div className="bg-cyan-950/20 border border-cyan-500/35 rounded-xl p-3">
                <div className="font-bold text-cyan-300 uppercase tracking-wider text-[11px] mb-1">
                  ★ 100% Away BTTS Specialists
                </div>
                <div className="text-slate-200 leading-relaxed">
                  {CLUB_BTTS_WATCHLIST_2026.filter((c) => c.perfectAwayBtts)
                    .map((c) => c.club)
                    .join(' • ')}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-2.5">Club</th>
                    <th className="p-2.5">League</th>
                    <th className="p-2.5 text-right">Overall</th>
                    <th className="p-2.5 text-right">Home Split</th>
                    <th className="p-2.5 text-right">Away Split</th>
                    <th className="p-2.5">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-900/50">
                  {CLUB_BTTS_WATCHLIST_2026.map((c) => (
                    <tr key={c.club} className="hover:bg-slate-800/40">
                      <td className="p-2.5 font-semibold text-white">
                        {c.club}
                        {c.zeroFts && (
                          <span className="ml-1.5 text-[9px] font-mono px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            0% FTS
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 text-slate-400">{c.league}</td>
                      <td className="p-2.5 text-right font-mono font-bold text-emerald-400">
                        {c.overallBttsPct}%
                      </td>
                      <td
                        className={`p-2.5 text-right font-mono ${
                          c.perfectHomeBtts ? 'text-cyan-300 font-bold' : 'text-slate-300'
                        }`}
                      >
                        {c.homeBttsPct !== null ? `${c.homeBttsPct}%` : '—'}
                      </td>
                      <td
                        className={`p-2.5 text-right font-mono ${
                          c.perfectAwayBtts ? 'text-cyan-300 font-bold' : 'text-slate-300'
                        }`}
                      >
                        {c.awayBttsPct !== null ? `${c.awayBttsPct}%` : '—'}
                      </td>
                      <td className="p-2.5 text-slate-400">{c.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. Blacklisted Low-Scoring Defensive Divisions */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 mb-2">
              3. Blacklisted Low-Scoring Divisions (Auto-Blocked by Engine)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {BLACKLISTED_LEAGUES.map((bl) => (
                <div
                  key={bl.name}
                  className="bg-rose-950/20 border border-rose-500/35 rounded-xl p-3"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-rose-300">{bl.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-mono text-[10px] font-bold">
                      BLACKLISTED
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-rose-400 font-semibold mb-1">
                    {bl.under25Stat}
                  </div>
                  <p className="text-slate-400 leading-snug">{bl.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
          <span>
            Data Sources: OddAlerts BTTS Stats &amp; Progressive Betting BTS Rankings (2026/27)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
          >
            Close Matrix
          </button>
        </div>
      </div>
    </div>
  );
}

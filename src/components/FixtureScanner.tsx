import { ShieldCheck, Sparkles } from 'lucide-react';
import { computeAutoConfidence } from '../engine/autoPipeline';
import type {
  BookmakerName,
  DirectionFilter,
  FilterMode,
  Fixture,
  MatchEvaluation,
} from '../types';

export interface EvaluatedFixtureItem {
  match: Fixture;
  evalData: MatchEvaluation;
}

interface FixtureScannerProps {
  activeBookmaker: BookmakerName;
  sourceSummary: string;
  filterMode: FilterMode;
  onChangeFilterMode: (mode: FilterMode) => void;
  directionFilter: DirectionFilter;
  onChangeDirectionFilter: (dir: DirectionFilter) => void;
  evaluatedList: EvaluatedFixtureItem[];
  selectedId: string;
  autoSlipCount: number;
  onSelectMatch: (id: string) => void;
  onOpenAutoSlip: () => void;
}

export function FixtureScanner({
  activeBookmaker,
  sourceSummary,
  filterMode,
  onChangeFilterMode,
  directionFilter,
  onChangeDirectionFilter,
  evaluatedList,
  selectedId,
  autoSlipCount,
  onSelectMatch,
  onOpenAutoSlip,
}: FixtureScannerProps) {
  let passedCount = 0;
  let rejectedCount = 0;

  const coreOnly = evaluatedList.filter((item) => item.evalData.gates.isCoreClubMatch);
  for (const item of coreOnly) {
    if (item.evalData.isQualified) passedCount++;
    else rejectedCount++;
  }

  let visibleList = coreOnly;
  if (filterMode === 'strict') {
    visibleList = visibleList.filter((item) => item.evalData.isQualified);
  }
  if (directionFilter === 'HOME_100') {
    visibleList = visibleList.filter((item) => item.evalData.clubRadar.perfectHomeVenueHit);
  } else if (directionFilter === 'AWAY_100') {
    visibleList = visibleList.filter((item) => item.evalData.clubRadar.perfectAwayVenueHit);
  } else if (directionFilter !== 'ALL') {
    visibleList = visibleList.filter((item) => item.evalData.directionCode === directionFilter);
  }

  // Always auto-rank by Confidence Score + Calibrated EV (zero manual sorting needed)
  visibleList = [...visibleList].sort((a, b) => {
    const confA = computeAutoConfidence(a.evalData).score;
    const confB = computeAutoConfidence(b.evalData).score;
    return confB - confA || b.evalData.evFavBTTS - a.evalData.evFavBTTS;
  });

  return (
    <section className="xl:col-span-5 flex flex-col gap-4">
      {/* Auto-Built Best Daily Ticket Banner */}
      <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/40 rounded-xl p-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Auto-Selected Daily Optimal Ticket</span>
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5 truncate">
            Top {autoSlipCount} A+/A Core Club picks auto-screened &amp; Kelly-capped by engine.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAutoSlip}
          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer shadow-md shadow-emerald-500/20"
        >
          View Auto-Ticket ({autoSlipCount})
        </button>
      </div>

      {/* Autonomous Scanner Control Panel */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Autonomous Daily Tips Engine
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {sourceSummary} • <span className="text-slate-200">{activeBookmaker}</span>
            </p>
          </div>

          {/* Daily Auto-Tips Only vs Audit Rejected */}
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              type="button"
              onClick={() => onChangeFilterMode('strict')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                filterMode === 'strict'
                  ? 'font-semibold bg-emerald-500 text-slate-950'
                  : 'font-medium text-slate-400 hover:text-white'
              }`}
            >
              Daily Tips ({passedCount})
            </button>
            <button
              type="button"
              onClick={() => onChangeFilterMode('audit')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                filterMode === 'audit'
                  ? 'font-semibold bg-amber-500 text-slate-950'
                  : 'font-medium text-slate-400 hover:text-white'
              }`}
            >
              Audit All ({coreOnly.length})
            </button>
          </div>
        </div>

        {/* Venue & Market Pills */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3 text-[11px]">
          {(
            [
              { value: 'ALL', label: 'All Auto-Tips' },
              { value: '1&GG', label: '1 & GG' },
              { value: '2&GG', label: '2 & GG' },
              { value: 'HOME_100', label: '★ 100% Home' },
              { value: 'AWAY_100', label: '★ 100% Away' },
            ] as const
          ).map((btn) => {
            const active = directionFilter === btn.value;
            const isVenue = btn.value === 'HOME_100' || btn.value === 'AWAY_100';
            return (
              <button
                key={btn.value}
                type="button"
                onClick={() => onChangeDirectionFilter(btn.value)}
                className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                  active
                    ? isVenue
                      ? 'font-semibold bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'font-semibold bg-slate-800 text-white border-slate-700'
                    : 'font-medium text-slate-400 hover:text-white bg-slate-950 border-slate-800'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        {/* 3-Box Autonomous Pipeline Telemetry Strip */}
        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-800/80 text-center">
          <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800/70">
            <div className="text-[10px] text-slate-400">12-Club Slate</div>
            <div className="font-mono text-sm font-bold text-white tabular-nums">
              {coreOnly.length}
            </div>
          </div>
          <div className="bg-emerald-950/25 rounded-lg p-2 border border-emerald-500/25">
            <div className="text-[10px] text-emerald-400">Auto-Verified Tips</div>
            <div className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
              {passedCount}
            </div>
          </div>
          <div className="bg-amber-950/25 rounded-lg p-2 border border-amber-500/25">
            <div className="text-[10px] text-amber-400">Auto-Blocked Traps</div>
            <div className="font-mono text-sm font-bold text-amber-400 tabular-nums">
              {rejectedCount}
            </div>
          </div>
        </div>
      </div>

      {/* Ranked Daily Tips Feed */}
      <div className="flex flex-col gap-3 max-h-[calc(100vh-350px)] overflow-y-auto pr-1">
        {visibleList.length === 0 ? (
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 text-center">
            <ShieldCheck className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm text-slate-300 font-medium">
              Zero qualifying tips under this venue filter.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              The engine protects your bankroll by skipping low-edge or failed-gate games.
            </p>
          </div>
        ) : (
          visibleList.map(({ match, evalData }) => {
            const isSelected = match.id === selectedId;
            const marketCode = evalData.directionCode;
            const conf = computeAutoConfidence(evalData);

            return (
              <div
                key={match.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectMatch(match.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMatch(match.id);
                  }
                }}
                className={`cursor-pointer rounded-xl p-3.5 border transition-all outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 ${
                  isSelected
                    ? 'bg-slate-850 border-emerald-500/75 shadow-lg shadow-emerald-950/30'
                    : 'bg-slate-900/85 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-medium text-slate-400 truncate">
                    {match.league} •{' '}
                    {evalData.leagueIntel ? (
                      <span className="text-emerald-400 font-mono">
                        {evalData.leagueIntel.bttsPct.toFixed(1)}% BTTS
                      </span>
                    ) : (
                      <span className="text-slate-500">Core Club</span>
                    )}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {evalData.isQualified ? (
                      <>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                            conf.grade === 'A+ ELITE'
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          }`}
                        >
                          {conf.grade} ({conf.score})
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          +{evalData.evFavBTTS.toFixed(1)}% EV
                        </span>
                      </>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35">
                        AUTO-BLOCKED TRAP
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="font-semibold text-sm text-white truncate">
                    <span className={match.favSide === 'home' ? 'text-emerald-300' : ''}>
                      {match.home}
                    </span>
                    <span className="text-slate-500 font-normal mx-1">vs</span>
                    <span className={match.favSide === 'away' ? 'text-emerald-300' : ''}>
                      {match.away}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-950 border shrink-0 ${
                      marketCode === '2&GG'
                        ? 'text-amber-300 border-amber-500/30'
                        : 'text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {marketCode}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-xs bg-slate-950/85 p-2 rounded-lg border border-slate-800/80">
                  <div>
                    <div className="text-[9px] text-slate-500 font-sans">Fav Win</div>
                    <div className="font-semibold text-slate-200 tabular-nums">
                      {evalData.adjOdds.fav.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-500 font-sans">Dog O0.5</div>
                    <div className="font-semibold text-amber-300 tabular-nums">
                      {evalData.adjOdds.dog05.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-500 font-sans">{marketCode}</div>
                    <div className="font-bold text-emerald-400 tabular-nums">
                      {evalData.adjOdds.favbtts.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-500 font-sans">Cal Prob</div>
                    <div className="font-semibold text-white tabular-nums">
                      {(evalData.probFavWinAndBTTS * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={evalData.gates.gate0Pass ? 'text-emerald-400' : 'text-rose-400'}>
                      ● 12-Club
                    </span>
                    <span className={evalData.gates.gate2Pass ? 'text-emerald-400' : 'text-rose-400'}>
                      ● CS({match.favCleanSheetPct}%)
                    </span>
                    <span className={evalData.gates.gate3Pass ? 'text-emerald-400' : 'text-rose-400'}>
                      ● FTS({match.dogFailedToScorePct}%)
                    </span>
                    <span className={evalData.gates.gate4Pass ? 'text-emerald-400' : 'text-rose-400'}>
                      ● BTTS({Math.min(evalData.resolvedHomeBttsPct, evalData.resolvedAwayBttsPct)}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono shrink-0">
                    {evalData.clubRadar.perfectHomeVenueHit && (
                      <span className="text-cyan-300 font-semibold">★100%H</span>
                    )}
                    {evalData.clubRadar.perfectAwayVenueHit && (
                      <span className="text-cyan-300 font-semibold">★100%A</span>
                    )}
                    <span className="text-slate-500 hidden sm:inline">{match.kickoff}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

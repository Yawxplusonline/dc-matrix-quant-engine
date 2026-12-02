import { BookmarkPlus, Copy, Sparkles, X } from 'lucide-react';
import { computeAutoConfidence } from '../engine/autoPipeline';
import { formatMoney } from '../engine/dixonColes';
import type {
  BookmakerName,
  CurrencyCode,
  Fixture,
  MatchEvaluation,
  SlipLeg,
} from '../types';

interface ResolvedSlipLeg {
  leg: SlipLeg;
  match: Fixture;
  evaluation: MatchEvaluation;
}

interface SignalSlipDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  legs: ResolvedSlipLeg[];
  activeBookmaker: BookmakerName;
  currency: CurrencyCode;
  bankroll: number;
  onCopyMultiSlip: (text: string) => void;
  onLogMultiSlip: (payload: {
    matchLabel: string;
    league: string;
    marketLabel: string;
    combinedOdds: number;
    combinedProb: number;
    combinedEv: number;
    stake: number;
  }) => void;
}

export function SignalSlipDrawer({
  isOpen,
  onClose,
  legs,
  activeBookmaker,
  currency,
  bankroll,
  onCopyMultiSlip,
  onLogMultiSlip,
}: SignalSlipDrawerProps) {
  if (!isOpen) return null;

  const combinedOdds = legs.reduce((acc, item) => {
    const odds =
      item.leg.tier === 'safe' ? item.evaluation.adjOdds.dog05 : item.evaluation.adjOdds.favbtts;
    return acc * odds;
  }, 1);

  const combinedProb = legs.reduce((acc, item) => {
    const prob =
      item.leg.tier === 'safe'
        ? item.evaluation.probDogOver05
        : item.evaluation.probFavWinAndBTTS;
    return acc * prob;
  }, 1);

  const combinedEv = legs.length > 0 ? (combinedProb * combinedOdds - 1) * 100 : 0;
  const fullKelly =
    legs.length > 0 && combinedOdds > 1
      ? Math.max(0, (combinedProb * combinedOdds - 1) / (combinedOdds - 1))
      : 0;
  const quarterKelly = Math.min(0.05, fullKelly * 0.25);
  const suggestedStake = bankroll * quarterKelly;
  const estPayout = suggestedStake * combinedOdds;

  function handleCopyTicket() {
    if (legs.length === 0) return;
    const lines = legs.map((item, idx) => {
      const isHomeFav = item.match.favSide === 'home';
      const favTeam = isHomeFav ? item.match.home : item.match.away;
      const dogTeam = isHomeFav ? item.match.away : item.match.home;
      const conf = computeAutoConfidence(item.evaluation);
      const market =
        item.leg.tier === 'safe'
          ? `${dogTeam} Over 0.5 Goals`
          : `${favTeam} Win & BTTS [${isHomeFav ? '1 & GG' : '2 & GG'}]`;
      const odds =
        item.leg.tier === 'safe'
          ? item.evaluation.adjOdds.dog05
          : item.evaluation.adjOdds.favbtts;
      const prob =
        item.leg.tier === 'safe'
          ? item.evaluation.probDogOver05
          : item.evaluation.probFavWinAndBTTS;
      return `${idx + 1}. [${conf.grade}] ${item.match.home} vs ${item.match.away} (${item.match.league})\n   Pick: ${market} @ ${odds.toFixed(2)} (Cal Prob ${(prob * 100).toFixed(1)}%)`;
    });

    const text = `[DC-MATRIX AUTOPILOT DAILY TICKET | ${activeBookmaker}]\n${lines.join('\n')}\n---\nCombined Odds: ${combinedOdds.toFixed(2)} | Joint Prob: ${(combinedProb * 100).toFixed(1)}% | EV: ${combinedEv >= 0 ? '+' : ''}${combinedEv.toFixed(1)}%\nAuto Quarter-Kelly Stake: ${formatMoney(suggestedStake, currency)} -> Est. Return: ${formatMoney(estPayout, currency)}`;
    onCopyMultiSlip(text);
  }

  function handleLogSlip() {
    if (legs.length === 0) return;
    onLogMultiSlip({
      matchLabel: `Auto ${legs.length}-Leg Daily Ticket (${legs[0].match.home}...)`,
      league: '12 Core BTTS Clubs',
      marketLabel: legs
        .map((l) => (l.leg.tier === 'safe' ? 'Dog O0.5' : l.evaluation.directionCode))
        .join(' + '),
      combinedOdds: +combinedOdds.toFixed(2),
      combinedProb,
      combinedEv,
      stake: Math.max(1, +suggestedStake.toFixed(2)),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#090D16]/85 backdrop-blur-sm flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-slate-900 border-l border-slate-700/90 w-full max-w-lg h-full flex flex-col justify-between p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h3 className="text-base font-bold text-white">Auto-Optimal Daily Ticket</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeBookmaker} • Top {legs.length} highest-confidence A+/A Core Club picks
              auto-built by engine
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Auto-Ticket"
            className="text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-2.5">
          {legs.length === 0 ? (
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-6 text-center">
              <p className="text-sm text-slate-300 font-medium">No qualified daily tips active.</p>
              <p className="text-xs text-slate-500 mt-1">
                The autonomous engine holds cash whenever no Core Club matches clear all 6 gates.
              </p>
            </div>
          ) : (
            legs.map(({ leg, match, evaluation }) => {
              const isHomeFav = match.favSide === 'home';
              const favTeam = isHomeFav ? match.home : match.away;
              const dogTeam = isHomeFav ? match.away : match.home;
              const isSafe = leg.tier === 'safe';
              const odds = isSafe ? evaluation.adjOdds.dog05 : evaluation.adjOdds.favbtts;
              const prob = isSafe ? evaluation.probDogOver05 : evaluation.probFavWinAndBTTS;
              const ev = isSafe ? evaluation.evDog05 : evaluation.evFavBTTS;
              const conf = computeAutoConfidence(evaluation);

              return (
                <div
                  key={leg.key}
                  className="rounded-xl p-3.5 border bg-emerald-950/15 border-emerald-500/35"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">
                          {conf.grade}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          {evaluation.directionCode}
                        </span>
                        <span className="text-[11px] text-slate-400 truncate">{match.league}</span>
                      </div>
                      <div className="text-xs font-semibold text-white">
                        {match.home} vs {match.away}
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5">
                        {isSafe
                          ? `${dogTeam} Over 0.5 Goals`
                          : `${favTeam} Win & BTTS (${evaluation.directionCode})`}
                      </div>
                    </div>

                    <span className="font-mono text-sm font-bold text-white tabular-nums shrink-0">
                      @{odds.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/70 text-[11px] font-mono">
                    <span className="text-slate-400">Cal Prob: {(prob * 100).toFixed(1)}%</span>
                    <span className="text-emerald-400 font-semibold">EV: +{ev.toFixed(1)}%</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="grid grid-cols-3 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800 text-center">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Combined Odds</div>
              <div className="font-mono text-base font-bold text-emerald-300 tabular-nums">
                {legs.length > 0 ? combinedOdds.toFixed(2) : '—'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Joint Prob</div>
              <div className="font-mono text-base font-bold text-white tabular-nums">
                {legs.length > 0 ? `${(combinedProb * 100).toFixed(1)}%` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Joint EV</div>
              <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                {legs.length > 0 ? `+${combinedEv.toFixed(1)}%` : '—'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs px-1">
            <div>
              <span className="text-slate-400">Auto Kelly Stake: </span>
              <strong className="font-mono text-white">
                {formatMoney(suggestedStake, currency)}
              </strong>{' '}
              <span className="text-slate-500">({(quarterKelly * 100).toFixed(1)}%)</span>
            </div>
            <div>
              <span className="text-slate-400">Est. Return: </span>
              <strong className="font-mono text-emerald-400">
                {formatMoney(estPayout, currency)}
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={legs.length === 0}
              onClick={handleLogSlip}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-emerald-300 border border-emerald-500/35 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <BookmarkPlus className="w-4 h-4" />
              Track Ticket
            </button>
            <button
              type="button"
              disabled={legs.length === 0}
              onClick={handleCopyTicket}
              className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Copy className="w-4 h-4" />
              Copy Auto-Ticket ({legs.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

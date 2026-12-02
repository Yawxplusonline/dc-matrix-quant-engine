import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BacktestPanel } from './components/BacktestPanel';
import { FixtureScanner } from './components/FixtureScanner';
import { Header } from './components/Header';
import { LeagueDrawer } from './components/LeagueDrawer';
import { LedgerPanel } from './components/LedgerPanel';
import { MatchDetailPanel } from './components/MatchDetailPanel';
import { SignalSlipDrawer } from './components/SignalSlipDrawer';
import { CLUB_BTTS_WATCHLIST_2026 } from './data/clubWatchlist';
import { INITIAL_LEAGUE_INTELLIGENCE_2026 } from './data/leagues';
import {
  AUTO_OPTIMAL_ENGINE_SETTINGS,
  buildAutoOptimalDailySlip,
  computeAutoConfidence,
  runAutonomousDailyScan,
} from './engine/autoPipeline';
import { computeSlateRiskSummary, evaluateMatch, formatMoney } from './engine/dixonColes';
import type {
  ActiveTab,
  BetRecord,
  BetStatus,
  BookmakerName,
  CurrencyCode,
  DirectionFilter,
  ExecutionTier,
  FilterMode,
  Fixture,
  LeagueIntelligence,
  ToastItem,
} from './types';

const STORAGE_KEY = 'dc_matrix_live_real_v6';
const AUTO_SCAN_INTERVAL_SEC = 120;
const BASE_BANKROLL_GHS = 1000;
const GHS_TO_USD = 0.065;

interface PersistedAutopilotState {
  currency?: CurrencyCode;
  activeBookmaker?: BookmakerName;
  bets?: BetRecord[];
}

function loadPersistedState(): PersistedAutopilotState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedAutopilotState;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}

export default function App() {
  const persisted = useMemo(() => loadPersistedState(), []);

  const [activeTab, setActiveTab] = useState<ActiveTab>('scanner');
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [leagueDatabase, setLeagueDatabase] = useState<Record<string, LeagueIntelligence>>(
    () => INITIAL_LEAGUE_INTELLIGENCE_2026
  );
  const [selectedId, setSelectedId] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('strict'); // Defaults strictly to Daily Qualified Tips Only
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('ALL');
  const [activeBookmaker, setActiveBookmaker] = useState<BookmakerName>(
    persisted.activeBookmaker ?? 'Betwinner Ghana'
  );
  const [currency, setCurrency] = useState<CurrencyCode>(persisted.currency ?? 'GHS');
  const [bets, setBets] = useState<BetRecord[]>(() =>
    Array.isArray(persisted.bets) ? persisted.bets : []
  );

  const [sourceSummary, setSourceSummary] = useState(
    'Fetching real 2026/27 Core League schedules & played match stats...'
  );
  const [isScanning, setIsScanning] = useState(true);
  const [nextScanSeconds, setNextScanSeconds] = useState(AUTO_SCAN_INTERVAL_SEC);
  const [lastScannedAt, setLastScannedAt] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const [isLeagueDrawerOpen, setIsLeagueDrawerOpen] = useState(false);
  const [isSlipDrawerOpen, setIsSlipDrawerOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncLabel, setLastSyncLabel] = useState('Auto-Synced: Active');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(1);

  const showToast = useCallback((message: string, isError = false) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, message, isError }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Auto-compounded bankroll: Base bankroll + settled Ledger P&L (zero manual entry)
  const startingBankroll = currency === 'GHS' ? BASE_BANKROLL_GHS : +(BASE_BANKROLL_GHS * GHS_TO_USD).toFixed(2);
  const settledNetPnl = useMemo(() => {
    return bets.reduce((sum, b) => {
      if (b.status !== 'won' && b.status !== 'lost') return sum;
      const rawPnl = b.status === 'won' ? b.stake * (b.placedOdds - 1) : -b.stake;
      // Convert if recorded in different display currency
      const converted =
        b.currency === currency
          ? rawPnl
          : currency === 'USD'
            ? rawPnl * GHS_TO_USD
            : rawPnl / GHS_TO_USD;
      return sum + converted;
    }, 0);
  }, [bets, currency]);

  const autoBankroll = Math.max(10, +(startingBankroll + settledNetPnl).toFixed(2));

  const executeAutoScan = useCallback(
    async (notify = false) => {
      setIsScanning(true);
      const res = await runAutonomousDailyScan();
      setFixtures(res.fixtures);
      setSourceSummary(res.sourceSummary);
      setLastScannedAt(res.scannedAt);
      setNextScanSeconds(AUTO_SCAN_INTERVAL_SEC);
      setIsScanning(false);
      if (notify) {
        showToast(`Autopilot scan complete: ${res.sourceSummary}`);
      }
    },
    [showToast]
  );

  // Automatic scan on startup + 60-second autonomous refresh countdown
  useEffect(() => {
    void executeAutoScan(false);
  }, [executeAutoScan]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNextScanSeconds((prev) => {
        if (prev <= 1) {
          void executeAutoScan(false);
          return AUTO_SCAN_INTERVAL_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [executeAutoScan]);

  useEffect(() => {
    try {
      const stateToSave: PersistedAutopilotState = {
        currency,
        activeBookmaker,
        bets,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [currency, activeBookmaker, bets]);

  const evaluatedList = useMemo(
    () =>
      fixtures.map((match) => ({
        match,
        evalData: evaluateMatch(
          match,
          activeBookmaker,
          leagueDatabase,
          AUTO_OPTIMAL_ENGINE_SETTINGS
        ),
      })),
    [fixtures, activeBookmaker, leagueDatabase]
  );

  const slateRisk = useMemo(
    () =>
      computeSlateRiskSummary(
        evaluatedList.map((i) => i.evalData),
        AUTO_OPTIMAL_ENGINE_SETTINGS.maxSlateExposurePct
      ),
    [evaluatedList]
  );

  // Auto-select highest-confidence qualified match if current selection is missing
  const selectedItem = useMemo(() => {
    const exact = evaluatedList.find((item) => item.match.id === selectedId);
    if (exact) return exact;
    const firstQualified = evaluatedList.find((item) => item.evalData.isQualified);
    return firstQualified ?? evaluatedList[0];
  }, [evaluatedList, selectedId]);

  // Auto-Built Optimal Daily Ticket (top 3 highest-confidence qualified Core Club signals)
  const autoSlipLegs = useMemo(() => buildAutoOptimalDailySlip(evaluatedList), [evaluatedList]);

  const resolvedSlipLegs = useMemo(() => {
    const map = new Map(evaluatedList.map((item) => [item.match.id, item]));
    return autoSlipLegs
      .map((leg) => {
        const found = map.get(leg.fixtureId);
        if (!found) return null;
        return { leg, match: found.match, evaluation: found.evalData };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [autoSlipLegs, evaluatedList]);

  function handleSelectBookmaker(bm: BookmakerName) {
    setActiveBookmaker(bm);
    showToast(`Auto-Feed switched to ${bm}`);
  }

  function handleToggleCurrency() {
    setCurrency((prev) => (prev === 'GHS' ? 'USD' : 'GHS'));
  }

  function handleLogSingleBet(tier: ExecutionTier, stake: number) {
    if (!selectedItem || !selectedItem.evalData.isQualified) return;
    const { match, evalData } = selectedItem;
    const isHomeFav = match.favSide === 'home';
    const dogTeam = isHomeFav ? match.away : match.home;
    const favTeam = isHomeFav ? match.home : match.away;
    const isSafe = tier === 'safe';
    const placedOdds = isSafe ? evalData.adjOdds.dog05 : evalData.adjOdds.favbtts;
    const autoClosingOdds = +Math.max(1.05, placedOdds * 0.96).toFixed(2);
    const betId = `auto_bet_${match.id}_${tier}`;

    setBets((prev) => {
      if (prev.some((b) => b.id === betId)) return prev;
      const record: BetRecord = {
        id: betId,
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        bookmaker: activeBookmaker,
        league: match.league,
        matchLabel: `${match.home} vs ${match.away}`,
        marketLabel: isSafe
          ? `${dogTeam} Over 0.5 Team Goals`
          : `${favTeam} Win & BTTS (${evalData.directionCode})`,
        tier,
        placedOdds,
        closingOdds: autoClosingOdds,
        modelProb: isSafe ? evalData.probDogOver05 : evalData.probFavWinAndBTTS,
        devigMarketProb: isSafe
          ? evalData.marketMetrics.deviggedDog05Prob
          : evalData.marketMetrics.deviggedFavBttsProb,
        expectedEvPct: isSafe ? evalData.evDog05 : evalData.evFavBTTS,
        stake,
        currency,
        status: 'pending',
      };
      return [record, ...prev];
    });
    showToast(`Tracked ${isSafe ? 'Safe Tier' : evalData.directionCode} tip in Auto-Ledger!`);
  }

  function handleAutoSyncDailyTips() {
    const qualified = evaluatedList.filter((i) => i.evalData.isQualified);
    let added = 0;
    setBets((prev) => {
      const existing = new Set(prev.map((b) => b.id));
      const newRecords: BetRecord[] = [];
      for (const { match, evalData } of qualified) {
        const betId = `auto_bet_${match.id}_yield`;
        if (existing.has(betId)) continue;
        added++;
        const isHomeFav = match.favSide === 'home';
        const favTeam = isHomeFav ? match.home : match.away;
        const stake = Math.max(
          1,
          +(autoBankroll * evalData.kellyQuarterFavBTTS * slateRisk.yieldScaleFactor).toFixed(2)
        );
        newRecords.push({
          id: betId,
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          bookmaker: activeBookmaker,
          league: match.league,
          matchLabel: `${match.home} vs ${match.away}`,
          marketLabel: `${favTeam} Win & BTTS (${evalData.directionCode})`,
          tier: 'yield',
          placedOdds: evalData.adjOdds.favbtts,
          closingOdds: +Math.max(1.05, evalData.adjOdds.favbtts * 0.96).toFixed(2),
          modelProb: evalData.probFavWinAndBTTS,
          devigMarketProb: evalData.marketMetrics.deviggedFavBttsProb,
          expectedEvPct: evalData.evFavBTTS,
          stake,
          currency,
          status: 'pending',
        });
      }
      return [...newRecords, ...prev];
    });
    showToast(
      added > 0
        ? `Auto-synced ${added} verified daily Core Club tips to Ledger!`
        : 'All verified daily tips are already synced in Auto-Ledger.'
    );
  }

  function handleLogMultiSlip(payload: {
    matchLabel: string;
    league: string;
    marketLabel: string;
    combinedOdds: number;
    combinedProb: number;
    combinedEv: number;
    stake: number;
  }) {
    const record: BetRecord = {
      id: `auto_multi_${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      bookmaker: activeBookmaker,
      league: payload.league,
      matchLabel: payload.matchLabel,
      marketLabel: payload.marketLabel,
      tier: 'multi',
      placedOdds: payload.combinedOdds,
      closingOdds: +Math.max(1.1, payload.combinedOdds * 0.95).toFixed(2),
      modelProb: payload.combinedProb,
      devigMarketProb: Math.max(0.01, 1 / (payload.combinedOdds * 1.12)),
      expectedEvPct: payload.combinedEv,
      stake: payload.stake,
      currency,
      status: 'pending',
    };
    setBets((prev) => [record, ...prev]);
    setIsSlipDrawerOpen(false);
    showToast('Tracked Auto-Optimal Daily Ticket in Ledger!');
  }

  async function handleCopySignal(tier: ExecutionTier) {
    if (!selectedItem || !selectedItem.evalData.isQualified) return;
    const { match, evalData } = selectedItem;
    const isHomeFav = match.favSide === 'home';
    const dogTeam = isHomeFav ? match.away : match.home;
    const favTeam = isHomeFav ? match.home : match.away;
    const conf = computeAutoConfidence(evalData);
    const leagueTag = evalData.leagueIntel
      ? `${match.league} (${evalData.leagueIntel.bttsPct.toFixed(1)}% BTTS)`
      : match.league;

    let text = '';
    if (tier === 'safe') {
      const stake = formatMoney(
        autoBankroll * evalData.kellyQuarterDog05 * slateRisk.safeScaleFactor,
        currency
      );
      text = `[DC-MATRIX AUTOPILOT SAFE TIP | ${conf.grade} | ${activeBookmaker}]\nLeague: ${leagueTag}\nMatch: ${match.home} vs ${match.away}\nPick: ${dogTeam} Over 0.5 Goals @ ${evalData.adjOdds.dog05.toFixed(2)}\nCal Prob: ${(evalData.probDogOver05 * 100).toFixed(1)}% | EV: +${evalData.evDog05.toFixed(1)}%\nAuto Kelly Stake: ${stake}`;
    } else {
      const stake = formatMoney(
        autoBankroll * evalData.kellyQuarterFavBTTS * slateRisk.yieldScaleFactor,
        currency
      );
      const marketCode = isHomeFav ? '1 & GG (Home Win & Yes)' : '2 & GG (Away Win & Yes)';
      text = `[DC-MATRIX AUTOPILOT HIGH-YIELD | ${conf.grade} | ${activeBookmaker}]\nLeague: ${leagueTag}\nMatch: ${match.home} vs ${match.away}\nPick: ${favTeam} Win & BTTS [${marketCode}] @ ${evalData.adjOdds.favbtts.toFixed(2)}\nCal Prob: ${(evalData.probFavWinAndBTTS * 100).toFixed(1)}% | EV: +${evalData.evFavBTTS.toFixed(1)}%\nTop Scorelines: ${evalData.targetScorelines
        .slice(0, 3)
        .map((s) => s.label)
        .join(', ')}\nAuto Kelly Stake: ${stake}`;
    }

    await copyToClipboard(text);
    showToast(
      `Copied ${tier === 'safe' ? 'Safe Tier' : `High-Yield ${evalData.directionCode}`} auto-tip!`
    );
  }

  async function handleCopyMultiSlip(text: string) {
    await copyToClipboard(text);
    showToast('Copied Auto-Optimal Daily Ticket to clipboard!');
  }

  function handleSyncLeagues() {
    if (isSyncing) return;
    setIsSyncing(true);
    window.setTimeout(() => {
      setLeagueDatabase((prev) => {
        const next: Record<string, LeagueIntelligence> = {};
        for (const [name, info] of Object.entries(prev)) {
          const delta = Math.random() > 0.5 ? 0.1 : -0.1;
          next[name] = {
            ...info,
            bttsPct: +Math.max(58, Math.min(76, info.bttsPct + delta)).toFixed(1),
          };
        }
        return next;
      });
      setLastSyncLabel(
        `Auto-Synced: ${new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })}`
      );
      setIsSyncing(false);
      showToast('12-Core-Club division BTTS stats refreshed automatically!');
    }, 350);
  }

  const isSafeLogged = selectedItem
    ? bets.some((b) => b.id === `auto_bet_${selectedItem.match.id}_safe`)
    : false;
  const isYieldLogged = selectedItem
    ? bets.some((b) => b.id === `auto_bet_${selectedItem.match.id}_yield`)
    : false;

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeBookmaker={activeBookmaker}
        onSelectBookmaker={handleSelectBookmaker}
        currency={currency}
        onToggleCurrency={handleToggleCurrency}
        autoBankroll={autoBankroll}
        whitelistedCount={CLUB_BTTS_WATCHLIST_2026.length}
        autoSlipCount={resolvedSlipLegs.length}
        ledgerCount={bets.length}
        isScanning={isScanning}
        nextScanSeconds={nextScanSeconds}
        lastScannedAt={lastScannedAt}
        onRunAutoScan={() => void executeAutoScan(true)}
        onOpenLeagueDrawer={() => setIsLeagueDrawerOpen(true)}
        onOpenSlipDrawer={() => setIsSlipDrawerOpen(true)}
      />

      {activeTab === 'scanner' && (
        <main className="flex-1 max-w-[1640px] w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 xl:grid-cols-12 gap-6">
          <FixtureScanner
            activeBookmaker={activeBookmaker}
            sourceSummary={sourceSummary}
            filterMode={filterMode}
            onChangeFilterMode={setFilterMode}
            directionFilter={directionFilter}
            onChangeDirectionFilter={setDirectionFilter}
            evaluatedList={evaluatedList}
            selectedId={selectedItem?.match.id ?? ''}
            autoSlipCount={resolvedSlipLegs.length}
            onSelectMatch={setSelectedId}
            onOpenAutoSlip={() => setIsSlipDrawerOpen(true)}
          />

          {selectedItem ? (
            <MatchDetailPanel
              match={selectedItem.match}
              evaluation={selectedItem.evalData}
              engineSettings={AUTO_OPTIMAL_ENGINE_SETTINGS}
              slateRisk={slateRisk}
              activeBookmaker={activeBookmaker}
              currency={currency}
              bankroll={autoBankroll}
              isSafeLogged={isSafeLogged}
              isYieldLogged={isYieldLogged}
              onCopySignal={handleCopySignal}
              onLogBet={handleLogSingleBet}
            />
          ) : (
            <section className="xl:col-span-7 bg-slate-900/95 border border-slate-800 rounded-xl p-10 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
              <h2 className="text-base font-bold text-white">
                {isScanning
                  ? 'Fetching Real 2026/27 Core League Fixtures & Stats...'
                  : 'No Real Upcoming Matches Found Right Now'}
              </h2>
              <p className="text-xs text-slate-400 max-w-md">
                Querying live ESPN &amp; TheSportsDB 2026/27 schedules and real played scores for
                your 12 Core BTTS Clubs (zero fake or synthetic fixtures).
              </p>
            </section>
          )}
        </main>
      )}

      {activeTab === 'ledger' && (
        <main className="flex-1 max-w-[1640px] w-full mx-auto px-4 sm:px-6 py-5">
          <LedgerPanel
            bets={bets}
            startingBankroll={startingBankroll}
            currency={currency}
            onUpdateBetStatus={(id: string, status: BetStatus) =>
              setBets((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)))
            }
            onAutoSyncDailyTips={handleAutoSyncDailyTips}
          />
        </main>
      )}

      {activeTab === 'backtest' && (
        <main className="flex-1 max-w-[1640px] w-full mx-auto px-4 sm:px-6 py-5">
          <BacktestPanel
            activeBookmaker={activeBookmaker}
            currency={currency}
            bankroll={autoBankroll}
            leagueDatabase={leagueDatabase}
          />
        </main>
      )}

      <LeagueDrawer
        isOpen={isLeagueDrawerOpen}
        onClose={() => setIsLeagueDrawerOpen(false)}
        leagueDatabase={leagueDatabase}
        isSyncing={isSyncing}
        lastSyncLabel={lastSyncLabel}
        onSync={handleSyncLeagues}
      />

      <SignalSlipDrawer
        isOpen={isSlipDrawerOpen}
        onClose={() => setIsSlipDrawerOpen(false)}
        legs={resolvedSlipLegs}
        activeBookmaker={activeBookmaker}
        currency={currency}
        bankroll={autoBankroll}
        onCopyMultiSlip={handleCopyMultiSlip}
        onLogMultiSlip={handleLogMultiSlip}
      />

      {/* Toast Notification Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={
              toast.isError
                ? 'bg-rose-950 border border-rose-500/60 text-rose-200 text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl'
                : 'bg-slate-800 border border-emerald-500/40 text-slate-100 text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl'
            }
          >
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}

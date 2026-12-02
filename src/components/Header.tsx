import {
  Activity,
  BarChart3,
  BookOpenCheck,
  Cpu,
  FlaskConical,
  Globe,
  ReceiptText,
  RefreshCw,
} from 'lucide-react';
import { formatMoney } from '../engine/dixonColes';
import type { ActiveTab, BookmakerName, CurrencyCode } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  activeBookmaker: BookmakerName;
  onSelectBookmaker: (bm: BookmakerName) => void;
  currency: CurrencyCode;
  onToggleCurrency: () => void;
  autoBankroll: number;
  whitelistedCount: number;
  autoSlipCount: number;
  ledgerCount: number;
  isScanning: boolean;
  nextScanSeconds: number;
  lastScannedAt: string;
  onRunAutoScan: () => void;
  onOpenLeagueDrawer: () => void;
  onOpenSlipDrawer: () => void;
}

const BOOKMAKERS: { name: BookmakerName; short: string }[] = [
  { name: 'Betwinner Ghana', short: 'Betwinner GH' },
  { name: 'SportyBet', short: 'SportyBet' },
  { name: '1xBet', short: '1xBet' },
];

export function Header({
  activeTab,
  onSelectTab,
  activeBookmaker,
  onSelectBookmaker,
  currency,
  onToggleCurrency,
  autoBankroll,
  whitelistedCount,
  autoSlipCount,
  ledgerCount,
  isScanning,
  nextScanSeconds,
  lastScannedAt,
  onRunAutoScan,
  onOpenLeagueDrawer,
  onOpenSlipDrawer,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#090D16]/95 backdrop-blur-md border-b border-slate-800/90">
      <div className="max-w-[1640px] mx-auto px-4 sm:px-6 pt-3 pb-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand & Autopilot Tag */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
              <BarChart3 className="w-5 h-5 text-slate-950" strokeWidth={2.4} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  DC-MATRIX
                </h1>
                <span className="inline-flex items-center gap-1 text-emerald-300 font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35">
                  <Cpu className="w-3 h-3" />
                  100% AUTOPILOT
                </span>
                <span className="hidden md:inline-block text-amber-400 font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25">
                  12 CORE CLUBS ONLY
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Zero-Manual-Input Quantitative Engine • Auto-Calibrated Dixon-Coles, Auto-Risk Cap &amp; Auto-Daily Tips
              </p>
            </div>
          </div>

          {/* Automated Telemetry & Controls Bar (Zero Manual Inputs) */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Bookmaker Feed Switch */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
              <span className="text-slate-500 px-2 hidden lg:inline">Auto Feed:</span>
              {BOOKMAKERS.map((bm) => {
                const isActive = bm.name === activeBookmaker;
                return (
                  <button
                    key={bm.name}
                    type="button"
                    onClick={() => onSelectBookmaker(bm.name)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {bm.short}
                  </button>
                );
              })}
            </div>

            {/* Auto-Compounded Bankroll Readout (Read-Only, Zero Typing) */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs gap-2">
              <button
                type="button"
                onClick={onToggleCurrency}
                className="font-mono font-bold text-amber-400 hover:text-amber-300 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 cursor-pointer"
                title="Switch display currency (GHS / USD)"
              >
                {currency === 'GHS' ? 'GHS ₵' : 'USD $'}
              </button>
              <span className="text-slate-500 hidden sm:inline">Auto Bankroll:</span>
              <span className="font-mono font-bold text-emerald-300 tabular-nums">
                {formatMoney(autoBankroll, currency)}
              </span>
            </div>

            {/* 12 Core Clubs Drawer Button */}
            <button
              type="button"
              onClick={onOpenLeagueDrawer}
              className="flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden md:inline">12 Core Clubs</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
                {whitelistedCount}
              </span>
            </button>

            {/* Auto-Optimal Daily Ticket Drawer */}
            <button
              type="button"
              onClick={onOpenSlipDrawer}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40"
            >
              <ReceiptText className="w-3.5 h-3.5" />
              <span>Auto-Ticket</span>
              <span className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-emerald-500 text-slate-950 font-bold">
                {autoSlipCount}
              </span>
            </button>

            {/* Live Autopilot Status & Trigger */}
            <button
              type="button"
              onClick={onRunAutoScan}
              disabled={isScanning}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
              title={`Last auto-scan: ${lastScannedAt}`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-emerald-400 ${isScanning ? 'animate-spin' : ''}`}
              />
              <span className="font-mono">
                {isScanning ? 'Scanning...' : `Auto ${nextScanSeconds}s`}
              </span>
            </button>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70 text-xs">
          <nav className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectTab('scanner')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'scanner'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Daily Auto-Tips &amp; Matrix
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('ledger')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'ledger'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
              }`}
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              Auto-Ledger &amp; CLV
              <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                {ledgerCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('backtest')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'backtest'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Auto-Optimized Backtester
            </button>
          </nav>

          <span className="text-[11px] font-mono text-slate-500 hidden lg:inline">
            Last Sync: <span className="text-emerald-400">{lastScannedAt}</span> • Zero Manual Inputs Enabled
          </span>
        </div>
      </div>
    </header>
  );
}

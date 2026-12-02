import { useState } from 'react';
import type { FavoriteSide, MatchEvaluation } from '../types';

interface ScorelineMatrixProps {
  evaluation: MatchEvaluation;
  favSide: FavoriteSide;
  homeTeam: string;
  awayTeam: string;
}

const LABELS = ['0', '1', '2', '3', '4', '5+'];

export function ScorelineMatrix({
  evaluation,
  favSide,
  homeTeam,
  awayTeam,
}: ScorelineMatrixProps) {
  const [hoveredCell, setHoveredCell] = useState<{ h: number; a: number } | null>(null);

  const hoveredProb =
    hoveredCell !== null ? evaluation.displayMatrix[hoveredCell.h][hoveredCell.a] : null;

  return (
    <div className="lg:col-span-7 bg-slate-900/95 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            6×6 Dixon-Coles Scoreline Matrix
          </h3>
          <p className="text-[11px] text-slate-400">
            Rows: {homeTeam} (0–5+) • Cols: {awayTeam} (0–5+)
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1 text-emerald-300 font-medium">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-400" />
            Target (Fav Win &amp; Dog ≥1)
          </span>
          <span className="flex items-center gap-1 text-slate-400">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-800 border border-slate-700" />
            Other
          </span>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[340px] grid grid-cols-7 gap-1 text-center font-mono text-xs">
          <div className="p-1.5 text-[10px] text-slate-500 flex items-center justify-center">
            H \ A
          </div>
          {LABELS.map((colLabel) => (
            <div
              key={`col-${colLabel}`}
              className="p-1.5 text-[11px] font-bold text-slate-400 bg-slate-950/60 rounded"
            >
              {colLabel}
            </div>
          ))}

          {evaluation.displayMatrix.map((row, h) => (
            <div key={`row-${h}`} className="contents">
              <div className="p-1.5 text-[11px] font-bold text-slate-400 bg-slate-950/60 rounded flex items-center justify-center">
                {LABELS[h]}
              </div>
              {row.map((prob, a) => {
                const pct = (prob * 100).toFixed(1);
                const favGoals = favSide === 'home' ? h : a;
                const dogGoals = favSide === 'home' ? a : h;
                const isTargetCell = favGoals > dogGoals && dogGoals >= 1;

                let cellClass = '';
                if (isTargetCell) {
                  if (prob >= 0.08) {
                    cellClass =
                      'bg-emerald-500/45 border-emerald-400 text-white font-bold shadow-inner';
                  } else if (prob >= 0.04) {
                    cellClass =
                      'bg-emerald-500/30 border-emerald-500/70 text-emerald-100 font-semibold';
                  } else {
                    cellClass = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';
                  }
                } else if (prob >= 0.08) {
                  cellClass = 'bg-slate-800 border-slate-700 text-slate-200 font-semibold';
                } else if (prob >= 0.03) {
                  cellClass = 'bg-slate-900 border-slate-800 text-slate-400';
                } else {
                  cellClass = 'bg-slate-950/60 border-slate-800/50 text-slate-600';
                }

                return (
                  <div
                    key={`${h}-${a}`}
                    onMouseEnter={() => setHoveredCell({ h, a })}
                    onMouseLeave={() => setHoveredCell(null)}
                    className={`p-1.5 rounded border ${cellClass} flex flex-col items-center justify-center transition-transform hover:scale-105 cursor-crosshair`}
                    title={`Scoreline ${LABELS[h]}-${LABELS[a]}: ${pct}%`}
                  >
                    <span className="text-[9px] opacity-70 leading-none mb-0.5">
                      {LABELS[h]}-{LABELS[a]}
                    </span>
                    <span className="text-[11px] leading-none tabular-nums">{pct}%</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Live Cell Telemetry / Summary Strip */}
      <div className="bg-slate-950/75 border border-slate-800/80 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        {hoveredCell && hoveredProb !== null ? (
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <span className="text-white font-bold">
              Score {LABELS[hoveredCell.h]}-{LABELS[hoveredCell.a]}
            </span>
            <span className="text-emerald-400">Prob: {(hoveredProb * 100).toFixed(2)}%</span>
            <span className="text-slate-400">
              Fair Odds: {hoveredProb > 0.0005 ? (1 / hoveredProb).toFixed(2) : '99.00+'}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
            <span className="text-slate-400">
              Fav Win:{' '}
              <strong className="text-slate-200">{(evaluation.probFavWin * 100).toFixed(1)}%</strong>
            </span>
            <span className="text-slate-400">
              Draw:{' '}
              <strong className="text-slate-200">{(evaluation.probDraw * 100).toFixed(1)}%</strong>
            </span>
            <span className="text-slate-400">
              BTTS:{' '}
              <strong className="text-emerald-300">{(evaluation.probBTTS * 100).toFixed(1)}%</strong>
            </span>
            <span className="text-slate-400">
              O2.5:{' '}
              <strong className="text-amber-300">{(evaluation.probOver25 * 100).toFixed(1)}%</strong>
            </span>
          </div>
        )}
        <span className="font-mono text-[10px] text-slate-500">
          Adj λ₁={evaluation.adjustedHomeLambda.toFixed(2)} | λ₂={evaluation.adjustedAwayLambda.toFixed(2)}
        </span>
      </div>

      {/* Top Target Scorelines Breakdown */}
      <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-400">Top Target Scorelines:</span>
        <div className="flex flex-wrap gap-1.5 font-mono">
          {evaluation.targetScorelines.slice(0, 5).map((s) => (
            <span
              key={s.label}
              className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px]"
            >
              {s.label}: <strong>{(s.prob * 100).toFixed(1)}%</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

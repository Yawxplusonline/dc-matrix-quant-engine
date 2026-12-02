import type { CurrencyCode } from '../types';
import { formatMoney, formatSignedMoney } from '../engine/dixonColes';

interface EquityPoint {
  index: number;
  label: string;
  value: number;
}

interface EquityChartProps {
  points: EquityPoint[];
  baseline: number;
  currency: CurrencyCode;
  title: string;
}

export function EquityChart({ points, baseline, currency, title }: EquityChartProps) {
  if (points.length < 2) {
    return (
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
        Need at least 1 settled bet to render {title}.
      </div>
    );
  }

  const width = 760;
  const height = 210;
  const padX = 48;
  const padY = 20;

  const values = points.map((p) => p.value);
  const minVal = Math.min(...values, baseline) * 0.985;
  const maxVal = Math.max(...values, baseline) * 1.015;
  const span = Math.max(1, maxVal - minVal);

  const toX = (i: number) => padX + (i / (points.length - 1)) * (width - padX * 2);
  const toY = (v: number) => height - padY - ((v - minVal) / span) * (height - padY * 2);

  const polylinePts = points.map((p, i) => `${toX(i).toFixed(1)},${toY(p.value).toFixed(1)}`).join(' ');
  const areaPts = `${toX(0).toFixed(1)},${(height - padY).toFixed(1)} ${polylinePts} ${toX(points.length - 1).toFixed(1)},${(height - padY).toFixed(1)}`;
  const baselineY = toY(baseline);
  const lastVal = points[points.length - 1].value;
  const isPositive = lastVal >= baseline;

  return (
    <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          {title}
        </span>
        <span
          className={`font-mono text-xs font-bold tabular-nums ${
            isPositive ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          End: {formatMoney(lastVal, currency)} ({formatSignedMoney(lastVal - baseline, currency)})
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-48 overflow-visible"
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id="equityGradPos" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="equityGradNeg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((t) => {
          const val = minVal + t * span;
          const y = toY(val);
          return (
            <g key={t}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#1E293B"
                strokeWidth="1"
              />
              <text
                x={padX - 6}
                y={y + 3}
                textAnchor="end"
                fill="#64748B"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {val.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Baseline */}
        <line
          x1={padX}
          y1={baselineY}
          x2={width - padX}
          y2={baselineY}
          stroke="#475569"
          strokeDasharray="4 4"
          strokeWidth="1"
        />

        {/* Area fill */}
        <polygon points={areaPts} fill={isPositive ? 'url(#equityGradPos)' : 'url(#equityGradNeg)'} />

        {/* Line */}
        <polyline
          fill="none"
          stroke={isPositive ? '#10B981' : '#F43F5E'}
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polylinePts}
        />

        {/* End dot */}
        <circle
          cx={toX(points.length - 1)}
          cy={toY(lastVal)}
          r="4"
          fill={isPositive ? '#10B981' : '#F43F5E'}
          stroke="#090D16"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

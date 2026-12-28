import type { ReactNode } from 'react';

export interface ChartPoint {
  label: string;
  value: number;
  display?: string;
  hint?: string;
}

const niceNumber = (value: number) => {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(value));
};

export function EmptyChart({ message = 'No data yet' }: { message?: string }) {
  return (
    <div className="flex h-40 items-center justify-center rounded border border-dashed border-line bg-cream/40 px-4 text-center text-xs font-semibold text-muted">
      {message}
    </div>
  );
}

/* ── Area / line chart (SVG) ─────────────────────────────────────────────── */
export function AreaChart({
  data,
  maxValue,
  suffix = '',
  color = '#0b6b3a',
  height = 190,
  emptyMessage,
}: {
  data: ChartPoint[];
  maxValue?: number;
  suffix?: string;
  color?: string;
  height?: number;
  emptyMessage?: string;
}) {
  if (!data.length || data.every((point) => !point.value)) {
    return <EmptyChart message={emptyMessage} />;
  }
  const width = 520;
  const heightUnits = 210;
  const padding = { top: 26, right: 18, bottom: 34, left: 38 };
  const innerW = width - padding.left - padding.right;
  const innerH = heightUnits - padding.top - padding.bottom;
  const max =
    maxValue ??
    Math.max(1, ...data.map((point) => point.value)) * (data.every((point) => point.value <= 100) ? 1 : 1.15);
  const safeMax = Math.max(1, max);
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;
  const points = data.map((point, index) => {
    const x = data.length > 1 ? padding.left + index * stepX : padding.left + innerW / 2;
    const y = padding.top + innerH - (Math.max(0, point.value) / safeMax) * innerH;
    return { ...point, x, y };
  });
  const linePath = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padding.top + innerH} L ${points[0].x} ${
    padding.top + innerH
  } Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const gradientId = `lwu-area-${color.replace(/[^a-z0-9]/gi, '')}`;

  return (
    <div className="w-full" style={{ height }}>
      <svg
        viewBox={`0 0 ${width} ${heightUnits}`}
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`Chart: ${data.map((point) => `${point.label} ${point.display ?? point.value}${suffix}`).join(', ')}`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => {
          const y = padding.top + innerH - tick * innerH;
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="#dde9e1"
                strokeDasharray={tick === 0 ? undefined : '3 4'}
              />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" className="fill-muted text-[10px]">
                {Math.round(safeMax * tick)}
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="4.5" fill="#fff" stroke={color} strokeWidth="2.5">
              <title>{`${point.label}: ${point.display ?? `${point.value}${suffix}`}`}</title>
            </circle>
            {points.length <= 6 && (
              <text
                x={point.x}
                y={Math.max(12, point.y - 10)}
                textAnchor="middle"
                className="fill-ink text-[10px] font-bold"
              >
                {point.display ?? `${Math.round(point.value)}${suffix}`}
              </text>
            )}
            <text
              x={point.x}
              y={heightUnits - 10}
              textAnchor="middle"
              className="fill-muted text-[10px] font-semibold"
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ── Vertical bars (CSS) ─────────────────────────────────────────────────── */
export function VerticalBarChart({
  data,
  formatter,
  color = '#0b6b3a',
  emptyMessage,
}: {
  data: ChartPoint[];
  formatter?: (value: number) => string;
  color?: string;
  emptyMessage?: string;
}) {
  if (!data.length || data.every((point) => !point.value)) {
    return <EmptyChart message={emptyMessage} />;
  }
  const max = Math.max(1, ...data.map((point) => point.value));
  const format = (value: number) => (formatter ? formatter(value) : value.toLocaleString());
  return (
    <div className="w-full">
      <div className="flex h-40 items-end gap-1.5 border-b border-line px-1 pt-3">
        {data.map((point) => {
          const pct = Math.max(2, Math.round((point.value / max) * 100));
          return (
            <div
              key={point.label}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
              title={`${point.label}: ${point.display ?? format(point.value)}`}
            >
              <span className="max-w-full truncate text-[9px] font-bold text-muted opacity-0 transition group-hover:opacity-100">
                {point.display ?? format(point.value)}
              </span>
              <div
                className="w-full max-w-[42px] rounded-t-md transition-all"
                style={{
                  height: `${pct}%`,
                  backgroundColor: color,
                  opacity: point.value === 0 ? 0.2 : 0.9,
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-1.5 px-1">
        {data.map((point) => (
          <span
            key={point.label}
            className="min-w-0 flex-1 truncate text-center text-[9px] font-semibold text-muted"
          >
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── Horizontal bars (CSS) ───────────────────────────────────────────────── */
export function HorizontalBarChart({
  data,
  formatter,
  color = '#0b6b3a',
  emptyMessage,
  suffix = '',
}: {
  data: ChartPoint[];
  formatter?: (value: number) => string;
  color?: string;
  emptyMessage?: string;
  suffix?: string;
}) {
  if (!data.length || data.every((point) => !point.value)) {
    return <EmptyChart message={emptyMessage} />;
  }
  const max = Math.max(1, ...data.map((point) => point.value));
  const format = (value: number) => (formatter ? formatter(value) : `${value.toLocaleString()}${suffix}`);
  return (
    <ul className="space-y-2.5">
      {data.map((point) => {
        const pct = Math.max(3, Math.round((point.value / max) * 100));
        return (
          <li key={point.label} className="grid grid-cols-[minmax(72px,110px)_1fr_auto] items-center gap-2 text-xs">
            <span className="truncate font-semibold text-ink" title={point.label}>
              {point.label}
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-brand-50">
              <span
                className="block h-full rounded-full"
                style={{ width: `${Math.min(100, pct)}%`, backgroundColor: color }}
              />
            </span>
            <span className="min-w-[44px] text-right text-[11px] font-extrabold text-brand-800">
              {point.display ?? format(point.value)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ── Donut chart (SVG) ───────────────────────────────────────────────────── */
export function DonutChart({
  data,
  centerTitle,
  centerSub,
  size = 150,
}: {
  data: Array<{ label: string; value: number; color: string }>;
  centerTitle?: string;
  centerSub?: string;
  size?: number;
}) {
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  const radius = 52;
  const stroke = 18;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label={centerTitle ?? 'Donut chart'}>
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#eaf7ef" strokeWidth={stroke} />
          {total > 0 &&
            data.map((item) => {
              const value = Math.max(0, item.value);
              if (!value) return null;
              const fraction = value / total;
              const segment = fraction * circumference;
              const dash = `${segment} ${circumference - segment}`;
              const dashOffset = -offset * circumference;
              offset += fraction;
              return (
                <circle
                  key={item.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={stroke}
                  strokeDasharray={dash}
                  strokeDashoffset={dashOffset}
                >
                  <title>{`${item.label}: ${value.toLocaleString()}`}</title>
                </circle>
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-lg font-extrabold text-ink">{centerTitle}</span>
          {centerSub && <span className="text-[10px] font-semibold text-muted">{centerSub}</span>}
        </div>
      </div>
      <ul className="min-w-[130px] flex-1 space-y-1.5 text-xs">
        {data.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-3">
            <span className="inline-flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="truncate text-muted">{item.label}</span>
            </span>
            <span className="shrink-0 font-extrabold text-ink">{item.value.toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-extrabold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[11px] text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export const compactNumber = (value: number) => niceNumber(value);

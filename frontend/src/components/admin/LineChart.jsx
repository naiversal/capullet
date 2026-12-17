import { useEffect, useRef, useState } from 'react';
import { formatRupiah, formatRupiahShort } from '../../utils/format';

/**
 * Grafik garis satu seri (pengganti BarChart).
 * - mode default: sumbu Y + grid samar (laporan).
 * - mode `compact`: gaya "Tren penjualan" – tanpa sumbu Y, nilai (ribu Rp) di atas titik,
 *   titik terakhir (hari ini) berwarna gelap. Bila titik banyak (mis. 30 hari di HP), label
 *   tanggal dijarangkan dan hanya nilai tertinggi yang ditulis supaya tidak bertumpuk; nilai lain
 *   tetap bisa dilihat dengan mengarahkan kursor / mengetuk grafik.
 * data: [{ date: 'YYYY-MM-DD', total: number, ... }]
 */
export default function LineChart({ data = [], valueKey = 'total', label = 'Total', height: minHeight = 220, extra, compact = false, fill = false, className = '' }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(320);
  const [boxHeight, setBoxHeight] = useState(minHeight);
  // fill: tinggi grafik mengikuti tinggi wadah (mis. kartu yang direntangkan grid), minimal `height`
  const height = fill ? Math.max(minHeight, Math.round(boxHeight)) : minHeight;
  const [active, setActive] = useState(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      setWidth(Math.max(240, entry.contentRect.width));
      setBoxHeight(entry.contentRect.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pad = compact ? { top: 22, right: 10, bottom: 22, left: 10 } : { top: 14, right: 12, bottom: 26, left: 46 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(...data.map((d) => d[valueKey]), 0);
  const step = niceStep(max / 4);
  const niceMax = compact ? Math.max(max, 1) : Math.max(step, Math.ceil(max / step) * step);
  const ticks = compact ? [] : Array.from({ length: Math.round(niceMax / step) + 1 }, (_, i) => i * step);
  const slot = data.length ? innerW / data.length : innerW;
  const labelEvery = compact
    ? Math.max(1, Math.ceil(38 / slot)) // ±38px per label tanggal "17 Des"
    : Math.ceil(data.length / Math.max(1, Math.floor(innerW / 52)));
  const lastShifted = pad.left + slot * (data.length - 0.5) > width - 22;
  const showDate = (i) => {
    if (!compact) return i % labelEvery === 0;
    const fromEnd = data.length - 1 - i;
    return fromEnd % labelEvery === 0 && (fromEnd === 0 || fromEnd * slot >= (lastShifted ? 56 : 38));
  };
  const showAllValues = slot >= 28;
  const dotR = slot >= 14 ? 3.5 : slot >= 8 ? 2.5 : 2; // titik selalu tampil, mengecil bila data rapat (mis. 30 hari di HP)
  const peakIndex = data.reduce((best, d, i) => (d[valueKey] > (data[best]?.[valueKey] ?? -1) ? i : best), -1);
  const y = (v) => pad.top + innerH - (niceMax ? (v / niceMax) * innerH : 0);
  const cx = (i) => pad.left + slot * i + slot / 2;
  const baseY = pad.top + innerH;

  const points = data.map((d, i) => [cx(i), y(d[valueKey])]);
  const linePath = points.map(([px, py], i) => `${i ? 'L' : 'M'}${px},${py}`).join(' ');
  const areaPath = points.length
    ? `${linePath} L${points[points.length - 1][0]},${baseY} L${points[0][0]},${baseY} Z`
    : '';

  const activeDatum = active !== null ? data[active] : null;
  const tooltipLeft = active !== null ? cx(active) : 0;

  return (
    <div className={`relative w-full min-w-0 ${className}`} ref={wrapRef} style={fill ? { minHeight } : undefined}>
      {/* mode fill: svg absolut agar tidak ikut menentukan tinggi wadah (mencegah grafik "mengunci" tinggi) */}
      <svg width={width} height={height} role="img" aria-label={`Grafik ${label}`} className={`block overflow-visible font-sans ${fill ? 'absolute inset-x-0 top-0' : ''}`}>
        <defs>
          <linearGradient id="lineChartArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-sky)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--color-sky)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="stroke-line-3" />
            <text x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-subtle text-[11px]">
              {formatRupiahShort(t)}
            </text>
          </g>
        ))}
        {!compact && <line x1={pad.left} x2={width - pad.right} y1={baseY} y2={baseY} className="stroke-line-2" />}
        {compact && <line x1={pad.left} x2={width - pad.right} y1={baseY} y2={baseY} className="stroke-line-3" />}

        {/* garis bantu vertikal pada titik yang aktif */}
        {active !== null && (
          <line x1={cx(active)} x2={cx(active)} y1={pad.top} y2={baseY} className="stroke-line-2" strokeDasharray="3 3" />
        )}

        {points.length > 0 && (
          <>
            <path d={areaPath} fill="url(#lineChartArea)" />
            <path d={linePath} fill="none" className="stroke-link" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          </>
        )}

        {data.map((d, i) => {
          const v = d[valueKey];
          const [px, py] = points[i];
          const isLast = compact && i === data.length - 1;
          const isActive = active === i;
          return (
            <g key={d.date}>
              <circle
                cx={px}
                cy={py}
                r={isActive ? Math.max(5, dotR + 2) : dotR}
                strokeWidth={dotR < 3 ? 1.5 : 2}
                className={`transition-all ${isLast ? 'fill-navy stroke-navy' : 'fill-white stroke-link'}`}
              />
              {compact && (showAllValues || (i === peakIndex && v > 0)) && (
                <text x={px} y={py - 8} textAnchor={edgeAnchor(px, width)} className="fill-navy text-[11px] font-bold">
                  {Math.round(v / 1000)}
                </text>
              )}
              {/* label tanggal dijarangkan, dihitung dari titik terakhir agar "hari ini" selalu berlabel */}
              {showDate(i) && (
                <text x={px} y={height - 6} textAnchor={edgeAnchor(px, width)} className="fill-subtle text-[11px]">
                  {shortDate(d.date)}
                </text>
              )}
              <rect
                x={pad.left + slot * i}
                y={pad.top}
                width={slot}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onClick={() => setActive(i)}
              />
            </g>
          );
        })}
      </svg>
      {activeDatum && (
        <div
          className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-full flex-col gap-px rounded-[10px] bg-navy px-2.5 py-[7px] text-xs whitespace-nowrap text-white shadow-soft"
          style={{ left: Math.min(Math.max(tooltipLeft, 80), width - 80), top: Math.max(0, y(activeDatum[valueKey]) - 14) }}
        >
          <strong>{longDate(activeDatum.date)}</strong>
          <span>
            {label}: {formatRupiah(activeDatum[valueKey])}
          </span>
          {extra && <span>{extra(activeDatum)}</span>}
        </div>
      )}
    </div>
  );
}

/** Teks di dekat tepi kiri/kanan diratakan ke dalam supaya tidak terpotong. */
function edgeAnchor(x, width) {
  if (x < 22) return 'start';
  if (x > width - 22) return 'end';
  return 'middle';
}

function niceStep(v) {
  if (v <= 0) return 25000;
  const exp = 10 ** Math.floor(Math.log10(v));
  const f = v / exp;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp;
}

const shortDate = (key) => new Date(`${key}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
const longDate = (key) =>
  new Date(`${key}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

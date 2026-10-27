"use client";

import { useEffect, useRef, useState } from "react";

export type AreaPoint = {
  /** Full label for the tooltip, e.g. "21 Oct". */
  label: string;
  /** Short axis label, e.g. "21". */
  short: string;
  value: number;
  /** Extra tooltip line, e.g. "3 orders". */
  detail?: string;
};

const HEIGHT = 190;
const PAD = { top: 12, right: 12, bottom: 24, left: 52 };
const LINE = "#f10e0e";

/** Rounds a maximum up to 1, 2 or 5 × 10ⁿ so gridlines land on tidy values. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const scaled = value / power;
  return (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10) * power;
}

function compact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(value));
}

/**
 * Single-series area chart with a crosshair tooltip (pointer and arrow keys)
 * and a screen-reader table. Hand-drawn SVG — no chart library.
 */
export function AreaChart({
  points,
  format,
  ariaLabel,
}: {
  points: AreaPoint[];
  format: "aed" | "count";
  ariaLabel: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fmt = (value: number) =>
    format === "aed" ? `AED ${Math.round(value).toLocaleString("en-AE")}` : Math.round(value).toLocaleString("en-AE");

  const max = niceMax(Math.max(...points.map((point) => point.value), 0));
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (index: number) => PAD.left + (points.length > 1 ? (index / (points.length - 1)) * plotW : plotW / 2);
  const y = (value: number) => PAD.top + plotH - (value / max) * plotH;

  const line = points.map((point, index) => `${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ");
  const area = `${PAD.left},${PAD.top + plotH} ${line} ${x(points.length - 1).toFixed(1)},${PAD.top + plotH}`;
  const grid = [0, max / 2, max];
  // Thin the x labels so they never collide: roughly one per 64px.
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotW / 64))));

  function pick(clientX: number) {
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box || points.length === 0) return;
    const ratio = (clientX - box.left - PAD.left) / plotW;
    setActive(Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1)))));
  }

  const current = active !== null ? points[active] : null;
  const last = points.length - 1;

  return (
    <div ref={wrapRef} className="relative">
      {/* Drawn in a viewBox matching the measured width, so before the first
          measurement (server render) it scales to fit instead of overflowing. */}
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={ariaLabel}
        tabIndex={0}
        className="block h-auto w-full touch-pan-y outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-brand/40"
        onPointerMove={(event) => pick(event.clientX)}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((value) => value ?? last)}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") setActive((value) => Math.max(0, (value ?? last) - 1));
          if (event.key === "ArrowRight") setActive((value) => Math.min(last, (value ?? last) + 1));
        }}
      >
        {grid.map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} stroke="#e4e4e7" strokeWidth="1" />
            <text x={PAD.left - 8} y={y(value) + 4} textAnchor="end" className="fill-faint text-[10px]">
              {format === "aed" ? compact(value) : Math.round(value)}
            </text>
          </g>
        ))}
        <polygon points={area} fill={LINE} opacity="0.1" />
        <polyline points={line} fill="none" stroke={LINE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((point, index) =>
          // Every nth label plus the last one, skipping a regular label that would crowd the last.
          index === last || (index % labelEvery === 0 && last - index >= Math.ceil(labelEvery / 2)) ? (
            <text key={point.label} x={x(index)} y={HEIGHT - 6} textAnchor="middle" className="fill-faint text-[10px]">
              {point.short}
            </text>
          ) : null,
        )}
        {current && active !== null ? (
          <g>
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} stroke="#a1a1aa" strokeWidth="1" />
            <circle cx={x(active)} cy={y(current.value)} r="5" fill={LINE} stroke="#fff" strokeWidth="2" />
          </g>
        ) : (
          points.length > 0 && <circle cx={x(last)} cy={y(points[last].value)} r="4.5" fill={LINE} stroke="#fff" strokeWidth="2" />
        )}
      </svg>

      {current && active !== null && (
        <div
          className="pointer-events-none absolute top-1 z-10 min-w-32 -translate-x-1/2 rounded-lg border border-line bg-white px-3 py-2 shadow-lg"
          style={{ left: Math.min(width - 70, Math.max(70, x(active))) }}
        >
          <p className="text-sm font-bold text-ink">{fmt(current.value)}</p>
          <p className="text-[11px] text-muted">
            {current.label}
            {current.detail ? ` · ${current.detail}` : ""}
          </p>
        </div>
      )}

      {/* sr-only goes on a wrapper: on the table itself Firefox still paints the caption. */}
      <div className="sr-only">
        <table>
          <caption>{ariaLabel}</caption>
          <tbody>
            {points.map((point) => (
              <tr key={point.label}>
                <th scope="row">{point.label}</th>
                <td>{fmt(point.value)}</td>
                {point.detail && <td>{point.detail}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";

/**
 * Tek serili dikey çubuk grafik (günlük trend). Bağımlılık yok.
 * Tek seri olduğu için legend yok; başlık seriyi adlandırır. Hover: tooltip + vurgulu çubuk.
 */
export function DailyBars({ data, color = "#1F6F78", height = 140 }: { data: { date: string; count: number }[]; color?: string; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const w = 600;
  const padL = 24;
  const padB = 20;
  const plotH = height - padB - 8;
  const max = Math.max(1, ...data.map((d) => d.count));
  const gap = 2;
  const bw = (w - padL) / data.length - gap;
  const fmt = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("tr-TR", { day: "numeric", month: "short" });

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full" role="img" aria-label="Son 30 gün günlük bildirim sayısı">
        {[0, max].map((v) => {
          const y = 8 + plotH - (v / max) * plotH;
          return (
            <g key={v}>
              <line x1={padL} x2={w} y1={y} y2={y} stroke="#D9E1E0" strokeWidth={1} />
              <text x={padL - 6} y={y + 4} fontSize={11} textAnchor="end" fill="#44565B">
                {v}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.count / max) * plotH;
          const x = padL + i * (bw + gap);
          const y = 8 + plotH - h;
          const active = hover === i;
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={x} y={8} width={bw} height={plotH} fill="transparent" />
              {d.count > 0 && <rect x={x} y={y} width={bw} height={h} rx={3} fill={color} opacity={hover === null || active ? 1 : 0.45} />}
              {(i % 7 === 0 || (i === data.length - 1 && (data.length - 1) % 7 >= 3)) && (
                <text x={x + bw / 2} y={height - 4} fontSize={11} textAnchor="middle" fill="#44565B">
                  {fmt(d.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-sm border border-line bg-surface px-2 py-1 text-[14px] shadow-sm">
          {fmt(data[hover].date)}: <b>{data[hover].count}</b> bildirim
        </div>
      )}
    </div>
  );
}

/** Yatay çubuklar: kategori dağılımı (tek seri, tek renk, değer etiketli) */
export function HBars({ rows, color = "#1F6F78" }: { rows: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-3 text-sm" title={`${r.label}: ${r.value}`}>
          <span className="w-36 shrink-0 truncate text-ink-2">{r.label}</span>
          <div className="h-3 flex-1 overflow-hidden rounded-pill bg-line">
            <div className="h-full rounded-pill" style={{ width: `${(r.value / max) * 100}%`, backgroundColor: color }} />
          </div>
          <span className="w-8 text-right tabular-nums">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

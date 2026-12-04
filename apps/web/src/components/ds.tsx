"use client";

/**
 * Tasarım sistemi bileşenleri — Claude Design "Ortak bileşenler" ile birebir.
 * Öğrenci ve veli ekranlarında kullanılır. PDR/öğretmen panelleri ui.tsx kullanır.
 */
import Link from "next/link";
import { AlertCircle, Check, Loader2, Lock, type LucideIcon } from "lucide-react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------- Butonlar ----------
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  loading?: boolean;
  icon?: LucideIcon;
};

export function Btn({ variant = "primary", loading, icon: Icon, className, children, disabled, ...props }: BtnProps) {
  const base = "inline-flex h-14 w-full items-center justify-center gap-2 rounded-md px-5 text-body font-semibold transition-colors";
  const v = {
    primary: cx("bg-primary text-white", loading ? "bg-primary-dark" : "hover:bg-primary-dark", "disabled:bg-line disabled:text-ink-2/60"),
    secondary: "border-2 border-primary bg-surface text-primary hover:bg-primary-soft disabled:border-line disabled:text-ink-2/60",
    ghost: "h-12 text-primary hover:bg-primary-soft",
  }[variant];
  return (
    <button className={cx(base, v, className)} disabled={disabled || loading} {...props}>
      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : Icon ? <Icon className="h-5 w-5" strokeWidth={2} /> : null}
      {children}
    </button>
  );
}

export function LinkBtn({
  href,
  variant = "primary",
  icon: Icon,
  className,
  children,
}: {
  href: string;
  variant?: "primary" | "secondary" | "ghost";
  icon?: LucideIcon;
  className?: string;
  children: React.ReactNode;
}) {
  const base = "inline-flex h-14 w-full items-center justify-center gap-2 rounded-md px-5 text-body font-semibold";
  const v = {
    primary: "bg-primary text-white hover:bg-primary-dark",
    secondary: "border-2 border-primary bg-surface text-primary hover:bg-primary-soft",
    ghost: "h-12 text-primary hover:bg-primary-soft",
  }[variant];
  return (
    <Link href={href} className={cx(base, v, className)}>
      {Icon && <Icon className="h-5 w-5" strokeWidth={2} />}
      {children}
    </Link>
  );
}

// ---------- Kart ----------
export function Card({ children, className, as: As = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "section" }) {
  return <As className={cx("rounded-md border border-line bg-surface p-4", className)}>{children}</As>;
}

export function IconBox({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span className={cx("flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary", className)}>
      <Icon className="h-6 w-6" strokeWidth={2} />
    </span>
  );
}

// ---------- İlerleme ----------
export function Progress({ value, total, label }: { value: number; total: number; label?: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-pill bg-line">
        <div className="h-full rounded-pill bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="shrink-0 text-body text-ink-2">{label ?? `${value}/${total}`}</span>
    </div>
  );
}

export function StepProgress({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-1 gap-2">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className={cx("h-2 flex-1 rounded-pill", i < step ? "bg-primary" : "bg-line")} />
        ))}
      </div>
      <span className="shrink-0 text-body font-semibold text-ink">
        {step}/{total}
      </span>
    </div>
  );
}

// ---------- Seçenek kartı ----------
export function OptionCard({
  selected,
  title,
  description,
  onClick,
  disabled,
  icon: Icon,
}: {
  selected: boolean;
  title: string;
  description?: string;
  onClick: () => void;
  disabled?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "flex min-h-[88px] w-full items-start gap-3 rounded-md border-2 p-4 text-left transition-colors",
        selected ? "border-primary bg-primary-soft" : "border-field bg-surface hover:bg-bg",
        disabled && "opacity-50",
      )}
    >
      <span
        className={cx(
          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-pill border-2",
          selected ? "border-primary bg-primary text-white" : "border-field",
        )}
      >
        {selected ? <Check className="h-4 w-4" strokeWidth={3} /> : Icon ? <Icon className="h-4 w-4" /> : null}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-body-lg text-ink">{title}</span>
        {description && <span className="text-body text-ink-2">{description}</span>}
      </span>
    </button>
  );
}

/** Senaryo seçeneği / liste satırı: başlık + sağ ok */
export function ChoiceRow({ title, onClick, href }: { title: string; onClick?: () => void; href?: string }) {
  const cls = "flex min-h-14 w-full items-center justify-between gap-3 rounded-md border-2 border-field bg-surface px-4 py-3 text-left text-body font-semibold text-ink hover:bg-bg";
  const arrow = (
    <svg className="h-5 w-5 shrink-0 text-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
  if (href)
    return (
      <Link href={href} className={cls}>
        {title}
        {arrow}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls}>
      {title}
      {arrow}
    </button>
  );
}

// ---------- Input ----------
export const inputCls =
  "h-14 w-full rounded-sm border-2 border-field bg-surface px-4 text-body text-ink placeholder:text-placeholder focus:border-primary";
export const textareaCls = "w-full rounded-sm border-2 border-field bg-surface p-4 text-body text-ink placeholder:text-placeholder focus:border-primary";

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-body font-semibold text-ink">{label}</span>
      {children}
      {error ? (
        <span className="flex items-center gap-1.5 text-body text-ink">
          <AlertCircle className="h-4 w-4" /> {error}
        </span>
      ) : hint ? (
        <span className="text-body text-ink-2">{hint}</span>
      ) : null}
    </label>
  );
}

// ---------- Bilgi şeridi / uyarı ----------
export function InfoStrip({ children, icon: Icon = Lock }: { children: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex gap-3 rounded-md bg-primary-soft p-4 text-body text-primary-text">
      <Icon className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
      <div className="font-semibold">{children}</div>
    </div>
  );
}

export function WarnPanel({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-md border-2 border-accent bg-accent-soft p-4 text-body text-ink">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
      <div>
        <p className="font-semibold">{title}</p>
        {children && <p className="mt-1">{children}</p>}
      </div>
    </div>
  );
}

// ---------- Boş durum ----------
export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-4 rounded-lg px-6 py-8 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-primary-soft text-primary">
        <Icon className="h-9 w-9" strokeWidth={2} />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-title text-ink">{title}</p>
        <p className="text-body text-ink-2">{description}</p>
      </div>
      {action}
    </Card>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-sm bg-line", className)} />;
}

export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex h-8 items-center rounded-pill bg-primary-soft px-3 text-body font-semibold text-primary-text">{children}</span>;
}

export function Pill({ children, done }: { children: React.ReactNode; done?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-body", done ? "border-primary-soft bg-primary-soft text-primary-text" : "border-primary text-primary")}>
      {done && <Check className="h-4 w-4" strokeWidth={2.5} />}
      {children}
    </span>
  );
}

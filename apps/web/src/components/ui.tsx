"use client";

/**
 * Personel panelleri (PDR, öğretmen, yönetim) primitifleri — tasarım sistemi paletiyle.
 * Öğrenci/veli ekranları ds.tsx kullanır; burası yoğun veri (tablo, form) için daha sıkı aralıklı.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, LogOut } from "lucide-react";
import type { RiskLevel } from "@akran/shared";
import { LABELS } from "@akran/shared";
import { useAuth } from "@/lib/auth-context";
import { useUnread } from "@/lib/unread";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Shell({ title, nav, children }: { title: string; nav: { href: string; label: string }[]; children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const unread = useUnread(user?.role === "counselor");
  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <div className="flex items-center gap-6">
            <Link href={nav[0]?.href ?? "/"} className="flex items-center gap-2 text-title text-primary">
              <CheckCircle2 className="h-6 w-6" strokeWidth={2.5} />
              Akran Destek
            </Link>
            <nav className="flex h-16 gap-1">
              {nav.map((n) => {
                const active = n.href === nav[0].href ? pathname === n.href : pathname.startsWith(n.href);
                return (
                  <Link key={n.href} href={n.href} className={cx("flex items-center gap-1.5 border-b-2 px-3 text-body font-semibold", active ? "border-primary text-primary" : "border-transparent text-ink-2 hover:text-ink")}>
                    {n.label}
                    {n.href === "/pdr/mesajlar" && unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-pill bg-accent px-1 text-[12px] font-semibold text-ink">{unread}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden items-center gap-2 sm:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-pill bg-primary-soft text-body font-semibold text-primary-text">{user.displayName[0]}</span>
                <div className="leading-tight">
                  <p className="text-body font-semibold text-ink">{user.displayName}</p>
                  <p className="text-[14px] text-ink-2">{LABELS.role[user.role]}</p>
                </div>
              </div>
            )}
            <button onClick={signOut} className="inline-flex h-10 items-center gap-1.5 rounded-sm px-2 text-body font-semibold text-ink-2 hover:bg-primary-soft hover:text-primary">
              <LogOut className="h-4 w-4" /> Çıkış
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-6">
        {title && <h1 className="mb-4 text-display text-ink">{title}</h1>}
        {children}
      </main>
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("rounded-md border border-line bg-surface p-4", className)}>{children}</div>;
}

export function Button({ children, variant = "primary", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" }) {
  const base = "inline-flex h-10 items-center justify-center gap-1.5 rounded-sm px-4 text-body font-semibold transition-colors disabled:opacity-50";
  const styles = {
    primary: "bg-primary text-white hover:bg-primary-dark",
    secondary: "border-2 border-primary bg-surface text-primary hover:bg-primary-soft",
    danger: "border-2 border-accent bg-accent-soft text-ink hover:brightness-95",
  };
  return (
    <button className={cx(base, styles[variant], className)} {...props}>
      {children}
    </button>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-body font-semibold text-ink">{label}</span>
      {children}
    </label>
  );
}

export const inputCls = "h-10 w-full rounded-sm border-2 border-field bg-surface px-3 text-body text-ink placeholder:text-placeholder focus:border-primary";

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return <p className="rounded-sm border-2 border-accent bg-accent-soft px-3 py-2 text-body text-ink">{children}</p>;
}

/** Risk seviyesi: durum rengi; yalnızca personel panellerinde kullanılır, etiketle birlikte */
const riskColors: Record<RiskLevel, string> = {
  low: "bg-primary-soft text-primary-text",
  medium: "bg-[#FFF3C4] text-[#5C4A00]",
  high: "bg-accent-soft text-[#7A4A00] border border-accent",
  critical: "bg-[#FADCD9] text-[#7A1F14]",
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  return <span className={cx("inline-flex h-7 items-center rounded-pill px-2.5 text-[14px] font-semibold", riskColors[level])}>{LABELS.riskLevel[level]}</span>;
}

export function Badge({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex h-7 items-center rounded-pill bg-primary-soft px-2.5 text-[14px] font-semibold text-primary-text">{children}</span>;
}

export function fmtDate(d: string | Date) {
  return new Date(d).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
}

/** Tablo sarmalayıcı: başlık satırı ve ayraçlar tema renklerinde */
export const tableCls = "w-full text-body [&_thead]:text-left [&_thead]:text-ink-2 [&_thead_th]:py-2 [&_thead_th]:font-semibold [&_tbody]:divide-y [&_tbody]:divide-line [&_td]:py-2.5 [&_tr:hover]:bg-bg";

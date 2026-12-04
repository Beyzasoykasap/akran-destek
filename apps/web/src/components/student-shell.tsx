"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, Compass, Home, LifeBuoy, User } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const TABS = [
  { href: "/ogrenci", label: "Ana Sayfa", icon: Home, exact: true },
  { href: "/ogrenci/kesfet", label: "Keşfet", icon: Compass, exact: false },
  { href: "/ogrenci/profil", label: "Profil", icon: User, exact: false },
];

/**
 * Öğrenci kabuğu: mobilde alt tab bar + sabit Bildir butonu, md+ ekranda üst navigasyon.
 * `bare` true ise (içerik okuma ve bildir akışı) tab bar ve FAB gizlenir.
 */
export function StudentShell({ children, bare = false, className }: { children: React.ReactNode; bare?: boolean; className?: string }) {
  const pathname = usePathname();
  const { user, me } = useAuth();
  const subtitle = me?.student?.className;

  const isActive = (t: (typeof TABS)[number]) => (t.exact ? pathname === t.href : pathname.startsWith(t.href));

  return (
    <div className="min-h-screen bg-bg">
      {!bare && (
        <header className="hidden border-b border-line bg-surface md:block">
          <div className="mx-auto flex h-[72px] max-w-[1056px] items-center justify-between px-5">
            <Link href="/ogrenci" className="flex items-center gap-2 text-title text-primary">
              <CheckCircle2 className="h-7 w-7" strokeWidth={2.5} />
              Akran Destek
            </Link>
            <nav className="flex h-full gap-2">
              {TABS.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className={cx(
                    "flex h-full items-center gap-2 border-b-2 px-4 text-body font-semibold",
                    isActive(t) ? "border-primary text-primary" : "border-transparent text-ink-2 hover:text-ink",
                  )}
                >
                  <t.icon className="h-5 w-5" strokeWidth={2} />
                  {t.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-pill bg-primary-soft text-body font-semibold text-primary-text">
                {user?.displayName?.[0] ?? "?"}
              </span>
              <div className="leading-tight">
                <p className="text-body font-semibold text-ink">{user?.displayName}</p>
                {subtitle && <p className="text-body text-ink-2">{subtitle}</p>}
              </div>
            </div>
          </div>
        </header>
      )}

      <main className={cx("mx-auto w-full max-w-[1056px] px-5 pt-5", bare ? "pb-10" : "pb-32 md:pb-28", className)}>{children}</main>

      {!bare && (
        <>
          <Link
            href="/ogrenci/bildir"
            className="fixed bottom-24 right-5 z-20 flex h-14 items-center gap-2 rounded-pill bg-accent px-5 text-body font-semibold text-ink shadow-fab hover:brightness-95 md:bottom-8 md:right-8"
          >
            <LifeBuoy className="h-6 w-6" strokeWidth={2} />
            Yardım İste / Bildir
          </Link>

          <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface md:hidden">
            <ul className="flex h-16">
              {TABS.map((t) => {
                const active = isActive(t);
                return (
                  <li key={t.href} className="flex-1">
                    <Link href={t.href} className="flex h-full flex-col items-center justify-center gap-0.5 text-body font-semibold">
                      <span className={cx("flex h-7 w-10 items-center justify-center rounded-pill", active && "bg-primary-soft")}>
                        <t.icon className={cx("h-5 w-5", active ? "text-primary" : "text-ink-2")} strokeWidth={2} />
                      </span>
                      <span className={cx("text-[14px] leading-4", active ? "text-primary" : "text-ink-2")}>{t.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </>
      )}
    </div>
  );
}

/** İçerik ve bildir akışı için üst çubuk: geri/kapat + ilerleme alanı */
export function FlowBar({ left, right, children }: { left?: React.ReactNode; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mx-auto mb-6 flex max-w-[600px] flex-col gap-4">
      <div className="flex h-12 items-center justify-between">
        <div>{left}</div>
        <div>{right}</div>
      </div>
      {children}
    </div>
  );
}

export function IconLinkBtn({ href, onClick, icon: Icon, label, muted }: { href?: string; onClick?: () => void; icon: React.ElementType; label: string; muted?: boolean }) {
  const cls = cx("inline-flex h-12 items-center gap-2 rounded-sm px-2 text-body font-semibold hover:bg-primary-soft", muted ? "text-ink-2" : "text-ink");
  if (href)
    return (
      <Link href={href} className={cls} aria-label={label}>
        <Icon className="h-6 w-6" strokeWidth={2} />
        <span className="hidden md:inline">{label}</span>
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls} aria-label={label}>
      <Icon className="h-6 w-6" strokeWidth={2} />
      <span className="hidden md:inline">{label}</span>
    </button>
  );
}

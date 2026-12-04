"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CheckCircle2, Compass, Home, LifeBuoy, MessageCircle, User, type LucideIcon } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useUnread } from "@/lib/unread";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Tab = { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: "unread" };

const STUDENT_TABS: Tab[] = [
  { href: "/ogrenci", label: "Ana Sayfa", icon: Home, exact: true },
  { href: "/ogrenci/kesfet", label: "Keşfet", icon: Compass },
  { href: "/ogrenci/profil", label: "Profil", icon: User },
];

const PARENT_TABS: Tab[] = [
  { href: "/veli", label: "Ana Sayfa", icon: Home, exact: true },
  { href: "/veli/rehberler", label: "Rehberler", icon: BookOpen },
  { href: "/veli/mesajlar", label: "Mesajlar", icon: MessageCircle, badge: "unread" },
  { href: "/veli/profil", label: "Profil", icon: User },
];

/**
 * Tasarım sistemi kabuğu: mobilde alt tab bar (+ isteğe bağlı sabit buton), md+ ekranda üst navigasyon.
 * `bare` true ise (akış ekranları) tab bar ve buton gizlenir.
 */
export function AppShell({
  tabs,
  home,
  fab,
  subtitle,
  children,
  bare = false,
  className,
  fullHeight = false,
}: {
  tabs: Tab[];
  home: string;
  fab?: { href: string; label: string };
  subtitle?: string;
  children: React.ReactNode;
  bare?: boolean;
  className?: string;
  fullHeight?: boolean;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const unread = useUnread(tabs.some((t) => t.badge === "unread"));
  const isActive = (t: Tab) => (t.exact ? pathname === t.href : pathname.startsWith(t.href));
  const Badge = ({ t }: { t: Tab }) =>
    t.badge === "unread" && unread > 0 ? (
      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-pill bg-accent px-1 text-[12px] font-semibold text-ink">{unread}</span>
    ) : null;

  return (
    <div className={cx("bg-bg", fullHeight ? "flex h-screen flex-col" : "min-h-screen")}>
      {!bare && (
        <header className="hidden shrink-0 border-b border-line bg-surface md:block">
          <div className="mx-auto flex h-[72px] max-w-[1056px] items-center justify-between px-5">
            <Link href={home} className="flex items-center gap-2 text-title text-primary">
              <CheckCircle2 className="h-7 w-7" strokeWidth={2.5} />
              Akran Destek
            </Link>
            <nav className="flex h-full gap-2">
              {tabs.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className={cx(
                    "flex h-full items-center gap-2 border-b-2 px-4 text-body font-semibold",
                    isActive(t) ? "border-primary text-primary" : "border-transparent text-ink-2 hover:text-ink",
                  )}
                >
                  <span className="relative">
                    <t.icon className="h-5 w-5" strokeWidth={2} />
                    <Badge t={t} />
                  </span>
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

      <main
        className={cx(
          "mx-auto w-full max-w-[1056px] px-5 pt-5",
          fullHeight ? "flex min-h-0 flex-1 flex-col pb-20 md:pb-5" : bare ? "pb-10" : fab ? "pb-32 md:pb-28" : "pb-24 md:pb-10",
          className,
        )}
      >
        {children}
      </main>

      {!bare && (
        <>
          {fab && (
            <Link
              href={fab.href}
              className="fixed bottom-24 right-5 z-20 flex h-14 items-center gap-2 rounded-pill bg-accent px-5 text-body font-semibold text-ink shadow-fab hover:brightness-95 md:bottom-8 md:right-8"
            >
              <LifeBuoy className="h-6 w-6" strokeWidth={2} />
              {fab.label}
            </Link>
          )}

          <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface md:hidden">
            <ul className="flex h-16">
              {tabs.map((t) => {
                const active = isActive(t);
                return (
                  <li key={t.href} className="flex-1">
                    <Link href={t.href} className="flex h-full flex-col items-center justify-center gap-0.5 text-body font-semibold">
                      <span className={cx("relative flex h-7 w-10 items-center justify-center rounded-pill", active && "bg-primary-soft")}>
                        <t.icon className={cx("h-5 w-5", active ? "text-primary" : "text-ink-2")} strokeWidth={2} />
                        <Badge t={t} />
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

export function StudentShell({ children, bare, className }: { children: React.ReactNode; bare?: boolean; className?: string }) {
  const { me } = useAuth();
  return (
    <AppShell tabs={STUDENT_TABS} home="/ogrenci" fab={{ href: "/ogrenci/bildir", label: "Yardım İste / Bildir" }} subtitle={me?.student?.className} bare={bare} className={className}>
      {children}
    </AppShell>
  );
}

export function ParentShell({ children, bare, className, fullHeight }: { children: React.ReactNode; bare?: boolean; className?: string; fullHeight?: boolean }) {
  return (
    <AppShell tabs={PARENT_TABS} home="/veli" subtitle="Veli" bare={bare} className={className} fullHeight={fullHeight}>
      {children}
    </AppShell>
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

export function IconLinkBtn({ href, onClick, icon: Icon, label, muted, showLabel }: { href?: string; onClick?: () => void; icon: React.ElementType; label: string; muted?: boolean; showLabel?: boolean }) {
  const cls = cx("inline-flex h-12 items-center gap-2 rounded-sm px-2 text-body font-semibold hover:bg-primary-soft", muted ? "text-ink-2" : "text-ink");
  const inner = (
    <>
      <Icon className="h-6 w-6" strokeWidth={2} />
      <span className={showLabel ? "" : "hidden md:inline"}>{label}</span>
    </>
  );
  if (href)
    return (
      <Link href={href} className={cls} aria-label={label}>
        {inner}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls} aria-label={label}>
      {inner}
    </button>
  );
}

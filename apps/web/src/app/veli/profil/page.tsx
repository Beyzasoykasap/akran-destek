"use client";

import Link from "next/link";
import { LogOut, Plus } from "lucide-react";
import { Card, Skeleton } from "@/components/ds";
import { ParentShell } from "@/components/student-shell";
import { useAuth } from "@/lib/auth-context";
import { useChildren } from "@/lib/parent";

export default function ParentProfile() {
  const { user, signOut } = useAuth();
  const { data } = useChildren();

  return (
    <ParentShell>
      <div className="mx-auto flex max-w-[640px] flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-display text-ink">Profil</h1>
          <button onClick={signOut} className="inline-flex h-12 items-center gap-2 rounded-sm px-2 text-body font-semibold text-primary hover:bg-primary-soft">
            <LogOut className="h-5 w-5" /> Çıkış yap
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-primary-soft text-title text-primary-text">{user?.displayName?.[0]}</span>
          <div>
            <p className="text-title text-ink">{user?.displayName}</p>
            <p className="text-body text-ink-2">Veli</p>
          </div>
        </div>
        <section className="flex flex-col gap-3">
          <p className="text-title text-ink">Bağlı öğrenciler</p>
          {!data ? (
            <Skeleton className="h-20 rounded-md" />
          ) : (
            data.children.map((c) => (
              <Card key={c.id} className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-pill bg-primary-soft text-body font-semibold text-primary-text">{c.displayName[0]}</span>
                <div>
                  <p className="text-body font-semibold text-ink">{c.displayName}</p>
                  <p className="text-body text-ink-2">{c.className} Sınıfı</p>
                </div>
              </Card>
            ))
          )}
          <Link href="/veli/profil/ogrenci-ekle" className="inline-flex h-14 items-center justify-center gap-2 rounded-md border-2 border-primary text-body font-semibold text-primary hover:bg-primary-soft">
            <Plus className="h-5 w-5" /> Öğrenci ekle
          </Link>
        </section>
      </div>
    </ParentShell>
  );
}

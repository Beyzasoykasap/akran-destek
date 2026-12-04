"use client";

import { useEffect, useState } from "react";
import { LABELS, type Role } from "@akran/shared";
import { Badge, Button, Card, ErrorText, Field, Shell, fmtDate, inputCls, tableCls } from "@/components/ui";
import { api, post } from "@/lib/api";
import { useRequireRole } from "@/lib/auth-context";

type Overview = {
  school: { id: string; name: string; code: string; staffCode: string };
  classes: { id: string; name: string; code: string; gradeLevel: number; ageGroup: "middle" | "high"; studentCount: number }[];
  users: { id: string; role: Role; displayName: string; email: string; createdAt: string; className: string | null }[];
};

function Code({ value }: { value: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      className="rounded-sm bg-primary-soft px-2 py-0.5 font-mono text-body hover:bg-primary-soft"
      title="Kopyala"
      onClick={async () => {
        await navigator.clipboard.writeText(value).catch(() => {});
        setOk(true);
        setTimeout(() => setOk(false), 1200);
      }}
    >
      {ok ? "Kopyalandı" : value}
    </button>
  );
}

export default function AdminPage() {
  const { ready } = useRequireRole("admin");
  const [data, setData] = useState<Overview | null>(null);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("5");
  const [error, setError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<Role | "">("");

  const load = () => api<Overview>("/admin/overview").then(setData).catch((e) => setError(e.message));
  useEffect(() => {
    if (ready) void load();
  }, [ready]);
  if (!ready) return null;

  async function addClass(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await post("/admin/classes", { name, gradeLevel: Number(grade) });
      setName("");
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function regen(id: string) {
    await post(`/admin/classes/${id}/regenerate-code`, {});
    await load();
  }

  const users = data?.users.filter((u) => !roleFilter || u.role === roleFilter) ?? [];
  const roleCounts = data ? Object.entries(data.users.reduce<Record<string, number>>((a, u) => ({ ...a, [u.role]: (a[u.role] ?? 0) + 1 }), {})) : [];

  return (
    <Shell title="" nav={[{ href: "/yonetim", label: "Okul yönetimi" }]}>
      <div className="space-y-6">
        <h2 className="text-title">{data?.school.name ?? "Okul yönetimi"}</h2>
        <ErrorText>{error}</ErrorText>

        <div className="grid gap-3 md:grid-cols-3">
          <Card>
            <p className="text-body text-ink-2">Öğrenci kayıt kodu (okul)</p>
            <p className="mt-1">{data ? <Code value={data.school.code} /> : "…"}</p>
            <p className="mt-2 text-[14px] text-ink-2">Öğrenci bu kod + sınıf koduyla kaydolur.</p>
          </Card>
          <Card>
            <p className="text-body text-ink-2">Personel kayıt kodu</p>
            <p className="mt-1">{data ? <Code value={data.school.staffCode} /> : "…"}</p>
            <p className="mt-2 text-[14px] text-ink-2">PDR uzmanı ve öğretmenler bu kodla kaydolur.</p>
          </Card>
          <Card>
            <p className="text-body text-ink-2">Kullanıcılar</p>
            <p className="mt-1 flex flex-wrap gap-1 text-body">
              {roleCounts.map(([r, n]) => (
                <Badge key={r}>
                  {LABELS.role[r as Role]}: {n}
                </Badge>
              ))}
            </p>
          </Card>
        </div>

        {data && data.classes.length === 0 && (
          <Card className="border-primary-soft bg-primary-soft">
            <p className="text-title text-primary-text">Hoş geldiniz</p>
            <p className="mt-1 text-body text-primary-text">
              Başlamak için: (1) aşağıdan sınıflarınızı ekleyin, (2) personel kodunu PDR uzmanı ve öğretmenlerle paylaşın, (3) öğrenci kayıt kodu + sınıf kodunu öğrencilere dağıtın. Veliler, çocuklarının profilindeki bağlantı koduyla kaydolur.
            </p>
          </Card>
        )}

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <p className="font-medium">Sınıflar ve davet kodları</p>
          </div>
          <table className={tableCls}>
            <thead>
              <tr>
                <th className="py-1">Sınıf</th>
                <th>Kademe</th>
                <th>Öğrenci</th>
                <th>Sınıf kodu</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line divide-line">
              {data?.classes.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 font-medium">{c.name}</td>
                  <td>{LABELS.ageGroup[c.ageGroup]}</td>
                  <td>{c.studentCount}</td>
                  <td>
                    <Code value={c.code} />
                  </td>
                  <td className="text-right">
                    <button className="text-[14px] underline" onClick={() => regen(c.id)}>
                      Kodu yenile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <form onSubmit={addClass} className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
            <Field label="Yeni sınıf adı">
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="8-C" required />
            </Field>
            <Field label="Sınıf seviyesi">
              <select className={inputCls} value={grade} onChange={(e) => setGrade(e.target.value)}>
                {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </Field>
            <Button type="submit">Sınıf ekle</Button>
          </form>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <p className="font-medium">Kullanıcı listesi</p>
            <select className="rounded-sm border-2 border-field bg-surface px-2 py-1 text-body" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | "")}>
              <option value="">Tüm roller</option>
              {(Object.keys(LABELS.role) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {LABELS.role[r]}
                </option>
              ))}
            </select>
          </div>
          <table className={tableCls}>
            <thead>
              <tr>
                <th className="py-1">Ad</th>
                <th>Rol</th>
                <th>Sınıf</th>
                <th>E-posta</th>
                <th>Kayıt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line divide-line">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2">{u.displayName}</td>
                  <td>
                    <Badge>{LABELS.role[u.role]}</Badge>
                  </td>
                  <td>{u.className ?? "–"}</td>
                  <td className="text-ink-2">{u.email}</td>
                  <td className="text-ink-2">{fmtDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </Shell>
  );
}

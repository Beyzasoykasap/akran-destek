"use client";

import { useEffect, useState } from "react";
import { LABELS, type Role } from "@akran/shared";
import { Badge, Button, Card, ErrorText, Field, Shell, fmtDate, inputCls } from "@/components/ui";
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
      className="rounded bg-slate-100 px-2 py-0.5 font-mono text-sm hover:bg-slate-200"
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
        <h2 className="text-xl font-semibold">{data?.school.name ?? "Okul yönetimi"}</h2>
        <ErrorText>{error}</ErrorText>

        <div className="grid gap-3 md:grid-cols-3">
          <Card>
            <p className="text-sm text-slate-500">Öğrenci kayıt kodu (okul)</p>
            <p className="mt-1">{data ? <Code value={data.school.code} /> : "…"}</p>
            <p className="mt-2 text-xs text-slate-500">Öğrenci bu kod + sınıf koduyla kaydolur.</p>
          </Card>
          <Card>
            <p className="text-sm text-slate-500">Personel kayıt kodu</p>
            <p className="mt-1">{data ? <Code value={data.school.staffCode} /> : "…"}</p>
            <p className="mt-2 text-xs text-slate-500">PDR uzmanı ve öğretmenler bu kodla kaydolur.</p>
          </Card>
          <Card>
            <p className="text-sm text-slate-500">Kullanıcılar</p>
            <p className="mt-1 flex flex-wrap gap-1 text-sm">
              {roleCounts.map(([r, n]) => (
                <Badge key={r}>
                  {LABELS.role[r as Role]}: {n}
                </Badge>
              ))}
            </p>
          </Card>
        </div>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <p className="font-medium">Sınıflar ve davet kodları</p>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-1">Sınıf</th>
                <th>Kademe</th>
                <th>Öğrenci</th>
                <th>Sınıf kodu</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data?.classes.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 font-medium">{c.name}</td>
                  <td>{LABELS.ageGroup[c.ageGroup]}</td>
                  <td>{c.studentCount}</td>
                  <td>
                    <Code value={c.code} />
                  </td>
                  <td className="text-right">
                    <button className="text-xs underline" onClick={() => regen(c.id)}>
                      Kodu yenile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <form onSubmit={addClass} className="mt-4 flex flex-wrap items-end gap-2 border-t pt-4">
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
            <select className="rounded-md border px-2 py-1 text-sm" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | "")}>
              <option value="">Tüm roller</option>
              {(Object.keys(LABELS.role) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {LABELS.role[r]}
                </option>
              ))}
            </select>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-1">Ad</th>
                <th>Rol</th>
                <th>Sınıf</th>
                <th>E-posta</th>
                <th>Kayıt</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2">{u.displayName}</td>
                  <td>
                    <Badge>{LABELS.role[u.role]}</Badge>
                  </td>
                  <td>{u.className ?? "–"}</td>
                  <td className="text-slate-500">{u.email}</td>
                  <td className="text-slate-500">{fmtDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </Shell>
  );
}

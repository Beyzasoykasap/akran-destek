import { LABELS, ROLES } from "@akran/shared";
import { api } from "@/lib/api";

async function getHealth() {
  try {
    return await api<{ ok: boolean; db: string }>("/health");
  } catch {
    return { ok: false, db: "unreachable" };
  }
}

export default async function Home() {
  const health = await getHealth();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-3xl font-semibold">Akran Destek</h1>
      <p className="mt-2 text-slate-600">Akran zorbalığı önleme ve müdahale platformu — Faz 0 iskeleti</p>

      <section className="mt-8 rounded-lg border bg-white p-4">
        <h2 className="font-medium">API durumu</h2>
        <p className="mt-1 text-sm">
          API: <span className={health.ok ? "text-green-700" : "text-red-700"}>{health.ok ? "çalışıyor" : "erişilemiyor"}</span>
          {" · "}DB: {health.db}
        </p>
      </section>

      <section className="mt-6 rounded-lg border bg-white p-4">
        <h2 className="font-medium">Roller</h2>
        <ul className="mt-2 grid grid-cols-2 gap-1 text-sm">
          {ROLES.map((r) => (
            <li key={r} className="rounded bg-slate-100 px-2 py-1">
              {LABELS.role[r]} <span className="text-slate-400">({r})</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

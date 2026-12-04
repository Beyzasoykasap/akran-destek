# Akran Destek

Akran zorbalığı önleme ve müdahale platformu. TÜBİTAK okul pilot projesi için tanıtım prototipi.

Tüm içerik ve seed verileri kurgusaldır; gerçek öğrenci, veli veya okul verisi içermez.

## Modüller

| Modül | Rol | Platform |
|---|---|---|
| Öğrenci (hikâye, senaryo, empati oyunu, gizli bildirim) | `student` | Mobil + Web |
| Müdahale ve vaka takip paneli | `counselor` (PDR) | Web |
| Öğretmen (etkinlik rehberi, ders planı, nabız anketi) | `teacher` | Web |
| Veli bilgilendirme (süreç özeti, rehberler, PDR mesaj) | `parent` | Mobil + Web |
| Okul yönetimi (kodlar, sınıflar, kullanıcılar) | `admin` | Web |

## Yapı

```
apps/api       Express + Drizzle ORM + PostgreSQL (port 4000)
apps/web       Next.js 15, tüm roller (port 3000)
apps/mobile    Expo Router, öğrenci ve veli
packages/shared  Zod şemaları, roller, enum'lar, Türkçe etiketler
packages/content Örnek içerik (Faz 2)
```

## Kurulum

Gereksinimler: Node 20+, pnpm 10, Docker (Postgres için). Docker'daki Postgres 5433 portunu kullanır; makinede 5432'de çalışan başka bir Postgres ile çakışmaz.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/mobile/.env.example apps/mobile/.env   # LAN IP'ni yaz

pnpm db:up        # Postgres container
pnpm db:migrate   # tablolar
pnpm db:seed      # demo okul, kullanıcılar, örnek vaka

pnpm dev:api      # http://localhost:4000/health
pnpm dev:web      # http://localhost:3000
pnpm dev:mobile   # Expo Go ile QR (apps/mobile/.env içinde LAN IP'ni yaz)
```

Testler (seed'li DB gerekir): `pnpm --filter @akran/api test`

Şemayı değiştirdikten sonra: `pnpm db:generate` → `pnpm db:migrate`. Sıfırdan başlamak için `pnpm db:reset`.

## Mobil notları

- Expo SDK 58 (Expo Go yalnızca güncel SDK'yı destekler; telefondaki Expo Go güncel olmalı).

- `pnpm dev:mobile` → Expo Go ile QR okut. Telefon ve bilgisayar aynı ağda olmalı; `apps/mobile/.env` içindeki `EXPO_PUBLIC_API_URL` bilgisayarın LAN IP'si olmalı (örn. `http://192.168.1.10:4000`).
- Token'lar `expo-secure-store` ile saklanır. Öğrenci akışı: giriş/kayıt, ana sayfa, keşfet, hikâye/senaryo/oyun, Yardım İste / Bildir, profil.
- pnpm + Metro uyumu için `shamefully-hoist=true` (.npmrc) ve `experiments.tsconfigPaths: false`; `@/` alias'ı Babel module-resolver ile.

## Demo hesaplar

Tüm şifreler `123456`.

| Rol | E-posta |
|---|---|
| admin | admin@demo.okul |
| counselor | pdr@demo.okul |
| teacher | ogretmen@demo.okul |
| student | ogrenci1..5@demo.okul |
| parent | veli1@demo.okul, veli4@demo.okul |

Yeni okul kaydı: `/kayit` → "Okul yöneticisi" sekmesi (okul + yönetici oluşturur, kodlar otomatik).

Kayıt kodları: okul `DEMO2026`, sınıf `SINIF7B` / `SINIF10A`, personel `DEMOSTAFF`, veli bağlantı `VELI0001..VELI0005`.

## Anonimlik

Anonim bildirimde `reports.reporter_id` veritabanına hiç yazılmaz; yalnızca okul ve sınıf bilgisi tutulur. Öğrenci isterse kimliğini ekler.

## Tasarım

Öğrenci ve veli ekranları Claude Design ile tasarlandı. Token'lar `packages/shared/src/theme.ts` içinde; web Tailwind config'i oradan beslenir. Bileşenler `apps/web/src/components/ds.tsx`.

## Belgeler

- `docs/demo-senaryosu.md` — sunum akışı
- `docs/gizlilik-notu.md` — KVKK / veri işleme taslağı (hukuki inceleme gerekir)

## Fazlar

- [x] Faz 0 — İskelet, şema, seed
- [x] Faz 1 — Auth, öğrenci bildirimi → PDR vaka takibi (web)
- [x] Faz 2 — Öğrenci içerik (hikâye, senaryo, oyun), tasarım sistemi
- [x] Faz 3 — Mobil (Expo): öğrenci akışı
- [x] Faz 4 — Veli (web + mobil), öğretmen (rehberler, nabız anketi), veli ↔ PDR mesajlaşma
- [x] Faz 5 — PDR dashboard grafikleri, yönetim ekranı, mobil anket kartı, demo senaryosu (`docs/demo-senaryosu.md`)
- [x] Sunum sonrası — hikâye illüstrasyonları, panellerin tasarım sistemine geçişi, okul kaydı (onboarding), mesajlaşmada SSE + okunmamış rozetleri, gizlilik notu

import { sql } from "./client";

/** Geliştirme amaçlı: public şemayı sıfırlar. Sadece localde kullan. */
async function main() {
  await sql.unsafe(`DROP SCHEMA public CASCADE; CREATE SCHEMA public; DROP SCHEMA IF EXISTS drizzle CASCADE;`);
  console.log("Schema reset.");
  await sql.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

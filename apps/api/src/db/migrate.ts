import { runMigrations, sql } from "./client";

async function main() {
  await runMigrations("./drizzle");
  console.log("Migrations applied.");
  await sql.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import { env } from "cloudflare:workers";
import { beforeAll } from "vitest";

let applied = false;

function splitSqlStatements(sql: string): string[] {
  const withoutLineComments = sql
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");

  return withoutLineComments
    .split(";")
    .map((stmt) => stmt.trim())
    .filter((stmt) => stmt.length > 0);
}

beforeAll(async () => {
  if (applied) return;

  for (const migration of env.TEST_MIGRATIONS) {
    const statements = splitSqlStatements(migration.sql);
    for (const statement of statements) {
      await env.DB.prepare(statement).run();
    }
  }

  applied = true;
});
import { env } from "cloudflare:workers";
import { beforeAll } from "vitest";

let applied = false;

function splitSqlStatements(sql: string): string[] {
  const input = sql.replace(/\r\n/g, "\n");
  const statements: string[] = [];
  let current = "";
  let inSingleQuote = false;
  let i = 0;

  while (i < input.length) {
    const ch = input[i]!;

    if (!inSingleQuote && ch === "-" && input[i + 1] === "-") {
      const nextNewline = input.indexOf("\n", i);
      if (nextNewline === -1) break;
      i = nextNewline + 1;
      continue;
    }

    if (ch === "'") {
      current += ch;
      if (inSingleQuote && input[i + 1] === "'") {
        current += "'";
        i += 2;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      i += 1;
      continue;
    }

    if (!inSingleQuote && ch === ";") {
      const trimmed = current.trim();
      if (trimmed.length > 0) statements.push(trimmed);
      current = "";
      i += 1;
      continue;
    }

    current += ch;
    i += 1;
  }

  const trailing = current.trim();
  if (trailing.length > 0) statements.push(trailing);
  return statements;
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
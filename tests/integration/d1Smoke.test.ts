import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { queryAll, queryFirst } from "@/lib/cloudflare/d1";

describe("D1 integration harness", () => {
  it("executes parameterized queries via queryFirst and queryAll", async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS _harness_smoke (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL
      )`
    ).run();

    await env.DB.prepare(
      "INSERT INTO _harness_smoke (code, label) VALUES (?, ?)"
    )
      .bind("group-c-2018", "Group C Prelims 2018")
      .run();

    const row = await queryFirst<{ code: string; label: string }>(
      env.DB,
      "SELECT code, label FROM _harness_smoke WHERE code = ?",
      ["group-c-2018"]
    );

    expect(row).toEqual({
      code: "group-c-2018",
      label: "Group C Prelims 2018",
    });

    const allRows = await queryAll<{ code: string }>(
      env.DB,
      "SELECT code FROM _harness_smoke"
    );
    expect(allRows).toHaveLength(1);
  });

  it("enforces SQLite UNIQUE constraints", async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS _harness_unique (
        exam_id TEXT NOT NULL,
        q_no INTEGER NOT NULL,
        UNIQUE(exam_id, q_no)
      )`
    ).run();

    await env.DB.prepare(
      "INSERT INTO _harness_unique (exam_id, q_no) VALUES (?, ?)"
    )
      .bind("exam-1", 1)
      .run();

    await expect(
      env.DB.prepare(
        "INSERT INTO _harness_unique (exam_id, q_no) VALUES (?, ?)"
      )
        .bind("exam-1", 1)
        .run()
    ).rejects.toThrow(/UNIQUE/i);
  });
});
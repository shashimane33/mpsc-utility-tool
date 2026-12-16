import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/feedback/route";
import type { D1DatabaseLike, D1PreparedStatementLike } from "@/lib/cloudflare/d1";

const mockGetPrepDb = vi.fn();
const mockGetAuthenticatedPrepUser = vi.fn();

vi.mock("@/features/prep/lib/getPrepDb", () => ({
  getPrepDb: () => mockGetPrepDb(),
}));

vi.mock("@/features/prep/server/authGuard", () => ({
  getAuthenticatedPrepUser: () => mockGetAuthenticatedPrepUser(),
}));

interface MockDbOptions {
  recentCount?: number;
  profileFullName?: string | null;
}

function createMockDb(options: MockDbOptions = {}) {
  const insertedRows: Array<unknown[]> = [];
  const executedSql: string[] = [];

  const db: D1DatabaseLike = {
    prepare(query: string): D1PreparedStatementLike {
      executedSql.push(query);
      let boundParams: unknown[] = [];

      const stmt: D1PreparedStatementLike = {
        bind(...values: unknown[]) {
          boundParams = values;
          return stmt;
        },
        async first<T>() {
          if (query.includes("COUNT(*)")) {
            return { count: options.recentCount ?? 0 } as T;
          }
          if (query.includes("FROM prep_user_profiles")) {
            return (
              options.profileFullName !== undefined
                ? { full_name: options.profileFullName }
                : null
            ) as T | null;
          }
          return null;
        },
        async run() {
          if (query.includes("INSERT INTO feedback")) {
            insertedRows.push(boundParams);
          }
          return { success: true };
        },
        async all<T>() {
          return { success: true, results: [] as T[] };
        },
      };

      return stmt;
    },
    async batch() {
      return [];
    },
  };

  return { db, insertedRows, executedSql };
}

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {}
): Request {
  return new Request("https://mpsc.ai/api/feedback", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/feedback", () => {
  beforeEach(() => {
    mockGetAuthenticatedPrepUser.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects empty, short, oversized messages and invalid categories with 400", async () => {
    const { db } = createMockDb();
    mockGetPrepDb.mockResolvedValue(db);

    const invalidCategory = await POST(
      makeRequest({ category: "invalid", message: "Valid message here" })
    );
    expect(invalidCategory.status).toBe(400);

    const emptyMsg = await POST(
      makeRequest({ category: "bug", message: "   " })
    );
    expect(emptyMsg.status).toBe(400);

    const shortMsg = await POST(
      makeRequest({ category: "bug", message: "abcd" })
    );
    expect(shortMsg.status).toBe(400);

    const longMsg = await POST(
      makeRequest({ category: "bug", message: "a".repeat(501) })
    );
    expect(longMsg.status).toBe(400);
  });

  it("returns fake 200 OK and skips D1 when honeypot field is filled", async () => {
    const { db, insertedRows, executedSql } = createMockDb();
    mockGetPrepDb.mockResolvedValue(db);

    const res = await POST(
      makeRequest({
        category: "general",
        message: "Buy cheap stuff now!",
        website: "https://spam.example.com",
      })
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(insertedRows).toHaveLength(0);
    expect(executedSql).toHaveLength(0);
  });

  it("saves guest feedback with NULL user_id, unknown username, and CF-Connecting-IP", async () => {
    const { db, insertedRows } = createMockDb();
    mockGetPrepDb.mockResolvedValue(db);
    mockGetAuthenticatedPrepUser.mockResolvedValue(null);

    const res = await POST(
      makeRequest(
        {
          category: "bug",
          message: "Timer froze on mobile",
          page_url: "/prep/group-c/2024?lang=mr",
          user_id: "spoofed-user",
          username: "spoofed-name",
        },
        {
          "CF-Connecting-IP": "203.0.113.42",
        }
      )
    );

    expect(res.status).toBe(200);
    expect(insertedRows).toHaveLength(1);
    expect(insertedRows[0]?.slice(0, 7)).toEqual([
      "bug",
      "Timer froze on mobile",
      "/prep/group-c/2024?lang=mr",
      null,
      null,
      "unknown",
      "203.0.113.42",
    ]);
  });

  it("falls back to first X-Forwarded-For IP and resolves full_name from prep_user_profiles", async () => {
    const { db, insertedRows } = createMockDb({
      profileFullName: "Aarav Patil",
    });
    mockGetPrepDb.mockResolvedValue(db);
    mockGetAuthenticatedPrepUser.mockResolvedValue({
      id: "user-123",
      email: "aarav@example.com",
      fullName: "Fallback Name",
    });

    const res = await POST(
      makeRequest(
        {
          category: "question_error",
          message: "Option 2 and 3 look identical in Marathi.",
          page_url: "/prep/attempts/att-1",
          question_id: "q-99",
        },
        {
          "X-Forwarded-For": "198.51.100.7, 10.0.0.1",
        }
      )
    );

    expect(res.status).toBe(200);
    expect(insertedRows).toHaveLength(1);
    expect(insertedRows[0]?.slice(0, 7)).toEqual([
      "question_error",
      "Option 2 and 3 look identical in Marathi.",
      "/prep/attempts/att-1",
      "q-99",
      "user-123",
      "Aarav Patil",
      "198.51.100.7",
    ]);
  });

  it("falls back to email prefix when prep_user_profiles full_name is missing", async () => {
    const { db, insertedRows } = createMockDb({
      profileFullName: null,
    });
    mockGetPrepDb.mockResolvedValue(db);
    mockGetAuthenticatedPrepUser.mockResolvedValue({
      id: "user-456",
      email: "sneha.deshmukh@example.com",
      fullName: null,
    });

    const res = await POST(
      makeRequest({
        category: "feature",
        message: "Please add Rajyaseva 2023 paper.",
        page_url: "/prep",
      })
    );

    expect(res.status).toBe(200);
    expect(insertedRows[0]?.[4]).toBe("user-456");
    expect(insertedRows[0]?.[5]).toBe("sneha.deshmukh");
    expect(insertedRows[0]?.[6]).toBe("unknown");
  });

  it("rejects more than 3 submissions per IP within 10 minutes with 429", async () => {
    const { db, insertedRows } = createMockDb({ recentCount: 3 });
    mockGetPrepDb.mockResolvedValue(db);

    const res = await POST(
      makeRequest(
        {
          category: "general",
          message: "Fourth submission in 10 minutes.",
          page_url: "/",
        },
        { "CF-Connecting-IP": "203.0.113.99" }
      )
    );

    expect(res.status).toBe(429);
    expect(insertedRows).toHaveLength(0);
  });

  it("accepts issue_type='explanation' cleanly under question_error without changing DB category enum", async () => {
    const { db, insertedRows } = createMockDb();
    mockGetPrepDb.mockResolvedValue(db);

    const res = await POST(
      makeRequest({
        category: "question_error",
        issue_type: "explanation",
        message: "Year should be 1911 instead of 1912.",
        page_url: "/prep/attempts/att-1/result",
        question_id: "group_c-prelims-2021-q29",
      })
    );

    expect(res.status).toBe(200);
    expect(insertedRows).toHaveLength(1);
    expect(insertedRows[0]?.[0]).toBe("question_error");
    expect(insertedRows[0]?.[1]).toBe(
      "[Explanation Error] Year should be 1911 instead of 1912."
    );
    expect(insertedRows[0]?.[3]).toBe("group_c-prelims-2021-q29");
  });
});

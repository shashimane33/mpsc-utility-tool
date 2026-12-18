import fs from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

function loadE2eEnv(): Record<string, string> {
  const vars: Record<string, string> = {};
  const candidates = [".env", ".env.local", ".env.qa"];
  if (process.env.E2E_ENV_FILE) {
    candidates.push(process.env.E2E_ENV_FILE);
  }
  for (const filename of candidates) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      vars[key] = val;
    }
  }
  return vars;
}

const fileVars = loadE2eEnv();
const BASE_URL =
  process.env.E2E_BASE_URL ?? fileVars.E2E_BASE_URL ?? "https://qa.mpsc.ai";
const SKIP_WEBSERVER =
  (process.env.E2E_SKIP_WEBSERVER ?? fileVars.E2E_SKIP_WEBSERVER) === "1" ||
  !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(BASE_URL);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [
        ["github"],
        ["./e2e/reporters/skipReasonReporter.ts"],
        ["html", { open: "never" }],
      ]
    : [
        ["list"],
        ["./e2e/reporters/skipReasonReporter.ts"],
        ["html", { open: "never" }],
      ],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "on",
    video: process.env.CI ? "off" : "on",
  },
  projects: [
    {
      name: "mobile-standard",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: "mobile-narrow",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 360, height: 800 },
      },
    },
    {
      name: "desktop-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: SKIP_WEBSERVER
    ? undefined
    : {
        command: process.env.CI ? "npm run start" : "npm run dev",
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});

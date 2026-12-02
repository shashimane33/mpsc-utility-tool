import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const isRemoteProd =
  process.argv.includes("--prod") || process.argv.includes("--production");
const isRemoteQa = process.argv.includes("--qa");
const targetFlags = isRemoteProd
  ? "--remote --env production"
  : isRemoteQa
    ? "--remote --env qa"
    : "--local --env qa";

const sql = `
  SELECT id, exam_id, q_no, subject, has_image, image_url,
         marathi_json, english_json, correct_option, is_canceled
  FROM pyq_questions
  ORDER BY exam_id, q_no;
`.replace(/\s+/g, " ").trim();

const raw = execSync(`npx wrangler d1 execute DB ${targetFlags} --json --command "${sql}"`, {
  encoding: "utf8",
  maxBuffer: 50 * 1024 * 1024,
});

const parsed = JSON.parse(raw);
const rows = parsed?.[0]?.results ?? [];

if (rows.length === 0) {
  console.log("No rows found in pyq_questions.");
  process.exit(0);
}

const issues = [];

function checkAsset(imageUrl) {
  if (/^https?:\/\//i.test(imageUrl)) return true;
  const rel = imageUrl.replace(/^\/+/, "");
  return fs.existsSync(path.resolve(process.cwd(), "public", rel));
}

function checkLang(rawJson, field, row) {
  let obj;
  try {
    obj = JSON.parse(rawJson);
  } catch {
    issues.push(`[${row.exam_id} Q${row.q_no}] ${field}: invalid JSON`);
    return null;
  }
  if (typeof obj.question !== "string" || !obj.question.trim()) {
    issues.push(`[${row.exam_id} Q${row.q_no}] ${field}: missing question`);
  }
  if (!Array.isArray(obj.options) || obj.options.length === 0) {
    issues.push(`[${row.exam_id} Q${row.q_no}] ${field}: missing options`);
    return null;
  }
  if (obj.options.length === 1 && obj.options[0] === null) return 4;
  return obj.options.length;
}

for (const row of rows) {
  const mrCount = checkLang(row.marathi_json, "marathi_json", row);
  const enCount = checkLang(row.english_json, "english_json", row);
  const maxOpts = mrCount ?? enCount ?? 4;

  if (row.is_canceled !== 1) {
    if (
      row.correct_option === null ||
      !Number.isInteger(row.correct_option) ||
      row.correct_option < 1 ||
      row.correct_option > maxOpts
    ) {
      issues.push(
        `[${row.exam_id} Q${row.q_no}] correct_option=${row.correct_option} out of 1..${maxOpts}`
      );
    }
  }

  if (row.has_image === 1 && !row.image_url) {
    issues.push(`[${row.exam_id} Q${row.q_no}] has_image=1 but image_url is empty`);
  }
  if (row.image_url && !checkAsset(row.image_url)) {
    issues.push(`[${row.exam_id} Q${row.q_no}] missing public asset: ${row.image_url}`);
  }
}

if (issues.length > 0) {
  console.error(`Validation failed with ${issues.length} issue(s):`);
  for (const issue of issues.slice(0, 50)) console.error(" -", issue);
  process.exit(1);
}

console.log(`Validation passed: ${rows.length} question(s) verified cleanly.`);
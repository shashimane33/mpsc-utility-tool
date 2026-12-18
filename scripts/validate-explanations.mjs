import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const isRemoteProd =
  process.argv.includes("--prod") || process.argv.includes("--production");
const isRemoteQa = process.argv.includes("--qa");
const requireAll = process.argv.includes("--require-all");
const jsonReport = process.argv.includes("--json");

const targetFlags = isRemoteProd
  ? "--remote --env production"
  : isRemoteQa
    ? "--remote --env qa"
    : "--local --env qa";

const sql = `
  SELECT id, exam_id, q_no, subject, is_canceled,
         explanation_mar, explanation_en,
         explanation_image_url, explanation_image_alt
  FROM pyq_questions
  ORDER BY exam_id, q_no;
`
  .replace(/\s+/g, " ")
  .trim();

const raw = execSync(
  `npx wrangler d1 execute DB ${targetFlags} --json --command "${sql}"`,
  {
    encoding: "utf8",
    maxBuffer: 50 * 1024 * 1024,
  }
);

const parsed = JSON.parse(raw);
const rows = parsed?.[0]?.results ?? [];

if (rows.length === 0) {
  console.log("No rows found in pyq_questions.");
  process.exit(0);
}

const LATEX_LEAK_RE =
  /\\(?:sqrt|frac|times|div|cdot|alpha|beta|theta|leq|geq|neq|approx|infty|pi)\b|\$\$|\$[^$\n]+\$/;
const LITERAL_ESCAPED_NL_RE = /\\n/;
const HTML_TAG_RE = /<\/?(?:br|p|div|span|b|i|strong|em|ul|ol|li|table|tr|td|th)\b[^>]*>/i;
const MARKDOWN_TABLE_RE = /^\|.+\|\s*$/m;
const MARKDOWN_HEADING_RE = /^#{1,6}\s+/m;
const CODE_FENCE_RE = /```/;
const NOTE_EN_RE = /^Note:/m;
const NOTE_MAR_RE = /^टीप:/m;
const BULLET_OR_OL_RE = /^(?:-\s+|\d+\.\s+)/m;

const errors = [];
const warnings = [];
const byExam = new Map();
const samples = {
  formatted: [],
  diagram: [],
  disputeNote: [],
};

function getExamStats(examId) {
  if (!byExam.has(examId)) {
    byExam.set(examId, {
      total: 0,
      canceled: 0,
      withExplanation: 0,
      missingExplanation: 0,
      withDiagram: 0,
      withDisputeNote: 0,
      withLists: 0,
    });
  }
  return byExam.get(examId);
}

function checkAsset(imageUrl) {
  if (/^https?:\/\//i.test(imageUrl)) return { ok: true, kind: "remote" };
  const rel = imageUrl.replace(/^\/+/, "");
  const fullPath = path.resolve(process.cwd(), "public", rel);
  if (!fs.existsSync(fullPath)) {
    return { ok: false, reason: `missing public asset: ${imageUrl}` };
  }
  const stat = fs.statSync(fullPath);
  if (!stat.isFile() || stat.size === 0) {
    return { ok: false, reason: `empty or invalid public asset: ${imageUrl}` };
  }
  return { ok: true, kind: "local", bytes: stat.size };
}

function splitBlocks(text) {
  return text
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
}

function checkTextQuality(text, langLabel, qLabel) {
  if (LATEX_LEAK_RE.test(text)) {
    errors.push(`${qLabel} (${langLabel}): raw LaTeX leak detected`);
  }
  if (LITERAL_ESCAPED_NL_RE.test(text)) {
    errors.push(`${qLabel} (${langLabel}): literal "\\n" sequence detected`);
  }
  if (HTML_TAG_RE.test(text)) {
    errors.push(`${qLabel} (${langLabel}): raw HTML tag detected`);
  }
  if (MARKDOWN_TABLE_RE.test(text)) {
    errors.push(
      `${qLabel} (${langLabel}): markdown table detected (ExplanationCard does not parse tables)`
    );
  }
  if (MARKDOWN_HEADING_RE.test(text)) {
    warnings.push(
      `${qLabel} (${langLabel}): markdown heading (#) detected (ExplanationCard renders it as plain text)`
    );
  }
  if (CODE_FENCE_RE.test(text)) {
    warnings.push(`${qLabel} (${langLabel}): markdown code fence detected`);
  }

  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const matches = line.match(/\*\*/g);
    if (matches && matches.length % 2 !== 0) {
      errors.push(
        `${qLabel} (${langLabel}): unbalanced ** bold marker on line: ${line.slice(0, 80)}`
      );
      break;
    }
  }
}

for (const row of rows) {
  const stats = getExamStats(row.exam_id);
  stats.total += 1;

  if (row.is_canceled === 1) {
    stats.canceled += 1;
    continue;
  }

  const qLabel = `[${row.exam_id} Q${row.q_no} (${row.id})]`;
  const en = typeof row.explanation_en === "string" ? row.explanation_en.trim() : "";
  const mar = typeof row.explanation_mar === "string" ? row.explanation_mar.trim() : "";
  const imgUrl =
    typeof row.explanation_image_url === "string"
      ? row.explanation_image_url.trim()
      : "";
  const imgAlt =
    typeof row.explanation_image_alt === "string"
      ? row.explanation_image_alt.trim()
      : "";

  if (!en && !mar) {
    stats.missingExplanation += 1;
    if (requireAll) {
      errors.push(`${qLabel}: missing both explanation_en and explanation_mar`);
    }
    continue;
  }

  stats.withExplanation += 1;

  if (!en || !mar) {
    errors.push(
      `${qLabel}: incomplete bilingual explanation (en=${Boolean(en)}, mar=${Boolean(mar)})`
    );
  }

  if (en) checkTextQuality(en, "en", qLabel);
  if (mar) checkTextQuality(mar, "mar", qLabel);

  // Note: / टीप: placement & parity check
  const enBlocks = en ? splitBlocks(en) : [];
  const marBlocks = mar ? splitBlocks(mar) : [];
  const enHasTrailingNote =
    enBlocks.length > 0 && /^Note:/.test(enBlocks[enBlocks.length - 1]);
  const marHasTrailingNote =
    marBlocks.length > 0 && /^टीप:/.test(marBlocks[marBlocks.length - 1]);
  const enHasAnyNote = NOTE_EN_RE.test(en);
  const marHasAnyNote = NOTE_MAR_RE.test(mar);

  if (enHasAnyNote && !enHasTrailingNote) {
    errors.push(
      `${qLabel} (en): "Note:" found, but not as the final \\n\\n block (will not render in dispute strip)`
    );
  }
  if (marHasAnyNote && !marHasTrailingNote) {
    errors.push(
      `${qLabel} (mar): "टीप:" found, but not as the final \\n\\n block (will not render in dispute strip)`
    );
  }
  if (enHasTrailingNote !== marHasTrailingNote) {
    errors.push(
      `${qLabel}: dispute note parity mismatch (en=${enHasTrailingNote}, mar=${marHasTrailingNote})`
    );
  }
  if (enHasTrailingNote && marHasTrailingNote) {
    stats.withDisputeNote += 1;
    if (samples.disputeNote.length < 10) {
      samples.disputeNote.push({ id: row.id, exam_id: row.exam_id, q_no: row.q_no });
    }
  }

  // Lists / formatting tracking
  if (BULLET_OR_OL_RE.test(en) && BULLET_OR_OL_RE.test(mar)) {
    stats.withLists += 1;
    if (samples.formatted.length < 10 && !imgUrl && !enHasTrailingNote) {
      samples.formatted.push({ id: row.id, exam_id: row.exam_id, q_no: row.q_no });
    }
  }

  // Diagram asset check
  if (imgUrl) {
    stats.withDiagram += 1;
    const asset = checkAsset(imgUrl);
    if (!asset.ok) {
      errors.push(`${qLabel}: ${asset.reason}`);
    }
    if (!imgAlt) {
      errors.push(`${qLabel}: explanation_image_url set without explanation_image_alt`);
    }
    if (samples.diagram.length < 10) {
      samples.diagram.push({
        id: row.id,
        exam_id: row.exam_id,
        q_no: row.q_no,
        image_url: imgUrl,
      });
    }
  } else if (imgAlt) {
    warnings.push(`${qLabel}: explanation_image_alt set while explanation_image_url is empty`);
  }
}

if (jsonReport) {
  console.log(
    JSON.stringify(
      {
        totalRows: rows.length,
        exams: Object.fromEntries(byExam.entries()),
        samples,
        errors,
        warnings,
      },
      null,
      2
    )
  );
  process.exit(errors.length > 0 ? 1 : 0);
}

console.log(`Explanation Audit (${isRemoteProd ? "production" : isRemoteQa ? "qa" : "local"}):`);
for (const [examId, s] of [...byExam.entries()].sort()) {
  console.log(
    `  - ${examId}: total=${s.total}, canceled=${s.canceled}, explained=${s.withExplanation}, missing=${s.missingExplanation}, lists=${s.withLists}, diagrams=${s.withDiagram}, disputeNotes=${s.withDisputeNote}`
  );
}

console.log("\nSample IDs per type:");
console.log("  - formatted (lists + bold):", samples.formatted.slice(0, 5));
console.log("  - diagram:", samples.diagram.slice(0, 5));
console.log("  - disputeNote (Note:/टीप:):", samples.disputeNote.slice(0, 5));

if (warnings.length > 0) {
  console.warn(`\nWarnings (${warnings.length}):`);
  for (const w of warnings.slice(0, 30)) console.warn("  !", w);
}

if (errors.length > 0) {
  console.error(`\nValidation FAILED with ${errors.length} error(s):`);
  for (const e of errors.slice(0, 50)) console.error("  x", e);
  process.exit(1);
}

console.log("\nExplanation validation PASSED cleanly.");

import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".json", ".yml", ".yaml", ".xml", ".rels", ".html", ".conf"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  const base = path.basename(norm);
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || base === "package-lock.json" || base === "last-scan.json") return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  const hashComment = ext === ".py" || ext === ".yml" || ext === ".yaml" || ext === ".conf";
  if (!hashComment) src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (hashComment ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/wallet.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const full = lines.join("\n");
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/if\s*\([^)]*(?:balance|credits)\s*>=?\s*[^)]+\)/.test(code) && /update|set\s+balance/i.test(lines.slice(i, i + 3).join(" ")) && !/WHERE.*balance\s*>=|FOR\s+UPDATE/i.test(full)) {
      push("BILLING_NON_ATOMIC_DOUBLE_SPEND", "CRITICAL", i, 0,
        "Read-then-check balance update without atomic SQL WHERE balance >= cost allows concurrent double-spends.",
        "Execute a single atomic UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1.");
    }
    if (/(?:debit|charge|transfer)[A-Za-z]*\s*\([^)]*req\.body\.(?:amount|credits|qty)/.test(code) && !/amount\s*<=\s*0|amount\s*>\s*0/.test(full)) {
      push("BILLING_MISSING_POSITIVE_AMOUNT_GUARD", "CRITICAL", i, 0,
        "Debiting user-supplied amount without enforcing amount > 0 lets negative values credit the account.",
        "Validate Number.isSafeInteger(amount) && amount > 0.");
    }
    if (/(?:amount|price|balance|subtotal)\s*\*\s*0?\.\d+|(?:amount|price|balance)\s*\*\s*1\.\d+/.test(code)) {
      push("BILLING_FLOAT_MONEY_ARITHMETIC", "HIGH", i, 0,
        "IEEE-754 floating-point multiplication introduces cent-level billing rounding errors.",
        "Use integer minor units with integer/basis-point rounding.");
    }
    if (/(?:chargeCustomer|createRefund|debitCredits)\s*\(/.test(code) && !/idempotencyKey|idempotency_key/i.test(full)) {
      push("BILLING_CHARGE_MISSING_IDEMPOTENCY", "HIGH", i, 0,
        "Billing charge/refund mutation omits an idempotencyKey, risking duplicate charges on network retries.",
        "Require and persist a unique idempotencyKey per billing mutation.");
    }
    if (/(?:renew|expires|billingCycle|trialEnd).*(?:86400000|86_400_000)/.test(code)) {
      push("BILLING_FIXED_86400000_CYCLE_MATH", "LOW", i, 0,
        "Computing subscription cycles via + 30 * 86400000 drifts across 28/31-day months and DST.",
        "Use calendar-aware UTC month/date arithmetic.");
    }
  }
  return findings;
}

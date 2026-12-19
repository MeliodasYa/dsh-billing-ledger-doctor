function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "currency=USD minorFactor=100" } = {}) {
  const kv = parseKv(input);
  const currency = String(kv.currency || "USD").toUpperCase();
  const minorFactor = Number(kv.minorFactor || 100);
  if (!/^[A-Z]{3}$/.test(currency) || ![1, 100, 1000].includes(minorFactor)) {
    return { ok: false, error: "currency must be 3-letter ISO code and minorFactor must be 1, 100, or 1000." };
  }
  const lines = [
    "export const LEDGER_UNIT = " + JSON.stringify({ currency, minorFactor }) + ";",
    "",
    "export function createAtomicLedger(initialBalances = {}) {",
    "  const balances = new Map(Object.entries(initialBalances));",
    "  const applied = new Map();",
    "  return {",
    "    debit(accountId, minorUnits, idempotencyKey) {",
    "      if (!idempotencyKey) throw new Error(\"idempotencyKey required\");",
    "      if (!Number.isSafeInteger(minorUnits) || minorUnits <= 0) throw new Error(\"minorUnits must be positive integer\");",
    "      if (applied.has(idempotencyKey)) return { ok: true, idempotent: true, balance: applied.get(idempotencyKey) };",
    "      const cur = Number(balances.get(accountId) || 0);",
    "      if (cur < minorUnits) return { ok: false, reason: \"insufficient-funds\", balance: cur };",
    "      const next = cur - minorUnits;",
    "      balances.set(accountId, next); applied.set(idempotencyKey, next);",
    "      return { ok: true, idempotent: false, balance: next };",
    "    },",
    "  };",
    "}",
  ];
  return { ok: true, currency, minorFactor, code: lines.join("\n") + "\n" };
}

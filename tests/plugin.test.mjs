import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 billing ledger flaws", () => {
  const dirty = [
    "if (wallet.balance >= cost) await db.update(wallet);",
    "await debitCredits(req.body.amount);",
    "const total = price * 1.07;",
    "const trialEnd = Date.now() + 30 * 86400000;",
  ].join("\n");
  const rules = new Set(scanText(dirty, "wallet.ts").map((f) => f.ruleId));
  assert.equal(rules.size, 5);
  assert.equal(scanText("if (amount > 0) charge({ idempotencyKey });\n", "ok.ts").length, 0);
});

test("generator blocks negative debits and deduplicates idempotency keys", async () => {
  assert.equal(generate({ input: "minorFactor=7" }).ok, false);
  const res = generate({ input: "currency=USD minorFactor=100" });
  assert.equal(res.ok, true);
  const mod = await import("data:text/javascript;base64," + Buffer.from(res.code).toString("base64"));
  const ledger = mod.createAtomicLedger({ u1: 500 });
  assert.throws(() => ledger.debit("u1", -100, "k0"));
  assert.equal(ledger.debit("u1", 300, "k1").balance, 200);
  assert.equal(ledger.debit("u1", 300, "k1").idempotent, true);
  assert.equal(ledger.debit("u1", 300, "k2").ok, false);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({
    inject: (deps, fn) => {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
      if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  let status = 0;
  const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-billing-ledger-doctor/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-billing-ledger-doctor/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200);
  assert.equal(tools.size, 2);
});

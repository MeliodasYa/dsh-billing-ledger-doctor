# dsh-billing-ledger-doctor

Zero-token SaaS credit & billing ledger auditor: flags float arithmetic on monetary/credit balances, non-atomic read-then-update balance decrements (double-spend race), missing positive amount > 0 guards (negative refund exploit), missing idempotencyKey on charges, and naive 86400000 subscription cycle math.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `billing_ledger_doctor_scan`: Scan billing/wallet JS/TS/Python code for float money math, non-atomic double-spend debits, missing amount > 0 checks, missing idempotencyKey, and 86400000 cycle math.
- `billing_ledger_doctor_generate_ledger`: Generate zero-dep integer minor-unit atomic debit & idempotent ledger helper from 'currency=USD minorFactor=100'.

## Develop

```bash
npm run check
```

## License

MIT

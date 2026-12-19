/**
 * dsh-billing-ledger-doctor — Browser UI (Apple HIG Billing Ledger Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-billing-ledger-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-billing-ledger-doctor-panel";
    const SIDE_ID = "dsh-billing-ledger-doctor-side";
    const API_BASE = "/dsh-billing-ledger-doctor/api";
    const STYLE_ID = "dsh-billing-ledger-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Billing Ledger",
        "subtitle": "Float Money · Double-Spend Race · Negative Amount · No Idempotency · 86400000 Math",
        "auditTab": "Billing Risks",
        "guardTab": "Atomic Ledger Gen",
        "hits": "Billing Risks",
        "scanBtn": "Audit Billing Code",
        "genBtn": "Generate Ledger",
        "noScan": "Click Audit Billing Code to stop concurrent double-spends and negative-amount exploits.",
        "cleanMsg": "Billing ledgers use integer minor units, atomic balance guards, and idempotency keys."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Billing Ledger 计费防双花诊断",
        "subtitle": "浮点算账 · 并发双花竞态 · 负金额漏洞 · 扣费缺幂等 · 86400000 周期误差",
        "auditTab": "账本漏洞",
        "guardTab": "原子账本生成",
        "hits": "计费风险",
        "scanBtn": "审计计费代码",
        "genBtn": "生成原子扣款账本",
        "noScan": "点击「审计计费代码」，堵住并发连点超支双花与传负数把扣款变充值的漏洞。",
        "cleanMsg": "整数最小货币单位、条件原子扣减、正数校验与幂等键均已完备！"
      }
    };

    const CSS = `
.bl-root { --bl-bg:#f5f5f7; --bl-surface:#ffffff; --bl-glass:rgba(255,255,255,0.78); --bl-fill:rgba(118,118,128,0.12); --bl-border:rgba(60,60,67,0.12); --bl-text:#1d1d1f; --bl-text-2:rgba(29,29,31,0.68); --bl-blue:#0071e3; --bl-green:#248a3d; --bl-red:#d70015; --bl-red-tint:rgba(255,59,48,0.14); --bl-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --bl-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--bl-font); color:var(--bl-text); background:var(--bl-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .bl-root,[data-theme="dark"] .bl-root,[data-color-mode="dark"] .bl-root { --bl-bg:#000000; --bl-surface:#1c1c1e; --bl-glass:rgba(28,28,30,0.78); --bl-fill:rgba(118,118,128,0.24); --bl-border:rgba(255,255,255,0.12); --bl-text:#f5f5f7; --bl-text-2:rgba(245,245,247,0.70); --bl-blue:#0a84ff; --bl-green:#30d158; --bl-red:#ff453a; --bl-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .bl-root { --bl-bg:#000000; --bl-surface:#1c1c1e; --bl-glass:rgba(28,28,30,0.78); --bl-fill:rgba(118,118,128,0.24); --bl-border:rgba(255,255,255,0.12); --bl-text:#f5f5f7; --bl-text-2:rgba(245,245,247,0.70); --bl-blue:#0a84ff; --bl-green:#30d158; --bl-red:#ff453a; --bl-red-tint:rgba(255,69,58,0.18); } }
.bl-num { font-variant-numeric:tabular-nums; }
.bl-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--bl-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--bl-border); flex-wrap:wrap; }
.bl-seg { display:inline-flex; padding:2px; gap:2px; background:var(--bl-fill); border-radius:10px; }
.bl-seg button { border:0; background:transparent; color:var(--bl-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.bl-seg button[aria-selected="true"] { background:var(--bl-surface); color:var(--bl-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.bl-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--bl-fill); color:var(--bl-text); }
.bl-btn-primary { background:var(--bl-blue); color:#fff; }
.bl-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.bl-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.bl-card { background:var(--bl-surface); border:1px solid var(--bl-border); border-radius:14px; padding:13px 15px; }
.bl-kpi-label { font-size:11px; color:var(--bl-text-2); font-weight:500; }
.bl-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.bl-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--bl-border); background:var(--bl-fill); cursor:pointer; }
.bl-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.bl-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--bl-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--bl-text); font-family:var(--bl-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M5 4L19 4L19 20L5 20L5 4M9 9L15 9M9 13L15 13M9 17L13 17" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "bl-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("currency=USD minorFactor=100");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "bl-root" },
        h("div", { className: "bl-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--bl-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "bl-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "bl-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "bl-btn bl-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "bl-body" },
          h("div", { className: "bl-bento bl-num" },
            h("div", { className: "bl-card" }, h("div", { className: "bl-kpi-label" }, t.filesScanned), h("div", { className: "bl-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "bl-card" }, h("div", { className: "bl-kpi-label" }, t.hits), h("div", { className: "bl-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--bl-red)" : "var(--bl-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "bl-card" }, h("div", { className: "bl-kpi-label" }, t.critical), h("div", { className: "bl-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--bl-red)" : "var(--bl-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "bl-card" }, h("div", { className: "bl-kpi-label" }, t.liveAlerts), h("div", { className: "bl-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "bl-card", style: { color: "var(--bl-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "bl-card", style: { color: "var(--bl-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "bl-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--bl-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "bl-badge", style: { background: "var(--bl-red-tint)", color: "var(--bl-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--bl-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--bl-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "bl-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "bl-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "bl-btn bl-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--bl-mono)", fontSize: 11.5, background: "var(--bl-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "bl-pill bl-num", onClick, title: "Open Billing Ledger" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `LEDGER · ${c} risks` : "LEDGER · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 196, label: () => "Billing Ledger" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Billing Ledger",
          guide: [{ id: "blguide", order: 186, title: () => "Billing Ledger", description: () => "SaaS Credit Ledger, Double-Spend & Rounding Auditor" }],
        }), "dsh-billing-ledger-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-billing-ledger-doctor-hdr", order: 168 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});

const test = require("node:test"), a = require("node:assert");
const { lerKev, lerHibp, juntar, paraTodos, maior, escolhe } = require("./mundo.js");
test("versões", () => { a.ok(maior("10.0.0", "9.9.9") > 0); a.equal(maior("1.2", "1.2.0"), 0); a.ok(maior("0.8.3", "0.8.10") < 0); });
test("a correção é a que resolve todas", () => {
  const p = { n: "x", v: "6.1.0", o: ["S"] }, v = (s, ...f) => ({ database_specific: { severity: s }, affected: [{ package: { name: "x" }, ranges: [{ events: f.map(fixed => ({ fixed })) }] }] });
  let r = juntar(p, [v("LOW", "5.9.0", "6.2.0"), v("HIGH", "8.0.1")]); a.equal(r.corrige, "8.0.1"); a.equal(r.nivel, 3); a.equal(r.quantas, 2);
  r = juntar(p, [v("LOW", "6.2.0"), v("HIGH")]); a.equal(r.corrige, null);
});
test("KEV e HIBP", () => {
  const k = lerKev({ vulnerabilities: [{ cveID: "A", vendorProject: "Google", product: "Chromium V8", dateAdded: "2026-01-01", cwes: ["CWE-416"], knownRansomwareCampaignUse: "Known" }, { cveID: "B", vendorProject: "Acme", product: "Router", dateAdded: "2026-02-01" }] });
  a.equal(k[0].id, "B"); a.equal(k[0].nosso, false); a.equal(k[1].nosso, true); a.equal(k[1].resgate, true);
  const h = lerHibp([{ Name: "X", Title: "Loja", Domain: "loja.pt", PwnCount: 5, AddedDate: "2026-12-01T00:00:00Z", DataClasses: ["Email addresses", "Passwords", "Coisa"], IsVerified: true }, { Name: "S", Title: "S", Domain: "s.com", AddedDate: "2026-12-02", IsVerified: true, IsSensitive: true }]);
  a.equal(h.length, 1); a.deepEqual(h[0].dados, ["palavras-passe", "emails"]); a.equal(h[0].portugal, true);
});
test("as nossas não caem da lista", () => { const l = [..."abcdefgh"].map((c, i) => ({ id: c, dia: `2026-12-${20 - i}`, nosso: c === "h" })); a.ok(escolhe(l, 4, Date.parse("2026-12-21")).some(x => x.id === "h")); });
test("o público não vê as nossas falhas", () => { const p = paraTodos({ falhas: [], fugas: [], nossas: [{ n: "x" }], sabidos: ["o:x"] }); a.equal("nossas" in p, false); a.equal("sabidos" in p, false); });

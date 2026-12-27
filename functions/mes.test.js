const t = require("node:test"), a = require("node:assert/strict"), { juntar, mesDe, anterior } = require("./mes.js");
const s = { id: "x.pt", host: "x.pt", nome: "X", cliente: true }, T = Date.parse("2026-12-31T23:55:00Z");
t("mês em Lisboa e mês anterior", () => { a.equal(mesDe(T), "2026-12"); a.equal(mesDe(T + 6e5), "2027-01"); a.equal(anterior("2027-01"), "2026-12"); a.equal(anterior("2026-11"), "2026-10"); });
t("conta verificações, médias e falhas com princípio e fim", () => {
  let m, i = Date.parse("2026-12-10T10:00:00Z"); const v = (d) => { m = juntar(m, [{ s, d: { visto: i, ...d } }], i); i += 6e5; };
  v({ hist: [200], cert: 40, dmarc: false }); v({ hist: [200, 400] }); v({ hist: [-1], problema: "baixo" }); v({ hist: [-1], problema: "baixo", avisado: "baixo", desde: i }); v({ hist: [300] });
  const x = m.sites["x.pt"]; a.equal(x.n, 5); a.equal(x.ok, 3); a.equal(x.ms / x.nms, 300); a.deepEqual(x.dias, { 10: [5, 3] }); a.equal(x.falhas.length, 1); a.equal(x.falhas[0].ate - x.falhas[0].de, 6e5); a.equal(x.cert, 40); a.equal(x.dmarc, false);
});
t("uma verificação que não chegou a acontecer não conta", () => { const m = juntar(null, [{ s, d: { visto: T - 36e5, hist: [1] } }], T); a.deepEqual(m.sites, {}); });

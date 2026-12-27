const t = require("node:test"), a = require("node:assert/strict"), { seguir, pecas, resumo } = require("./tempos.js"), v = require("./vigia.js"), { epss } = require("./mundo.js"), aviso = require("./aviso.js");
const M = 6e4, s = { id: "x", nome: "Site X" }, h = { id: "c", nome: "Cliente" }, L = (d, k = s) => [{ s: k, d }];
t("mede desde a última vez que estava bem até ao aviso e até voltar", () => {
  let e = seguir(null, L({ visto: 100 * M }), 100 * M); e = seguir(e, L({ visto: 112 * M, problema: "baixo", avisado: "baixo", desde: 112 * M }), 110 * M);
  a.deepEqual([resumo(e, 112 * M, true).abertos, resumo(e, 112 * M, true).dar], [1, 12 * M]);
  e = seguir(e, L({ visto: 140 * M }), 140 * M); const r = resumo(e, 141 * M, true); a.deepEqual([r.n, r.abertos, r.dar, r.resolver], [1, 0, 12 * M, 28 * M]);
});
t("um problema que já existia não inventa o tempo de deteção", () => { const e = seguir(null, L({ visto: 50 * M, problema: "dominio", avisado: "dominio", desde: 10 * M }), 50 * M); const r = resumo(e, 50 * M, false); a.equal(r.dar, null); a.equal(r.abertos, 1); });
t("clientes não contam no que é público, e o que não foi verificado não mexe", () => {
  let e = seguir(null, L({ visto: 9 * M }, h), 9 * M, () => true); e = seguir(e, L({ visto: 20 * M, problema: "baixo", avisado: "baixo", desde: 20 * M }, h), 20 * M, () => true);
  a.equal(resumo(e, 21 * M, true).abertos, 0); a.equal(resumo(e, 21 * M, false).abertos, 1); e = seguir(e, L({ visto: 20 * M }, h), 40 * M, () => true); a.equal(resumo(e, 41 * M, false).abertos, 1);
});
t("peças: conta de quando soubemos até desaparecer", () => { let e = pecas(seguir(null, [], M), [{ n: "p", v: "1" }], 10 * M); e = pecas(e, [{ n: "p", v: "1" }], 20 * M); e = pecas(e, [], 70 * M); a.equal(resumo(e, 71 * M, false).corrigir, 60 * M); a.equal(resumo(e, 71 * M, true).corrigir, undefined); });
const site = v.SITES[0], mau = { abrir: async () => ({ estado: 503, html: "" }), cert: async () => 90, whois: async () => null, dmarc: async () => null }, bom = { ...mau, abrir: async () => ({ estado: 200, html: site.marca }) };
t("à primeira falha insiste logo e avisa na mesma volta, com uma só barra no gráfico", async () => {
  let n = 0; const r = await v.insistir((s, d) => { n++; return v.verificar(s, d, mau); }, site, { hist: [5] }, async () => {}); a.equal(n, 3); a.equal(r.avisos.length, 1); a.match(r.avisos[0], /não abre/); a.deepEqual(r.depois.hist, [5, -1]);
  n = 0; const q = await v.insistir((s, d) => { n++; return v.verificar(s, d, n === 1 ? mau : bom); }, site, { hist: [5] }, async () => {}); a.equal(n, 2); a.equal(q.avisos.length, 0); a.equal(q.depois.problema, null); a.equal(q.depois.hist.length, 2);
  n = 0; await v.insistir((s, d) => { n++; return v.verificar(s, d, mau); }, site, { falhas: 4, avisado: "baixo", hist: [] }, async () => {}); a.equal(n, 1);
});
t("EPSS: junta a probabilidade e, se a fonte falhar, fica a anterior", async () => {
  const d = () => ({ falhas: [{ id: "CVE-1-1" }], nossas: [{ n: "p", cves: ["CVE-2-2", "CVE-3-3"] }] }), ok = async () => ({ data: [{ cve: "CVE-1-1", epss: "0.807" }, { cve: "CVE-2-2", epss: "0.01" }, { cve: "CVE-3-3", epss: "0.2" }] });
  const x = await epss(d(), {}, ok); a.equal(x.falhas[0].epss, .807); a.equal(x.nossas[0].epss, .2); const y = await epss(d(), x, async () => { throw new Error("x"); }); a.equal(y.falhas[0].epss, .807);
});
t("sinal de vida: bem, com problemas e parado", () => {
  const i = [{ nome: "A", ok: true }, { nome: "B", ok: true }], g = { agora: 100 * M, itens: i }; const b = aviso.vida(g, 105 * M); a.match(b.text, /Os 2 serviços estão bem/); a.equal(b.disable_notification, true);
  a.match(aviso.vida({ ...g, itens: [i[0], { nome: "B", ok: false, problema: "baixo" }] }, 105 * M).text, /B: não abre/); const p = aviso.vida(g, 200 * M); a.match(p.text, /parou/); a.equal(p.disable_notification, false); a.match(aviso.vida(null, M).text, /parou/);
});

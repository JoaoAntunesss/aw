const test = require("node:test"), a = require("node:assert");
const { verificar, lerWhois, hostsDeScripts, resumo } = require("./vigia.js");
const s = { host: "exemplo.pt", nome: "Exemplo", marca: "Inês Digital" };
const bom = "<title>Inês Digital</title><script src='https://cdn.a.com/x.js'></script>";
const f = (o = {}) => ({ abrir: async () => ({ estado: 200, html: bom }), existe: async () => "sim", cert: async () => 60, whois: async () => ({ registado: true, dias: 200 }), ...o });
const cai = async () => { throw new Error("x"); };
test("site bom: calado", async () => { const r = await verificar(s, {}, f()); a.deepEqual(r.avisos, []); a.equal(r.depois.falhas, 0); });
test("falha só avisa à segunda, uma vez, e avisa quando volta", async () => {
  let r = await verificar(s, {}, f({ abrir: cai })); a.equal(r.avisos.length, 0);
  r = await verificar(s, r.depois, f({ abrir: cai })); a.equal(r.avisos.length, 1); a.match(r.avisos[0], /não abre/);
  r = await verificar(s, r.depois, f({ abrir: cai })); a.equal(r.avisos.length, 0);
  r = await verificar(s, r.depois, f()); a.match(r.avisos[0], /voltou/);
  r = await verificar(s, r.depois, f()); a.equal(r.avisos.length, 0);
});
test("domínio desaparecido", async () => { const r = await verificar(s, { falhas: 1 }, f({ abrir: cai, existe: async () => "nao" })); a.match(r.avisos[0], /não existe/); });
test("erro 500 conta como em baixo", async () => { const r = await verificar(s, { falhas: 1 }, f({ abrir: async () => ({ estado: 500, html: "" }) })); a.match(r.avisos[0], /erro 500/); });
test("página trocada avisa logo", async () => {
  let r = await verificar(s, {}, f({ abrir: async () => ({ estado: 200, html: bom + "<h1>SITE APREENDIDO</h1>" }) })); a.match(r.avisos[0], /trocada/);
  r = await verificar(s, {}, f({ abrir: async () => ({ estado: 200, html: "<h1>olá</h1>" }) })); a.match(r.avisos[0], /trocada/);
});
test("código novo de fora", async () => { const r = await verificar(s, { scripts: ["cdn.a.com"] }, f({ abrir: async () => ({ estado: 200, html: bom + '<script async src="//mau.ru/a.js">' }) })); a.match(r.avisos[0], /mau\.ru/); });
test("certificado e domínio a acabar avisam uma vez", async () => {
  const g = f({ cert: async () => 5, whois: async () => ({ registado: true, dias: 12 }) });
  let r = await verificar(s, {}, g); a.equal(r.avisos.length, 2);
  r = await verificar(s, { ...r.depois, diario: 0 }, g); a.equal(r.avisos.length, 0);
});
test("whois", () => { a.equal(lerWhois("x.pt - No Match").registado, false); a.ok(lerWhois("Expiration Date: 13/11/2099 21:50:37").dias > 1000); a.equal(lerWhois(""), null); });
test("scripts e resumo", () => { a.deepEqual(hostsDeScripts(bom), ["cdn.a.com"]); a.match(resumo([{ s, d: {} }]), /1 de 1/); });

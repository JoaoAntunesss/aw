const test = require("node:test"), a = require("node:assert"), fs = require("node:fs"), d = require("./descobre.js"), v = require("./vigia.js");
const raiz = __dirname + "/../", L = d.transferencias(fs.readFileSync(raiz + "descarregar/index.html", "utf8")), sitemap = fs.readFileSync(raiz + "sitemap.xml", "utf8");
const abrir = async (u) => ({ estado: 200, html: `<title>${u.includes("nova") ? "App Nova: faz coisas" : "Salão Bela &amp; Cia | Porto"}</title>` });
const novaL = { ...L, nova: ["App Nova", "nova-app", "https://github.com/JoaoAntunesss/nova/releases/latest/download/nova.apk"], ma: ["Má", "x", "https://outro.com/x.apk"] };
const F = { L: novaL, sitemap: sitemap.replace("</urlset>", "<url><loc>https://awdigital.pt/nova/</loc></url></urlset>"), pedidos: [{ dominio: { nome: "https://www.SalaoBela.pt/" } }, { dominio: { nome: "beautystudio.pt" } }, { dominio: { nome: "127.0.0.1" } }, {}] };
test("o que já temos no site está todo vigiado", () => { a.ok(L); a.deepEqual(d.apps(L, v.APPS), []); a.deepEqual(d.paginas(sitemap, L, v.SITES), []); });
test("app, página e cliente novos entram sozinhos, uma vez", async () => {
  const r = await d.atualizar({}, F, v, { abrir, agora: 1 });
  a.deepEqual(r.novos.map(x => [x.id, x.nome, !!x.cliente]), [["awdigital.pt/nova", "App Nova", false], ["salaobela.pt", "Salão Bela & Cia", true], ["app-nova", "App Nova", false]]);
  a.equal((await d.atualizar(r.lista, F, v, { abrir, agora: 2 })).novos.length, 0);
});
test("site que ainda não abre não entra", async () => { const r = await d.atualizar({}, F, v, { abrir: async () => { throw Error("x"); } }); a.deepEqual(r.novos.map(x => x.id), ["app-nova"]); });
test("origem em baixo não tira nada; sair da origem só tira passado um dia", async () => {
  const r = (await d.atualizar({}, F, v, { abrir, agora: 1 })).lista;
  a.deepEqual((await d.atualizar(r, { L: null }, v, { abrir, agora: 2 })).lista, r);
  const s = { L, sitemap, pedidos: [] }, um = (await d.atualizar(r, s, v, { abrir, agora: 5 })).lista;
  a.equal(um.sites.length, 2); a.equal((await d.atualizar(um, s, v, { abrir, agora: 5 + 864e5 })).lista.sites.length, 0);
  a.equal((await d.atualizar(um, F, v, { abrir, agora: 9 })).lista.sites[0].falta, undefined);
});

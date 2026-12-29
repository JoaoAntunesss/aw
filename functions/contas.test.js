const test = require("node:test"), a = require("node:assert"), c = require("./contas.js");
function falso() {
  const us = new Map(), db = new Map(), G = []; let n = 0, agora = 1000;
  const f = { agora: () => ++agora, us, db, G, antes: null,
    auth: () => ({
      async getUserByEmail(e) { const u = [...us.values()].find(x => x.email === e); if (!u) throw Object.assign(new Error(), { code: "auth/user-not-found" }); return u; },
      async createUser(o) { if ([...us.values()].some(x => x.email === o.email)) throw Object.assign(new Error(), { code: "auth/email-already-exists" }); const u = { uid: "u" + ++n, metadata: { creationTime: new Date(n * 1e3).toUTCString() }, ...o }; us.set(u.uid, u); return u; },
      async updateUser(id, o) { Object.assign(us.get(id), o); }, async listUsers() { return { users: [...us.values()] }; } }),
    ref: (id) => ({ async get() { return { val: () => db.get(id) || null }; }, async transaction(fn) { if (f.antes) { f.antes(id); f.antes = null; } const r = fn(db.get(id) || null); if (r === undefined) return { committed: false }; db.set(id, r); return { committed: true }; } }),
    gratis: { async ler() { return G; }, async juntar(e) { G.push(e); } } };
  return f;
}
const L = { nome: "Casa", server: "exemplo.tv:8080/", user: "ana", pass: "x1" };
test("só contas awdigital.pt", () => {
  a.equal(c.utilizador(" User1 "), "user1@awdigital.pt"); a.equal(c.utilizador("user1@awdigital.pt"), "user1@awdigital.pt");
  for (const m of ["ana@gmail.com", "", "a b", "x@awdigital.pt@gmail.com", "á", "a@evil.pt@awdigital.pt"]) a.throws(() => c.utilizador(m), c.Erro);
});
test("palavras-passe curtas são recusadas", () => { a.throws(() => c.palavra("user1")); a.throws(() => c.palavra(123456)); a.equal(c.palavra("204060"), "204060"); });
test("a cifra é a mesma da app", async () => {
  const w = globalThis.crypto.subtle, te = new TextEncoder(), b = await w.importKey("raw", te.encode("abc|AntunesPlayer.sync.v1"), "PBKDF2", false, ["deriveKey"]);
  const k = await w.deriveKey({ name: "PBKDF2", salt: te.encode("AntunesPlayer-salt-v1"), iterations: 120000, hash: "SHA-256" }, b, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const [iv, ct] = c.fechar({ a: "ção" }, c.chave("abc")).split(".").map(x => Buffer.from(x, "base64"));
  a.deepEqual(JSON.parse(new TextDecoder().decode(await w.decrypt({ name: "AES-GCM", iv }, k, ct))), { a: "ção" });
  const i2 = new Uint8Array(12), e = Buffer.from(await w.encrypt({ name: "AES-GCM", iv: i2 }, k, te.encode('{"b":1}')));
  a.deepEqual(c.abrir(Buffer.from(i2).toString("base64") + "." + e.toString("base64"), c.chave("abc")), { b: 1 });
});
test("criar, ver, trocar e tirar a lista sem mostrar a palavra-passe", async () => {
  const f = falso(), g = c.gestor(f);
  await g.criar({ utilizador: "user1", palavra: "204060", gratis: true, lista: L });
  a.deepEqual(f.G, ["user1@awdigital.pt"]); await a.rejects(g.criar({ utilizador: "user1", palavra: "204060" }), /Já existe/);
  const l = (await g.listas({ utilizador: "user1" })).listas; a.equal(l[0].server, "http://exemplo.tv:8080"); a.ok(!JSON.stringify(l).includes("x1"));
  await g.guardar({ utilizador: "user1", id: l[0].id, lista: { ...L, pass: "", nome: "Sala" } });
  let s = c.abrir(f.db.get("u1").d, c.chave("u1")).sources[0]; a.equal(s.pass, "x1"); a.equal(s.name, "Sala"); a.equal(s.id, l[0].id);
  await a.rejects(g.guardar({ utilizador: "user1", id: l[0].id, lista: { ...L, pass: "", server: "outro.tv" } }), /palavra-passe da lista/);
  a.equal((await g.tirar({ utilizador: "user1", id: l[0].id })).listas.length, 0);
  a.ok(!JSON.stringify(await g.listar()).includes("204060"));
});
test("favoritos ficam, mesmo que a box grave ao mesmo tempo", async () => {
  const f = falso(), g = c.gestor(f); await g.criar({ utilizador: "ana", palavra: "204060", lista: L });
  f.antes = (id) => f.db.set(id, { d: c.fechar({ sources: [], favs: ["RTP 1"], watch: { x: 1 } }, c.chave(id)), t: 9000, dev: "box" });
  await g.guardar({ utilizador: "ana", lista: L });
  const v = f.db.get("u1"), d = c.abrir(v.d, c.chave("u1")); a.deepEqual(d.favs, ["RTP 1"]); a.deepEqual(d.watch, { x: 1 }); a.equal(d.sources.length, 1); a.ok(v.t > 9000);
});
test("palavra-passe nova só em contas que existem", async () => { const g = c.gestor(falso()); await a.rejects(g.senha({ utilizador: "zz", palavra: "204060" }), /não existe/); });
test("nas outras apps cria a conta sem tocar em listas", async () => {
  const feitas = [], gratis = [];
  const g = c.gestor({ agora: () => 1, auth: () => ({ createUser: async (u) => { feitas.push(u); return { uid: "x" }; } }), gratis: { ler: async () => [], juntar: async (e) => gratis.push(e) } });
  a.deepEqual(await g.criar({ utilizador: "Ana", palavra: "segredo1", gratis: true, lista: { tipo: "m3u", url: "http://x.pt/l" } }), { email: "ana@awdigital.pt" });
  a.equal(feitas[0].emailVerified, true); a.deepEqual(gratis, ["ana@awdigital.pt"]);
  a.deepEqual(c.ACOES_APP, ["listar", "criar", "senha"]);
});
test("mudar o servidor ou o login leva os favoritos atrás", async () => {
  const f = falso(), g = c.gestor(f), V = { type: "xtream", server: "http://exemplo.tv:8080", user: L.user, pass: "x1" }, A = [{ name: "RTP 1 HD", stream_id: 5 }, { name: "SIC", stream_id: 6 }, { name: "Só antigo", stream_id: 7 }], F = [{ name: "Filme", stream_id: 9, container_extension: "mkv" }];
  await g.criar({ utilizador: "ana", palavra: "204060", lista: L }); const id = (await g.listas({ utilizador: "ana" })).listas[0].id;
  const k = [...A.map(x => c.codigoCanal(V, "live", x)), c.codigoCanal(V, "movie", F[0])];
  f.db.set("u1", { d: c.fechar({ sources: [{ id, name: "TV", ...V }], favs: k, set: { "ap.favs": JSON.stringify(k) }, prog: { [k[3]]: 12 } }, c.chave("u1")), t: 1 });
  f.buscar = async (u) => u.startsWith("http://novo.tv") ? (u.includes("live") ? [{ name: "RTP 1 HD", stream_id: 5 }, { name: "SIC", stream_id: 66 }] : F) : (u.includes("live") ? A : F);
  const r = await g.guardar({ utilizador: "ana", id, lista: { tipo: "xtream", nome: "TV", server: "novo.tv", user: "u2", pass: "p2" } }); a.deepEqual(r.favoritos, { total: 4, passaram: 3 });
  const N = { server: "http://novo.tv", user: "u2", pass: "p2" }, d = c.abrir(f.db.get("u1").d, c.chave("u1")), q = [c.codigoCanal(N, "live", A[0]), c.codigoCanal(N, "live", { name: "SIC", stream_id: 66 }), k[2], c.codigoCanal(N, "movie", F[0])];
  a.deepEqual(d.favs, q); a.deepEqual(JSON.parse(d.set["ap.favs"]), q); a.deepEqual(d.prog, { [q[3]]: 12 }); a.equal(d.sources[0].server, "http://novo.tv");
  f.buscar = async () => { throw Error("x"); }; const M = { tipo: "xtream", nome: "TV", server: "outro.tv", user: "u2", pass: "p2" };
  await a.rejects(g.guardar({ utilizador: "ana", id, lista: M }), /não respondeu/); a.equal((await g.guardar({ utilizador: "ana", id, lista: M, mesmo: true })).favoritos.passaram, 0);
  assertCodigo();
});
test("as séries favoritas contam, também quando o fornecedor muda", async () => {
  const f = falso(), g = c.gestor(f); await g.criar({ utilizador: "ana", palavra: "204060", lista: L }); const id = (await g.listas({ utilizador: "ana" })).listas[0].id;
  const V = c.abrir(f.db.get("u1").d, c.chave("u1")).sources[0], s1 = { name: "Dark", series_id: 3 }, s2 = { name: "Dark", series_id: 8 }, k = c.codigoCanal(V, "series", s1);
  f.db.set("u1", { d: c.fechar({ sources: [V], favs: [k] }, c.chave("u1")), t: 1 });
  let novo = s1; f.buscar = async (u) => !u.endsWith("get_series") ? [] : [u.startsWith("http://exemplo.tv") ? s1 : novo];
  a.equal((await g.guardar({ utilizador: "ana", id, lista: { tipo: "xtream", nome: "TV", server: "a.tv", user: "u", pass: "p" } })).favoritos.passaram, 1);
  a.deepEqual(c.abrir(f.db.get("u1").d, c.chave("u1")).favs, [k]);
  novo = s2; f.buscar = async (u) => !u.endsWith("get_series") ? [] : [u.startsWith("http://b.tv") ? s2 : s1];
  a.equal((await g.guardar({ utilizador: "ana", id, lista: { tipo: "xtream", nome: "TV", server: "b.tv", user: "u", pass: "p" } })).favoritos.passaram, 1);
  a.deepEqual(c.abrir(f.db.get("u1").d, c.chave("u1")).favs, [c.codigoCanal(V, "series", s2)]);
});
function assertCodigo() { a.equal(c.codigoCanal({ server: "http://a.b", user: "u", pass: "p" }, "live", { name: "X", stream_id: 1 }), (() => { let h = 5381; const s = "X|http://a.b/live/u/p/1.m3u8"; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); })()); }

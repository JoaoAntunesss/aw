const test = require("node:test"), a = require("node:assert");
const { verificarApp, certificadoDoBloco, painel, verificar, lerWhois, hostsDeScripts } = require("./vigia.js"), { mensagens, semana, duracao } = require("./aviso.js");
const s = { host: "exemplo.pt", nome: "Exemplo", marca: "Inês Digital" };
const bom = "<title>Inês Digital</title><script src='https://cdn.a.com/x.js'></script>";
const f = (o = {}) => ({ abrir: async () => ({ estado: 200, html: bom }), existe: async () => "sim", cert: async () => 60, whois: async () => ({ registado: true, dias: 200 }), dmarc: async () => true, ...o });
const cai = async () => { throw new Error("x"); };
test("site bom: calado", async () => { const r = await verificar(s, {}, f()); a.deepEqual(r.avisos, []); a.equal(r.depois.falhas, 0); });
test("falha só avisa à segunda, uma vez, e avisa quando volta", async () => {
  let r = await verificar(s, {}, f({ abrir: cai })); a.equal(r.avisos.length, 0);
  r = await verificar(s, r.depois, f({ abrir: cai })); a.equal(r.avisos.length, 1); a.match(r.avisos[0], /não abre/);
  r = await verificar(s, r.depois, f({ abrir: cai })); a.equal(r.avisos.length, 0);
  r = await verificar(s, r.depois, f()); a.match(r.avisos[0], /voltou/);
  r = await verificar(s, r.depois, f()); a.equal(r.avisos.length, 0);
});
test("domínio desaparecido", async () => { const r = await verificar(s, { falhas: 1 }, f({ abrir: cai, existe: async () => "nao" })); a.match(r.avisos[0], /domínio em falta/); });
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
test("scripts", () => { a.deepEqual(hostsDeScripts(bom), ["cdn.a.com"]); });

test("app: mesma chave calada, chave diferente avisa logo, dúvida de rede não avisa", async () => {
  const app = { id: "x", nome: "X", url: "" }, l = (o) => ({ ler: async () => o });
  let r = await verificarApp(app, {}, l({ existe: true, tamanho: 9, chave: "aa" })); a.equal(r.avisos.length, 0); a.equal(r.depois.chave, "aa");
  r = await verificarApp(app, r.depois, l({ existe: true, tamanho: 10, chave: "aa" })); a.equal(r.avisos.length, 0);
  const mau = await verificarApp(app, r.depois, l({ existe: true, tamanho: 10, chave: "bb" })); a.match(mau.avisos[0], /não está assinada/); a.equal(mau.depois.chave, "aa");
  const rede = await verificarApp(app, r.depois, { ler: cai }); a.equal(rede.avisos.length, 0);
  let s1 = await verificarApp(app, r.depois, l({ existe: false })); a.equal(s1.avisos.length, 0);
  s1 = await verificarApp(app, s1.depois, l({ existe: false })); a.match(s1.avisos[0], /descarregar/);
});
test("bloco de assinatura", () => {
  const lp = (b) => { const n = Buffer.alloc(4); n.writeUInt32LE(b.length); return Buffer.concat([n, b]); };
  const cert = Buffer.from("certificado"), dados = Buffer.concat([lp(Buffer.from("abcd")), lp(lp(cert))]);
  const v2 = lp(lp(lp(dados))), par = Buffer.alloc(12); par.writeBigUInt64LE(BigInt(4 + v2.length)); par.writeUInt32LE(0x7109871a, 8);
  const corpo = Buffer.concat([par, v2]), t = Buffer.alloc(8); t.writeBigUInt64LE(BigInt(corpo.length + 24));
  const bloco = Buffer.concat([t, corpo, t, Buffer.from("APK Sig Block 42")]);
  a.equal(certificadoDoBloco(bloco), require("node:crypto").createHash("sha256").update(cert).digest("hex"));
});
test("o painel público não mostra clientes nem recomendações", () => {
  const c = { host: "cliente.pt", nome: "C", cliente: true };
  const pub = painel([{ s, d: { hist: [10, -1], dmarc: false } }, { s: c, d: {} }], [], [{ id: "cliente.pt", t: 1, texto: "x" }], 1, true);
  a.equal(pub.itens.length, 1); a.equal(pub.eventos.length, 0); a.equal("dmarc" in pub.itens[0], false); a.equal(pub.itens[0].ativo, 50);
});

test("troca de chave: aceita a passagem para a nova e recusa a volta à antiga", async () => {
  const app = { id: "x", nome: "X", url: "", nova: "n" }, le = (chave) => ({ ler: async () => ({ existe: true, tamanho: 1, chave }) });
  const r = await verificarApp(app, { chave: "a" }, le("n"));
  a.equal(r.avisos.length, 0); a.equal(r.depois.chave, "n");
  a.equal((await verificarApp(app, r.depois, le("a"))).depois.problema, "assinatura");
  a.equal((await verificarApp(app, { chave: "a" }, le("z"))).depois.problema, "assinatura");
});

test("instalador do PC: versão nova é normal, o mesmo número com outro ficheiro avisa", async () => {
  const app = { id: "p", nome: "P", url: "", pc: true }, le = (versao, marca, programa = true) => ({ ler: async () => ({ existe: true, tamanho: 1, versao, marca, programa }) });
  let r = await verificarApp(app, {}, le("v1", "a")); a.equal(r.avisos.length, 0);
  a.match((await verificarApp(app, r.depois, le("v1", "b"))).avisos[0], /sem haver uma versão nova/);
  r = await verificarApp(app, r.depois, le("v2", "b")); a.equal(r.avisos.length, 0); a.equal(r.depois.versao, "v2");
  a.equal((await verificarApp(app, r.depois, le("v2", "b", false))).depois.problema, "mudou");
});
test("servidor: 400 é resposta, 503 é falha; páginas de dentro não repetem o domínio", async () => {
  const api = { id: "s", host: "x", caminho: "/y", nome: "S", api: true }, da = (estado) => f({ abrir: async () => ({ estado, html: "" }), whois: async () => { throw new Error("não devia"); } });
  a.equal((await verificar(api, {}, da(400))).depois.problema, null); a.equal((await verificar(api, {}, da(503))).depois.problema, "baixo");
});
test("projetos fora da AW só na gestão, sem repetir identificadores", () => {
  const { SITES, APPS } = require("./vigia.js"), S = SITES.map(s => ({ s, d: {} })), A = APPS.map(s => ({ s, d: {} })), pub = painel(S, A, [], 1, true), ges = painel(S, A, [], 1, false);
  a.equal(/github|joao|kaizen|reelpick|rádio|debloat/i.test(JSON.stringify(pub)), false); a.equal(ges.itens.length, SITES.length + APPS.length);
  a.equal(new Set(ges.itens.map(i => i.id)).size, ges.itens.length);
});

test("Telegram: um aviso com passos e botão, vários juntos numa só mensagem, texto seguro", async () => {
  const um = mensagens((await verificar(s, { falhas: 1 }, f({ abrir: cai }))).avisos); a.equal(um.length, 1);
  a.match(um[0].text, /Urgente[\s\S]*o site não abre[\s\S]*O que fazer[\s\S]*1\. /); a.equal(um[0].reply_markup.inline_keyboard[0].length, 2); a.equal(um[0].disable_notification, false);
  const m = mensagens(["🔴 A: x.\ny", "🟢 B: voltou.", "🔴 <C>: z."]); a.equal(m.length, 2); a.match(m[0].text, /2 avisos/); a.match(m[0].text, /&lt;C&gt;/); a.equal(m[1].disable_notification, true);
  a.equal(duracao(80 * 6e4), "1 h 20 min"); a.equal(duracao(26 * 36e5), "1 dia e 2 h");
  const w = semana([{ s, d: { hist: [100, 300], dominio: 40 } }, { s: { nome: "App" }, d: { problema: "sumiu" } }]); a.match(w.text, /1 de 2 serviços bem[\s\S]*App: transferência em falta[\s\S]*200 ms[\s\S]*40 dias/);
});

test("a vista de um cliente só junta os sites dele", () => {
  const { painel, donos } = require("./vigia.js"), S = [{ id: "aw", host: "aw.pt", nome: "AW" }, { id: "a.pt", host: "a.pt", nome: "Site da A", marca: "Loja A", cliente: true }, { id: "b.pt", host: "b.pt", nome: "Site da B", cliente: true }];
  const d = donos([{ email: " A@x.pt ", url: "https://www.a.pt/loja" }, { email: "", url: "b.pt" }, { email: "c@x.pt", url: "aw.pt" }, { email: "b@x.pt", url: "b.pt", estado: "terminado" }], S);
  a.deepEqual(d, { "a@x.pt": ["a.pt"] });
  const v = painel(S.map(s => ({ s, d: { dmarc: false, dominio: 30 } })), [], [{ id: "a.pt", t: 1, texto: "x" }, { id: "b.pt", t: 1, texto: "y" }], 1, true, d["a@x.pt"]);
  a.deepEqual(v.itens.map(x => x.nome), ["AW", "Loja A"]); a.equal(v.eventos.length, 1); a.equal("dmarc" in v.itens[1], false); a.equal(v.itens[1].dominio, 30); a.equal("dominio" in v.itens[0], false);
});

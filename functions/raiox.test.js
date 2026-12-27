const t = require("node:test"), a = require("node:assert/strict"), http = require("node:http");
const { ipPrivado, endereco, pedir, lerPagina, raiox, dominioBase, limite } = require("./raiox.js");
t("só fala com endereços públicos", () => {
  for (const i of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.1.1", "172.20.0.1", "100.64.0.1", "0.0.0.0", "255.255.255.255", "::1", "::", "::ffff:127.0.0.1", "::ffff:a9fe:a9fe", "fe80::1", "fd00::1", "64:ff9b::a9fe:a9fe", "2002:7f00:1::", "ff02::1", "xpto"]) a.equal(ipPrivado(i), true, i);
  for (const i of ["8.8.8.8", "185.199.108.153", "2606:4700::1111"]) a.equal(ipPrivado(i), false, i);
});
t("endereços: aceita o normal e recusa o resto", () => {
  a.equal(endereco("beautystudio.pt").href, "https://beautystudio.pt/"); a.equal(endereco(" http://x.pt/a?token=1#b ").href, "http://x.pt/a");
  for (const x of ["", "olá mundo", "localhost", "127.0.0.1", "http://2130706433/", "http://0x7f.1/", "[::1]", "file:///etc/passwd", "ftp://x.pt", "x.pt:8080", "a:b@x.pt", "metadata.google.internal", "nada"]) a.equal(endereco(x), null, x);
});
t("nem um nome que aponta para dentro passa", async () => {
  const s = http.createServer((q, r) => r.end("segredo")).listen(0, "127.0.0.1"); await new Promise(r => s.once("listening", r)); const p = s.address().port;
  await a.rejects(pedir(new URL(`http://localhost:${p}/`)), { code: "PRIVADO" }); await a.rejects(pedir(new URL(`http://127.0.0.1:${p}/`)), { code: "PRIVADO" }); await a.rejects(pedir(new URL(`http://[::ffff:127.0.0.1]:${p}/`)), { code: "PRIVADO" });
  s.close();
});
t("domínio base", () => { a.equal(dominioBase("www.x.pt"), "x.pt"); a.equal(dominioBase("loja.x.com.pt"), "x.com.pt"); a.equal(dominioBase("x.com"), "x.com"); });
const BOA = `<!doctype html><html lang="pt"><head><title>Studio Aurora, unhas em Gaia</title><meta name="description" content="Unhas, pestanas e sobrancelhas em Gaia, com marcação online a qualquer hora."><meta name="viewport" content="width=device-width, initial-scale=1"><meta property="og:image" content="/a.jpg"></head><body><h1>Studio Aurora</h1><p>${"Texto do salão. ".repeat(30)}</p><a href="https://wa.me/351912345678">WhatsApp</a><button>Marcar agora</button><img src="/a.webp" alt="Unhas"></body></html>`;
const ma = `<html><head><title>Home</title></head><body>${"Bem-vindo ao salão. ".repeat(30)} Tel. 912 345 678 <img src="http://x.pt/1.jpg"></body></html>`;
const rede = (html, o = {}) => ({ abrir: async u => { if (o.semTls && u.protocol === "https:") throw Object.assign(new Error(), { code: "ECONNREFUSED" }); return { estado: o.estado || 200, cab: { "content-type": "text/html", ...(o.cab || {}) }, ms: o.ms || 200, cert: 80, url: new URL(o.fim || u), corpo: html, bytes: html.length, certMau: null, saltos: 0 }; },
  pedir: async u => u.pathname === "/" ? { estado: o.solto ? 200 : 301, cab: { location: "https://" + u.host } } : { estado: 200, cab: { "content-length": String(o.foto || 9e4) } }, txt: async d => /^_dmarc/.test(d) ? [[o.dmarc || "v=DMARC1; p=reject"]] : [["v=spf1 -all"]], mx: async () => [{ exchange: "m.x.pt" }] });
t("um site bem feito tem nota alta, um mau tem nota baixa", async () => {
  const b = await raiox("bom.pt", rede(BOA, { cab: { "strict-transport-security": "max-age=1", "x-content-type-options": "nosniff", "x-frame-options": "DENY" } })); a.equal(b.nota, 10, JSON.stringify(b.linhas.filter(l => l.c !== "bem")));
  const m = await raiox("mau.pt", rede(ma, { semTls: true, ms: 3000, foto: 4e6 })); a.ok(m.nota < 3, String(m.nota)); a.ok(m.linhas.some(l => /cadeado/.test(l.t) && l.c === "mal")); a.ok(m.linhas.some(l => l.t === "O número não se pode tocar"));
  a.ok(m.linhas.filter(l => l.c === "mal" || l.c === "med").every(l => l.f));
});
t("casos sem nota", async () => {
  a.equal((await raiox("salao.pt", rede("", { fim: "https://www.instagram.com/salao/" }))).erro, "rede"); a.equal((await raiox("cf.pt", rede("", { estado: 403 }))).erro, "recusou"); a.equal((await raiox("127.0.0.1")).erro, "invalido");
  const v = await raiox("app.pt", rede('<html><head><title>Uma aplicação qualquer</title><meta name="viewport" content="width=device-width"></head><body><div id="root"></div><script src="/a.js"></script></body></html>')); a.ok(v.linhas.some(l => l.c === "info")); a.ok(!v.linhas.some(l => l.z === "contacto" && l.c === "mal"));
});
t("HTML estranho não rebenta nem demora", () => { const i = Date.now(); for (const x of ["<a ", "<", "<title>", "<script>", "<script ", "<!--", "</script", "<img src=", "<meta name ", " ", "&", "9 ", "<a href='"]) { const j = Date.now(); lerPagina(x.repeat(Math.floor(2e6 / x.length)), new URL("https://x.pt")); a.ok(Date.now() - j < 2500, JSON.stringify(x) + (Date.now() - j)); } lerPagina('<meta name="description" content="&#99999999;">', new URL("https://x.pt")); });
t("limite por pessoa", () => { for (let i = 0; i < 12; i++) a.equal(limite("1", 1e9 + i), true); a.equal(limite("1", 1e9 + 20), false); a.equal(limite("1", 1e9 + 7e5), true); });

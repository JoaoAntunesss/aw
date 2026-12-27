/* Raio-X do teu site (awdigital.pt/raio-x): lê a página inicial de um site público, como faria um visitante, e diz o que está bem e mal.
   Não ataca nem experimenta portas: faz só os pedidos que um navegador faria, mais duas perguntas ao DNS. Não guarda nada.
   Segurança: só fala com endereços públicos, e a verificação é feita no momento da ligação, para um domínio não poder trocar de IP a meio. */
const http = require("node:http"), https = require("node:https"), net = require("node:net"), zlib = require("node:zlib"), dns = require("node:dns");

const maus = new net.BlockList();
for (const [r, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]]) maus.addSubnet(r, n, "ipv4");
const publicos6 = new net.BlockList(); publicos6.addSubnet("2000::", 3, "ipv6");
for (const [r, n] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]]) maus.addSubnet(r, n, "ipv6");
/* Na dúvida, é privado. Em IPv6 só passa o espaço público (2000::/3), o que deixa de fora ::1, fc00::, fe80:: e os IPv4 disfarçados. */
function ipPrivado(ip) {
  const v = net.isIP(ip);
  if (v === 4) return maus.check(ip, "ipv4");
  if (v === 6) return !publicos6.check(ip, "ipv6") || maus.check(ip, "ipv6");
  return true;
}
function procurar(host, o, cb) {
  dns.lookup(host, { ...o, all: true }, (e, l) => {
    if (e) return cb(e);
    if (!l.length || l.some(x => ipPrivado(x.address))) return cb(Object.assign(new Error("endereço interno"), { code: "PRIVADO" }));
    return o.all ? cb(null, l) : cb(null, l[0].address, l[0].family);
  });
}
/* Transforma o que a pessoa escreveu num endereço. null se não servir. */
function endereco(t) {
  t = String(t || "").trim().slice(0, 300); if (!t || /\s/.test(t)) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) t = "https://" + t;
  let u; try { u = new URL(t); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password) return null;
  const h = u.hostname; if (h.startsWith("[") || net.isIP(h) || !/\.[a-z][a-z0-9-]+\.?$/i.test(h) || /\.(local|internal|localhost|lan|home|corp|test|invalid|example)\.?$/i.test(h)) return null;
  u.search = ""; u.hash = ""; return u;
}
const AGENTE = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36 AW-RaioX/1.0 (+https://awdigital.pt/raio-x/)";
/* Um pedido só, sem seguir redireções. */
function pedir(u, { metodo = "GET", max = 2e6, prazo = 9000, certSolto = false, ligar = {} } = {}) {
  return new Promise((ok, mal) => {
    const h = u.hostname.replace(/^\[|\]$/g, "");
    if (net.isIP(h) && ipPrivado(h)) return mal(Object.assign(new Error("endereço interno"), { code: "PRIVADO" }));
    const t0 = Date.now(); let fim = false;
    const feito = (f, v) => { if (!fim) { fim = true; clearTimeout(rel); f(v); } };
    const r = (u.protocol === "https:" ? https : http).request(u, { method: metodo, lookup: procurar, rejectUnauthorized: !certSolto, agent: false,
      headers: { "User-Agent": AGENTE, Accept: metodo === "HEAD" ? "*/*" : "text/html,application/xhtml+xml,*/*;q=0.5", "Accept-Language": "pt-PT,pt;q=0.9,en;q=0.5", "Accept-Encoding": "gzip, br, deflate" }, ...ligar }, (res) => {
      const ms = Date.now() - t0, c = res.socket.getPeerCertificate ? res.socket.getPeerCertificate() : null;
      const cert = c && c.valid_to ? Math.floor((new Date(c.valid_to) - Date.now()) / 864e5) : null;
      const base = { estado: res.statusCode, cab: res.headers, ms, cert, url: u };
      if (metodo === "HEAD" || (res.statusCode >= 300 && res.statusCode < 400)) { r.destroy(); return feito(ok, { ...base, corpo: "", bytes: 0 }); }
      const enc = String(res.headers["content-encoding"] || "").toLowerCase(), d = enc === "gzip" ? zlib.createGunzip() : enc === "br" ? zlib.createBrotliDecompress() : enc === "deflate" ? zlib.createInflate() : null;
      let bytes = 0, tam = 0; const p = [], s = d ? res.pipe(d) : res;
      const acabar = () => { feito(ok, { ...base, corpo: Buffer.concat(p).toString(/charset=(iso-8859-1|windows-1252)/i.test(res.headers["content-type"] || "") ? "latin1" : "utf8"), bytes: tam }); r.destroy(); };
      res.on("data", x => { bytes += x.length; if (bytes > max) acabar(); });
      s.on("data", x => { if (fim) return; p.push(x); tam += x.length; if (tam > max) acabar(); });
      s.on("end", acabar); s.on("error", acabar); res.on("error", acabar);
    });
    const rel = setTimeout(() => { r.destroy(); feito(mal, Object.assign(new Error("demorou"), { code: "PRAZO" })); }, prazo);
    r.on("error", e => feito(mal, e)); r.end();
  });
}
const CERT = /CERT|SELF_SIGNED|UNABLE_TO|ALTNAME/;
/* Abre e segue até 5 redireções, sempre com a mesma verificação. */
async function abrir(u, o = {}) {
  let certMau = null; const ini = Date.now();
  for (let i = 0; i < 6; i++) {
    let r; try { r = await pedir(u, o); } catch (e) {
      if (!CERT.test(e.code || "") || o.certSolto) throw e;
      certMau = e.code; r = await pedir(u, { ...o, certSolto: true });
    }
    if (r.estado < 300 || r.estado >= 400 || !r.cab.location) return { ...r, certMau, saltos: i, total: Date.now() - ini };
    const p = new URL(r.cab.location, u); if (!/^https?:$/.test(p.protocol) || (p.port && !["80", "443"].includes(p.port))) throw Object.assign(new Error("redireção"), { code: "SALTO" });
    u = p;
  }
  throw Object.assign(new Error("redireções a mais"), { code: "SALTOS" });
}

/* ---- Ler o HTML (sem correr nada) ---- */
const ent = s => String(s || "").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d{1,6});/g, (m, n) => { try { return String.fromCodePoint(+n); } catch (e) { return ""; } }).replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const attr = (tag, a) => { const m = new RegExp(`\\s${a}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag); return m ? ent(m[1] ?? m[2] ?? m[3]) : null; };
/* Percorre o texto uma só vez: uma página feita para empatar o servidor não o consegue. */
function semBlocos(html, blocos) {
  const baixo = html.toLowerCase(); let o = 0, s = "";
  while (o < html.length) {
    let a = baixo.indexOf("<", o); if (a < 0) break;
    const b = blocos.find(b => baixo.startsWith(b.i, a) && (b.i === "<!--" || !/[a-z0-9-]/.test(baixo[a + b.i.length] || "")));
    if (!b) { s += html.slice(o, a + 1); o = a + 1; continue; }
    s += html.slice(o, a) + " "; const f = baixo.indexOf(b.f, a + b.i.length); if (f < 0) { o = html.length; break; }
    const g = b.i === "<!--" ? f + 2 : baixo.indexOf(">", f); o = g < 0 ? html.length : g + 1;
  }
  return s + html.slice(o);
}
const COMENT = [{ i: "<!--", f: "-->" }], CODIGO = ["script", "style", "noscript", "template", "svg"].map(x => ({ i: "<" + x, f: "</" + x }));
const etiquetas = (h, nomes, n = 3000) => { const l = []; for (const m of h.matchAll(new RegExp(`<(?:${nomes})\\b[^<>]*>`, "gi"))) { if (m[0].length < 6000) l.push(m[0]); if (l.length >= n) break; } return l; };
function lerPagina(html, url) {
  html = html.slice(0, 2e6).replace(/\0/g, "");
  const limpo = semBlocos(html, COMENT), semCodigo = semBlocos(limpo, CODIGO), baixo = semCodigo.toLowerCase();
  const metas = etiquetas(limpo, "meta", 300);
  const meta = k => { for (const t of metas) if ((attr(t, "name") || attr(t, "property") || "").toLowerCase() === k) { const c = attr(t, "content"); if (c) return c; } return ""; };
  const fimCab = baixo.indexOf("</head"), corpo = fimCab < 0 ? semCodigo : semCodigo.slice(fimCab), texto = ent(corpo.replace(/<[^<>]*>/g, " "));
  const t0 = baixo.indexOf("<title"), t1 = t0 < 0 ? -1 : baixo.indexOf(">", t0), t2 = t1 < 0 ? -1 : baixo.indexOf("</title", t1), titulo = t2 < 0 ? "" : semCodigo.slice(t1 + 1, Math.min(t2, t1 + 500));
  const links = etiquetas(semCodigo, "a").map(m => attr(m, "href")).filter(Boolean);
  const imgs = etiquetas(semCodigo, "img");
  const fontes = [...new Set(imgs.map(t => { const s = attr(t, "src") || attr(t, "data-src"); if (!s || /^data:/i.test(s)) return null; try { return new URL(s, url).href; } catch (e) { return null; } }).filter(Boolean))];
  const recursos = etiquetas(limpo, "script|img|iframe|link").map(m => /^<link/i.test(m) ? (/stylesheet|icon/i.test(attr(m, "rel") || "") ? attr(m, "href") : null) : attr(m, "src")).filter(Boolean);
  return {
    titulo: ent(titulo).slice(0, 200), desc: meta("description").slice(0, 400), partilha: meta("og:image") || meta("twitter:image"),
    viewport: meta("viewport"), robots: meta("robots"), csp: attr(metas.find(m => /content-security-policy"?'?[\s>]/i.test(m)) || "", "content") || "", gerador: meta("generator").slice(0, 60), lingua: attr(etiquetas(limpo, "html", 1)[0] || "", "lang") || "",
    h1: (semCodigo.match(/<h1\b/gi) || []).length, scripts: etiquetas(limpo, "script").filter(x => /\ssrc\s*=/i.test(x)).length, letras: texto.length, texto: texto.slice(0, 20000), links,
    semAlt: imgs.filter(t => !/\salt(?=[\s=>/])/i.test(t)).length, nImgs: imgs.length, fontes, inseguros: recursos.filter(x => /^http:\/\//i.test(x)).length, formulario: /<form\b/i.test(semCodigo)
  };
}
const SEGUNDO = new Set(["com", "co", "org", "gov", "edu", "net", "nome", "publ", "int"]);
const dominioBase = h => { const p = h.replace(/\.$/, "").split("."); return p.slice(p.length > 2 && p[p.length - 1].length === 2 && SEGUNDO.has(p[p.length - 2]) ? -3 : -2).join("."); };
const REDES = { "instagram.com": "Instagram", "facebook.com": "Facebook", "fb.com": "Facebook", "tiktok.com": "TikTok", "linktr.ee": "Linktree", "google.com": "Google", "goo.gl": "Google Maps", "wa.me": "WhatsApp", "youtube.com": "YouTube" };
const EMPRESTADO = /(^|\.)(wixsite\.com|wixstudio\.com|weebly\.com|wordpress\.com|blogspot\.[a-z.]+|github\.io|webnode\.[a-z.]+|jimdosite\.com|jimdofree\.com|godaddysites\.com|myshopify\.com|web\.app|firebaseapp\.com|netlify\.app|vercel\.app|square\.site|canva\.site|carrd\.co|mystrikingly\.com|negocio\.site)$/i;

/* Descobre tudo o que é preciso para avaliar. As partes que vão à rede podem ser trocadas nos testes. */
async function recolher(alvo, f = {}) {
  const ab = f.abrir || abrir, pd = f.pedir || pedir, txt = f.txt || (d => dns.promises.resolveTxt(d)), mx = f.mx || (d => dns.promises.resolveMx(d));
  const S = new URL(alvo), H = new URL(alvo); S.protocol = "https:"; H.protocol = "http:";
  if (REDES[dominioBase(S.hostname)]) return { erro: "rede", rede: REDES[dominioBase(S.hostname)] };
  let r, erro, seguro = true;
  const tentar = async (s, h) => { try { r = await ab(s); seguro = true; } catch (e) { erro = e; if (e.code === "PRIVADO" || e.code === "ENOTFOUND") return; try { r = await ab(h); seguro = r.url.protocol === "https:"; } catch (e2) { erro = e2; } } };
  await tentar(S, H);
  if (!r && erro.code === "ENOTFOUND" && !S.hostname.startsWith("www.")) { S.hostname = H.hostname = "www." + S.hostname; await tentar(S, H); }
  if (!r) return { erro: erro.code === "ENOTFOUND" ? "naoexiste" : erro.code === "PRIVADO" ? "invalido" : "naoabre" };
  const host = r.url.hostname, base = dominioBase(host), rede = REDES[base];
  if (rede) return { erro: "rede", rede };
  if ([401, 403, 405, 406, 429, 503].includes(r.estado)) return { erro: "recusou", estado: r.estado };
  if (r.estado >= 400) return { erro: "estado", estado: r.estado };
  if (!/html/i.test(r.cab["content-type"] || "html")) return { erro: "naopagina" };
  const pag = lerPagina(r.corpo, r.url), emprestado = EMPRESTADO.test(host);
  const calado = p => p.catch(() => null);
  const spf = d => txt(d).then(l => l.map(x => x.join("")).find(x => /^v=spf1/i.test(x)) || "", e => ["ENODATA", "ENOTFOUND"].includes(e.code) ? "" : null);
  const dmarc = d => txt("_dmarc." + d).then(l => l.map(x => x.join("")).find(x => /^v=DMARC1/i.test(x)) || "", e => ["ENODATA", "ENOTFOUND"].includes(e.code) ? "" : null);
  const [de2, semCadeado, vSpf, vDmarc, vMx, fotos] = await Promise.all([
    calado(pd(r.url, { metodo: "HEAD", prazo: 6000, certSolto: true })), // segunda medição: conta a melhor, para um soluço não estragar a nota
    seguro ? calado(pd(new URL("http://" + S.hostname + "/"), { metodo: "HEAD", prazo: 6000 })) : null,
    emprestado ? null : spf(base), emprestado ? null : dmarc(base), emprestado ? null : mx(base).then(l => l.length > 0 && l.some(x => x.exchange && x.exchange !== "."), () => false),
    Promise.all(pag.fontes.slice(0, 12).map(x => calado((async () => { const u = new URL(x); if (!/^https?:$/.test(u.protocol) || u.port) return null; const i = await pd(u, { metodo: "HEAD", prazo: 6000 }); const n = +i.cab["content-length"]; return i.estado === 200 && n > 0 ? n : null; })())))
  ]);
  return { host, base, emprestado, seguro, certMau: r.certMau, cert: r.cert, ms: Math.min(r.ms, de2 && de2.estado < 400 && de2.ms ? de2.ms : r.ms), bytes: r.bytes, cab: r.cab, saltos: r.saltos, pag, spf: vSpf, dmarc: vDmarc, mx: vMx,
    redir: !semCadeado ? null : semCadeado.estado >= 300 && semCadeado.estado < 400 ? /^https:/i.test(semCadeado.cab.location || "") : semCadeado.estado < 300 ? false : null, fotos: fotos.filter(Boolean) };
}

/* ---- Avaliar: cada linha tem zona (z), estado (c), pontos (p), título (t), explicação (d) e o que fazer (f) ---- */
const num = (x, c = 1) => x.toFixed(c).replace(".", ",").replace(/,0$/, ""), peso = b => b >= 1e6 ? num(b / 1e6) + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB";
function avaliar(x) {
  const L = [], P = x.pag, c = x.cab, csp = String(c["content-security-policy"] || P.csp || "");
  const j = (z, p, estado, t, d, f) => L.push({ z, p, c: estado, t, d, ...(f && estado !== "bem" ? { f } : {}) });
  const vazia = P.letras < 250 && P.scripts > 0; // a página é montada por código no navegador: o texto não vem no ficheiro

  /* cadeado */
  if (!x.seguro) j("cadeado", 20, "mal", "O site não tem cadeado", "O navegador avisa que não é seguro, e muita gente sai logo.", "Pede a quem te aloja o site para ligar o HTTPS. Costuma ser grátis.");
  else if (x.certMau) j("cadeado", 20, "mal", "O cadeado está com problemas", x.certMau === "CERT_HAS_EXPIRED" ? "O certificado acabou. Quem abre vê um aviso grande a vermelho." : "O certificado não é aceite por todos os aparelhos. Há quem veja um aviso em vez do site.", "Pede a quem te aloja o site para renovar o certificado.");
  else j("cadeado", 20, "bem", "Tem cadeado", "O que os clientes escrevem vai protegido.");
  if (x.seguro && !x.certMau && x.cert != null && x.cert < 10) j("cadeado", 4, "med", `O cadeado acaba daqui a ${Math.max(0, x.cert)} dias`, "Muitos renovam-se sozinhos, mas convém confirmar.", "Pergunta a quem te aloja o site se a renovação é automática.");
  if (x.seguro && x.redir === false) j("cadeado", 5, "mal", "Também abre sem cadeado", "Quem escreve o endereço à mão pode ir parar à versão sem proteção.", "Liga a passagem automática para HTTPS no alojamento.");
  else if (x.seguro && x.redir) j("cadeado", 5, "bem", "Passa sempre para a versão segura", "Mesmo quem escreve o endereço à mão fica protegido.");
  if (x.seguro && P.inseguros) j("cadeado", 5, "mal", `Carrega ${P.inseguros} ${P.inseguros === 1 ? "ficheiro" : "ficheiros"} sem proteção`, "Partes da página vêm por uma ligação aberta e podem nem aparecer.", "Troca http:// por https:// nos endereços das imagens e do código.");
  const def = [c["strict-transport-security"], /nosniff/i.test(c["x-content-type-options"] || ""), c["x-frame-options"] || /frame-ancestors/.test(csp), csp].filter(Boolean).length;
  j("cadeado", 4, def >= 3 ? "bem" : "med", def >= 3 ? "Tem defesas extra ligadas" : def ? "Tem poucas defesas extra ligadas" : "Não tem defesas extra ligadas", def >= 3 ? "O servidor diz aos navegadores para bloquearem truques comuns." : "Há instruções grátis que dizem ao navegador para bloquear truques comuns.", "Pede a quem fez o site os cabeçalhos HSTS, nosniff, frame-ancestors e uma política de conteúdo.");
  const versao = [c.server, c["x-powered-by"], P.gerador].find(v => /\d+\.\d+/.test(v || ""));
  if (versao) j("cadeado", 2, "med", "Diz a toda a gente que versão usa", `Lê-se “${String(versao).slice(0, 50)}”. Facilita a vida a quem procura versões com falhas.`, "Esconde a versão e mantém o programa atualizado.");

  /* telemóvel */
  const vp = P.viewport, cabe = /width\s*=\s*device-width|initial-scale\s*=\s*1(\.0*)?\b/i.test(vp);
  j("telemovel", 18, cabe ? "bem" : "mal", cabe ? "Está preparado para telemóvel" : "Não se adapta ao telemóvel", cabe ? "A página diz ao telemóvel para usar a largura do ecrã." : "Aparece em ponto pequeno, e é preciso aumentar com os dedos para ler.", "O site precisa de um desenho próprio para ecrãs pequenos.");
  if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(vp)) j("telemovel", 2, "med", "Não deixa aumentar a letra", "Quem vê mal não consegue ampliar com os dedos.", "Tira user-scalable=no e maximum-scale=1 da página.");

  /* rapidez */
  const s = num(x.ms / 1000) + " s";
  j("rapidez", 10, x.ms < 900 ? "bem" : x.ms < 2200 ? "med" : "mal", x.ms < 900 ? "Responde depressa" : x.ms < 2200 ? "Demora um pouco a responder" : "Demora muito a responder", `O servidor levou ${s} a começar a responder. O resto da página vem depois disso.`, "Um alojamento melhor ou uma cache resolvem quase sempre.");
  const pesadas = x.fotos.filter(b => b > 6e5), maior = Math.max(0, ...x.fotos);
  if (x.fotos.length) j("rapidez", 8, !pesadas.length ? "bem" : maior > 2e6 || pesadas.length > 3 ? "mal" : "med", !pesadas.length ? "As fotografias têm um peso bom" : `${pesadas.length === 1 ? "Há 1 fotografia pesada" : `Há ${pesadas.length} fotografias pesadas`}`, !pesadas.length ? `Vi ${x.fotos.length}. A maior tem ${peso(maior)}.` : `A maior tem ${peso(maior)}. Com dados móveis, demora a aparecer.`, "Grava as fotografias em WebP, com 1600 píxeis de largura no máximo.");
  if (x.bytes > 3e4 && !c["content-encoding"]) j("rapidez", 3, "med", "O texto vai sem compressão", `A página tem ${peso(x.bytes)} e podia viajar com muito menos.`, "Liga o gzip ou o brotli no alojamento.");

  /* Google */
  const no = /noindex|none/i.test(P.robots) || /noindex/i.test(c["x-robots-tag"] || "");
  if (no) j("google", 12, "mal", "Está escondido do Google", "A página pede aos motores de busca para não a mostrarem.", "Se não for de propósito, tira o noindex.");
  j("google", 6, !P.titulo ? "mal" : P.titulo.length < 10 || /^(home|início|inicio|untitled|página inicial|o meu site|my site)$/i.test(P.titulo) ? "med" : "bem", !P.titulo ? "Não tem título" : P.titulo.length < 10 || /^(home|início|inicio|untitled|página inicial|o meu site|my site)$/i.test(P.titulo) ? "O título diz pouco" : "Tem um título", P.titulo ? `No Google aparece como “${P.titulo.slice(0, 70)}”.` : "O Google não sabe que nome mostrar.", "Usa o nome do negócio, o que fazes e a terra. Por exemplo: “Studio Aurora, unhas e pestanas em Gaia”.");
  j("google", 5, P.desc.length >= 50 ? "bem" : P.desc ? "med" : "mal", P.desc.length >= 50 ? "Tem uma descrição" : P.desc ? "A descrição é curta" : "Não tem descrição", P.desc.length >= 50 ? "É o texto que costuma aparecer por baixo do nome." : "Sem uma boa descrição, o Google escolhe um bocado de texto ao acaso.", "Escreve uma ou duas frases sobre o que fazes, onde, e como marcar.");
  j("google", 4, P.partilha ? "bem" : "med", P.partilha ? "Mostra uma imagem quando é partilhado" : "Partilhado, aparece sem imagem", P.partilha ? "No WhatsApp e no Facebook o link chama a atenção." : "No WhatsApp e no Facebook fica só o endereço.", "Junta uma imagem de partilha (og:image).");
  if (x.emprestado) j("google", 6, "med", "O endereço não é teu", `${x.host} pertence a outra empresa. Se mudares de serviço, perdes o endereço.`, "Um domínio .pt em teu nome fica contigo.");
  if (!vazia && P.nImgs >= 3 && P.semAlt / P.nImgs > .5) j("google", 2, "med", "As fotografias não têm descrição", `${P.semAlt} de ${P.nImgs} não dizem o que mostram. O Google e quem não vê ficam sem saber.`, "Escreve um texto curto em cada fotografia (alt).");

  /* contacto */
  const tel = P.links.some(l => /^tel:/i.test(l)), wa = P.links.some(l => /^(whatsapp:|https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com))/i.test(l)), correio = P.links.some(l => /^mailto:/i.test(l)), numero = /(?:\+?351[\s.-]?)?\b[29]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}\b/.test(P.texto);
  if (vazia) L.push({ z: "contacto", p: 0, c: "info", t: "Não consegui ver os contactos", d: "Esta página só ganha texto depois de abrir, e daqui não a vejo completa. Isto não conta para a nota." });
  else {
    j("contacto", 10, tel || wa ? "bem" : correio || numero ? "med" : "mal", tel || wa ? `Dá para ${wa ? "escrever pelo WhatsApp" : "ligar"} com um toque` : numero ? "O número não se pode tocar" : correio ? "Só se vê um email" : "Não há telefone nem WhatsApp à vista", tel || wa ? "Quem está no telemóvel não precisa de copiar o número." : numero ? "No telemóvel, o cliente tem de o decorar ou copiar." : correio ? "Muita gente prefere ligar ou mandar mensagem, e desiste se não puder." : "Na página inicial não vi forma rápida de falar contigo.", "Põe um botão de ligar ou de WhatsApp logo na entrada.");
    const marcar = /\b(marcar|marca[çc][aã]o|marca[çc][oõ]es|agendar|agendamento|reservar?|reservas|encomendar|pedir or[çc]amento|comprar|carrinho|book(ing)?)\b/i.test(P.texto) || P.formulario;
    j("contacto", 5, marcar ? "bem" : "med", marcar ? "Tem por onde pedir ou marcar" : "Não vi por onde marcar ou pedir", marcar ? "Há um formulário ou um convite a marcar, pedir ou comprar." : "Quem chega à noite não tem como avançar sozinho.", "Marcações ou pedidos online apanham quem não quer telefonar.");
  }

  /* email */
  if (!x.emprestado && x.spf !== null && x.dmarc !== null) {
    const pol = (/\bp\s*=\s*(\w+)/i.exec(x.dmarc) || [])[1] || "", aberto = /\+all\b/i.test(x.spf);
    const e = x.dmarc && /reject|quarantine/i.test(pol) && !aberto ? "bem" : "med";
    j("email", 4, e === "bem" ? "bem" : !x.dmarc && !x.spf && x.mx ? "mal" : "med", e === "bem" ? "Ninguém envia emails em teu nome facilmente" : "É fácil enviar emails falsos em teu nome", e === "bem" ? "O domínio diz aos outros para recusarem emails falsos." : !x.dmarc ? `Falta a regra DMARC${x.spf ? "" : " e a SPF"} no domínio ${x.base}.` : aberto ? "A regra SPF deixa qualquer servidor enviar." : "A regra DMARC existe, mas ainda não manda recusar nada.", "São uma ou duas linhas no sítio onde compraste o domínio.");
  }

  const V = { bem: 1, med: .5, mal: 0 }, conta = L.filter(l => l.c in V), tot = conta.reduce((a, l) => a + l.p, 0);
  let nota = 10 * conta.reduce((a, l) => a + l.p * V[l.c], 0) / tot; const tetos = [];
  if (!x.seguro || x.certMau) tetos.push(4); if (!cabe) tetos.push(5); if (no) tetos.push(6);
  nota = Math.round(Math.min(nota, ...tetos, 10) * 10) / 10;
  const O = { mal: 0, med: 1, info: 2, bem: 3 };
  return { site: x.host.replace(/^www\./, ""), nota, titulo: P.titulo.slice(0, 80), desc: P.desc.slice(0, 160), linhas: L.sort((a, b) => O[a.c] - O[b.c] || b.p - a.p) };
}

/* ---- Limites, para ninguém usar isto para chatear outros sites ---- */
const vistos = new Map(), gente = new Map();
function limite(ip, agora = Date.now()) {
  if (gente.size > 5000) gente.clear();
  const l = (gente.get(ip) || []).filter(t => agora - t < 6e5); if (l.length >= 12) return false;
  l.push(agora); gente.set(ip, l); return true;
}
async function raiox(txt, f = {}) {
  const u = endereco(txt); if (!u) return { erro: "invalido" };
  const agora = Date.now(), k = u.host + u.pathname, g = vistos.get(k);
  if (g && agora - g.t < 6e5) return g.r;
  if (vistos.size > 500) vistos.clear();
  const x = await recolher(u, f), r = x.erro ? { erro: x.erro, rede: x.rede, estado: x.estado, site: u.hostname } : avaliar(x);
  if (!["naoabre", "recusou"].includes(r.erro)) vistos.set(k, { t: agora, r });
  return r;
}
module.exports = { raiox, limite, endereco, ipPrivado, pedir, abrir, lerPagina, avaliar, recolher, dominioBase };
if (require.main === module) raiox(process.argv[2]).then(r => console.log(JSON.stringify(r, null, 1)));

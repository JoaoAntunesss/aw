/* Vigia de sites: vê se cada site abre, se o domínio existe, quando acaba o certificado e se a página ainda é a nossa.
   Só avisa quando algo muda (caiu, voltou, está a acabar), nunca a mesma coisa duas vezes.
   Este ficheiro não depende do Firebase, para se poder testar sozinho (node --test functions/vigia.test.js). */
const dns = require("node:dns").promises;
const tls = require("node:tls");
const net = require("node:net");

/* marca: texto que a página tem sempre. Se desaparecer, alguém trocou a página (ou ela mudou de nome). */
const SITES = [
  { host: "awdigital.pt", nome: "Site da AW", marca: "sites cuidados" },
  { host: "awdigital.pt", caminho: "/academy/", nome: "AW Academy", marca: "academy_" },
  { host: "awdigital.pt", caminho: "/raio-x/", nome: "Raio-X", marca: "raio-X do teu site" },
  { host: "awdigital.pt", caminho: "/automacao/", nome: "Check-up de automação", marca: "horas do teu trabalho" },
  { host: "awdigital.pt", caminho: "/turnos/", nome: "AW Turnos", marca: "AW Turnos" },
  { host: "player.awdigital.pt", nome: "AWplayer", marca: "AWplayer" },
  { host: "engenharia.awdigital.pt", nome: "Engenharia Aberta", marca: "Engenharia Informática Aberta" },
  { host: "educacao.awdigital.pt", nome: "Educação Aberta", marca: "Educação Básica Aberta" },
  { host: "studio.awdigital.pt", nome: "Studio", marca: "Template Studio", grupo: "modelo" },
  { host: "restaurante.awdigital.pt", nome: "Restaurante", marca: "Template Restaurant", grupo: "modelo" },
  { host: "awdigital.pt", caminho: "/demos/momento/", nome: "Momento", marca: "Fotografia e eventos", grupo: "modelo" },
  { host: "awdigital.pt", caminho: "/demos/ninho/", nome: "Ninho", marca: "template Ninho", grupo: "modelo" },
  { host: "awdigital.pt", caminho: "/demos/quadro/", nome: "Quadro", marca: "template Quadro", grupo: "modelo" },
  { host: "beautystudio.pt", nome: "Site da Xana", marca: "Beauty Studio", cliente: true },
  { host: "inesdigitalstudio.pt", nome: "Site da Inês", marca: "Inês Digital Studio", cliente: true },
  { host: "essencia-criativa-loja.web.app", id: "essencia-criativa", nome: "Essência Criativa", marca: "Essência Criativa", cliente: true },
  /* o servidor: não é uma página, basta que responda sem erro dele */
  { host: "europe-west1-aw-sites-e31c3.cloudfunctions.net", caminho: "/appEstado", id: "servidor", nome: "Contas e pagamentos", grupo: "servico", api: true },
  /* projetos do João fora da AW: só aparecem na gestão */
  { host: "joaoantunesss.github.io", caminho: "/reelpick/", id: "reelpick", nome: "ReelPick", marca: "ReelPick", grupo: "outro" },
  { host: "joaoantunesss.github.io", caminho: "/Radio/", id: "radio", nome: "Rádio da Secretaria", marca: "Rádio da Secretaria", grupo: "outro" },
  { host: "joaoantunesss.github.io", caminho: "/kaizen-sec/", id: "kaizen", nome: "Quadro Kaizen", marca: "Kaizen", grupo: "outro" }
].map(s => ({ grupo: s.cliente ? "cliente" : "site", ...s, id: s.id || (s.host + (s.caminho || "")).replace(/\/$/, "") }));
const escondido = (s) => !!s.cliente || s.grupo === "outro";
/* Apps Android: o ficheiro tem de existir e continuar assinado com a mesma chave. Uma versão nova nossa mantém a chave;
   um ficheiro trocado por outra pessoa não consegue. "nova" é a chave que substitui a antiga: a passagem para ela é
   aceite, mas depois de lá estar já não se volta atrás. */
const GH = "https://github.com/JoaoAntunesss/";
const APPS = [
  { id: "aw", nome: "AW para Android", url: "https://awdigital.pt/app/AW.apk", nova: "7b17c8c78e5add616fb627e1a0941654204a83e4dae9b4bddb07659db0efbd1a" },
  { id: "freezer", nome: "Freezer", url: GH + "Freezer/releases/latest/download/freezer.apk" },
  { id: "cockpit", nome: "Cockpit", url: GH + "Cockpit/releases/latest/download/cockpit.apk" },
  { id: "onyx", nome: "Onyx", url: GH + "ledgerly/releases/latest/download/Onyx.apk", nova: "22fa95ec1e8d21169f2ccf595ae901346d01ddb935d5fd60d2b2e8568e19a819" },
  { id: "comando-tv", nome: "Comando TV", url: GH + "TV-Remote-designUNIQUE/releases/latest/download/ComandoTV.apk", nova: "3a83ec70408e8bf0b527e12fa03b8450dc5ed4fb756f744fd1811c1dc3e5e7df" },
  { id: "awplayer-android", nome: "AWplayer Android", url: GH + "AntunesPlayer/releases/download/latest/AntunesPlayer.apk", nova: "f9268d08a37ec2b9f9019927e241fcff0e9a7b4f114f59ff677fe07430366ba1" },
  { id: "awplayer-antigo", nome: "AWplayer para boxes antigas", url: "https://awdigital.pt/awplayer/box/AWplayer-Android4.apk" },
  { id: "smarthub", nome: "SmartHub", url: GH + "Smart-Home-Android-Panel/releases/latest/download/SmartHub.apk" },
  { id: "tv-inicio", nome: "Início da TV", url: GH + "TV-Debloat-designUNIQUE/releases/latest/download/tvhome.apk", grupo: "outro" },
  /* programas do Windows: não têm a assinatura do Android. Se o endereço tiver versão, o ficheiro dessa versão nunca pode mudar. */
  { id: "aw-runes", nome: "AW Runes", url: GH + "rota/releases/latest/download/AW-Runes-Instalar.exe", pc: true },
  { id: "awplayer-pc", nome: "AWplayer para PC", url: GH + "AntunesPlayer/releases/download/latest/AntunesPlayer-instalador.exe", pc: true },
  { id: "tv-debloat", nome: "TV Debloat", url: GH + "TV-Debloat-designUNIQUE/releases/latest/download/TVDebloat.exe", pc: true, grupo: "outro" }
];
const FRASES = ["hacked by", "pwned by", "defaced by", "site apreendido", "pirateado por", "gothic panda"];
const DIAS_CERT = 10, DIAS_DOMINIO = 30, FALHAS_PARA_AVISAR = 2, HIST = 144; // 144 = 24 horas de 10 em 10 minutos

const semAcentos = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const hostsDeScripts = (html) => [...new Set([...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?(?:https?:)?\/\/([^/"'\s>:]+)/gi)].map(m => m[1].toLowerCase()))].sort();
const dominioBase = (host) => host.split(".").slice(-2).join(".");

async function abrir(url) {
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15000), headers: { "User-Agent": "AW-Aegis/1.0", "Cache-Control": "no-cache" } });
  return { estado: r.status, html: (await r.text()).slice(0, 2e6) };
}

/* O domínio existe? "nao" só com resposta clara; um soluço do DNS conta como dúvida. */
async function dominioExiste(host) {
  try { await dns.lookup(host); return "sim"; }
  catch (e) { return e.code === "ENOTFOUND" ? "nao" : "duvida"; }
}

function diasCertificado(host, porta = 443) {
  return new Promise((ok) => {
    const s = tls.connect({ host, port: porta, servername: host, rejectUnauthorized: false, timeout: 10000 }, () => {
      const c = s.getPeerCertificate(); s.destroy();
      ok(c && c.valid_to ? Math.floor((new Date(c.valid_to) - Date.now()) / 864e5) : null);
    });
    s.on("error", () => ok(null)); s.on("timeout", () => { s.destroy(); ok(null); });
  });
}

/* Registo oficial do .pt. Devolve { registado, dias } ou null se não respondeu. */
function lerWhois(txt) {
  if (/no match/i.test(txt)) return { registado: false, dias: null };
  const m = txt.match(/Expiration Date:\s*(\d{2})\/(\d{2})\/(\d{4})/i);
  if (!m) return null;
  return { registado: true, dias: Math.floor((Date.UTC(+m[3], +m[2] - 1, +m[1]) - Date.now()) / 864e5) };
}
function whoisPt(dominio) {
  return new Promise((ok) => {
    let t = ""; const s = net.connect({ host: "whois.dns.pt", port: 43, timeout: 10000 }, () => s.write(dominio + "\r\n"));
    s.on("data", d => { t += d; }); s.on("end", () => ok(lerWhois(t)));
    s.on("error", () => ok(null)); s.on("timeout", () => { s.destroy(); ok(null); });
  });
}

/* Regra DMARC: sem ela, é mais fácil mandar emails falsos em nome do domínio. */
async function temDmarc(d) {
  try { return (await dns.resolveTxt("_dmarc." + d)).some(r => /^v=DMARC1/i.test(r.join(""))); }
  catch (e) { return ["ENOTFOUND", "ENODATA"].includes(e.code) ? false : null; }
}

/* ---- Assinatura dos APK ---- */
const crypto = require("node:crypto"), { duracao } = require("./aviso.js");
/* Lê o certificado do bloco de assinatura v2/v3 do APK (o que está entre o conteúdo e o índice do zip). */
function certificadoDoBloco(bloco) {
  const fim = bloco.length - 24; // no fim: tamanho (8) + "APK Sig Block 42" (16)
  if (fim < 8 || bloco.toString("latin1", bloco.length - 16) !== "APK Sig Block 42") return null;
  const parte = (b, o) => { const n = b.readUInt32LE(o); if (o + 4 + n > b.length) throw new Error("bloco estragado"); return b.subarray(o + 4, o + 4 + n); };
  const achados = {};
  for (let o = 8; o + 12 <= fim;) {
    const n = Number(bloco.readBigUInt64LE(o)), id = bloco.readUInt32LE(o + 8);
    if (n < 4 || o + 8 + n > fim) break;
    achados[id] = bloco.subarray(o + 12, o + 8 + n); o += 8 + n;
  }
  const v = achados[0xf05368c0] || achados[0x7109871a]; // v3, senão v2
  if (!v) return null;
  const assinante = parte(parte(v, 0), 0), dados = parte(assinante, 0);
  const resumos = parte(dados, 0), certs = parte(dados, 4 + resumos.length);
  return crypto.createHash("sha256").update(parte(certs, 0)).digest("hex");
}
async function pedaco(url, a, b) {
  const r = await fetch(url, { headers: { Range: `bytes=${a}-${b}`, "User-Agent": "AW-Aegis/1.0" }, signal: AbortSignal.timeout(20000) });
  if (r.status !== 206) throw new Error("sem intervalo: " + r.status);
  const cr = r.headers.get("content-range") || "";
  return { buf: Buffer.from(await r.arrayBuffer()), total: +cr.split("/")[1], url: r.url };
}
/* Só descarrega uns KB: o índice do zip diz onde está o bloco de assinatura. */
async function lerApk(url) {
  const c = await fetch(url, { headers: { Range: "bytes=0-3", "User-Agent": "AW-Aegis/1.0" }, signal: AbortSignal.timeout(20000) });
  if (c.status === 404) return { existe: false };
  if (c.status !== 206) throw new Error("estado " + c.status);
  await c.arrayBuffer();
  const total = +(c.headers.get("content-range") || "").split("/")[1], final = c.url;
  const cauda = (await pedaco(final, Math.max(0, total - 65557), total - 1)).buf;
  const e = cauda.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (e < 0) return { existe: true, tamanho: total, chave: null };
  const cd = cauda.readUInt32LE(e + 16);
  const pe = (await pedaco(final, cd - 24, cd - 1)).buf, n = Number(pe.readBigUInt64LE(0)) + 8;
  if (pe.toString("latin1", 8) !== "APK Sig Block 42" || n > 4e6) return { existe: true, tamanho: total, chave: null };
  return { existe: true, tamanho: total, chave: certificadoDoBloco((await pedaco(final, cd - n, cd - 1)).buf) };
}
/* Instalador do Windows: versão (do endereço da release), tamanho e marca do ficheiro. */
async function lerExe(url) {
  const o = { headers: { "User-Agent": "AW-Aegis/1.0" }, signal: AbortSignal.timeout(20000) };
  const v = await fetch(url, { ...o, redirect: "manual" }); await v.arrayBuffer().catch(() => {});
  if (v.status === 404) return { existe: false };
  const versao = ((v.headers.get("location") || "").match(/\/releases\/download\/(v?\d[^/]*)\//) || [])[1] || null;
  const r = await fetch(url, { ...o, headers: { ...o.headers, Range: "bytes=0-1" } });
  if (r.status === 404) return { existe: false };
  if (r.status !== 206) throw new Error("estado " + r.status);
  const mz = Buffer.from(await r.arrayBuffer()).toString("latin1") === "MZ", tamanho = +(r.headers.get("content-range") || "").split("/")[1];
  return { existe: true, tamanho, versao, programa: mz, marca: `${tamanho}|${r.headers.get("etag") || ""}` };
}
async function verificarPc(app, antes = {}, f = {}) {
  const { ler = lerExe, agora = Date.now() } = f, avisos = [], depois = { ...antes, visto: agora };
  let r; try { r = await ler(app.url); } catch (e) { depois.duvidas = (antes.duvidas || 0) + 1; return { avisos, depois }; }
  depois.duvidas = 0;
  let problema = null;
  if (!r.existe) problema = "sumiu";
  else if (!r.programa || (r.versao && r.versao === antes.versao && antes.marca && r.marca !== antes.marca)) problema = "mudou";
  else Object.assign(depois, { versao: r.versao, marca: r.marca });
  depois.falhas = problema ? (antes.falhas || 0) + 1 : 0;
  if (r.existe) depois.tamanho = r.tamanho;
  if (problema && problema !== antes.avisado && (problema === "mudou" || depois.falhas >= FALHAS_PARA_AVISAR)) {
    avisos.push(TEXTOS[problema](app));
    depois.avisado = problema; depois.desde = agora;
  }
  if (!problema && antes.avisado) { avisos.push(TEXTOS.voltou(app, antes.desde && agora - antes.desde)); depois.avisado = null; depois.desde = null; }
  depois.problema = problema;
  return { avisos, depois };
}
async function verificarApp(app, antes = {}, f = {}) {
  if (app.pc) return verificarPc(app, antes, f);
  const { ler = lerApk, agora = Date.now() } = f, avisos = [], depois = { ...antes, visto: agora };
  let r; try { r = await ler(app.url); } catch (e) { depois.duvidas = (antes.duvidas || 0) + 1; return { avisos, depois }; }
  depois.duvidas = 0;
  let problema = null;
  if (!r.existe) problema = "sumiu";
  else if (!r.chave || (r.chave !== app.nova && antes.chave && r.chave !== antes.chave)) problema = "assinatura";
  else depois.chave = r.chave;
  depois.falhas = problema ? (antes.falhas || 0) + 1 : 0;
  if (r.existe) depois.tamanho = r.tamanho;
  if (problema && problema !== antes.avisado && (problema === "assinatura" || depois.falhas >= FALHAS_PARA_AVISAR)) {
    avisos.push(TEXTOS[problema](app));
    depois.avisado = problema; depois.desde = agora;
  }
  if (!problema && antes.avisado) { avisos.push(TEXTOS.voltou(app, antes.desde && agora - antes.desde)); depois.avisado = null; depois.desde = null; }
  depois.problema = problema;
  return { avisos, depois };
}

/* O que a central de segurança (awdigital.pt/aegis) mostra. publico = só os serviços da AW, sem clientes nem recomendações.
   "seus" é a vista privada de um cliente: o mesmo que a pública e, a mais, só os sites que são dele. */
function painel(sites, apps, eventos, agora, publico, seus = []) {
  const seu = (s) => publico && seus.includes(s.id);
  const media = (h) => { const v = (h || []).filter(x => x >= 0); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  const S = sites.filter(({ s }) => !publico || !escondido(s) || seu(s)).map(({ s, d }) => ({
    id: s.id || s.host, nome: seu(s) ? s.marca || s.nome : s.nome, tipo: "site", grupo: s.grupo || (s.cliente ? "cliente" : "site"), fim: s.grupo === "servico" || s.grupo === "outro" ? null : s.host + (s.caminho || "").replace(/\/$/, ""), ok: !d.problema, problema: d.problema || null, visto: d.visto || null, desde: d.desde || null,
    ms: (d.hist || []).filter(x => x >= 0).slice(-1)[0] ?? null, media: media(d.hist), hist: d.hist || [],
    ativo: (d.hist || []).length ? Math.round(1000 * d.hist.filter(x => x >= 0).length / d.hist.length) / 10 : null, medidas: (d.hist || []).length,
    cert: d.cert ?? null, ...(publico ? {} : { dominio: d.dominio ?? null, dmarc: d.dmarc ?? null, fora: d.scripts || [], cliente: !!s.cliente }), ...(seu(s) ? { dominio: d.dominio ?? null, seu: true } : {})
  }));
  const A = apps.filter(({ s }) => !publico || !escondido(s)).map(({ s, d }) => ({ id: s.id, nome: s.nome, tipo: "app", ok: !d.problema, problema: d.problema || null, visto: d.visto || null, tamanho: d.tamanho ?? null, assinada: !!d.chave && !d.problema, ...(s.pc ? { pc: true, versao: d.versao || null } : {}), ...(s.grupo ? { grupo: s.grupo } : {}), ...(publico ? {} : { chave: d.chave || null }) }));
  const ids = new Set([...S, ...A].map(x => x.id).concat(publico ? [] : ["pecas", "mundo"]));
  return { agora, itens: [...S, ...A], eventos: (eventos || []).filter(e => ids.has(e.id)).slice(-(publico ? 8 : 25)) };
}
/* Que contas veem que sites: pelo email e pelo endereço na ficha do cliente. Devolve { email: [ids dos sites] }. */
function donos(fichas, sites) {
  const host = (u) => String(u || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#:]/)[0], r = {};
  for (const f of fichas) {
    const e = String(f.email || "").trim().toLowerCase(), h = host(f.url);
    if (!/^[^@\s]+@[^@\s]+$/.test(e) || !h || f.estado === "terminado") continue;
    const ids = sites.filter(s => s.cliente && host(s.host) === h).map(s => s.id);
    if (ids.length) r[e] = [...new Set([...(r[e] || []), ...ids])];
  }
  return r;
}

/* Olha para a página e diz se ainda parece nossa. */
function analisarPagina(site, pagina, antes = {}) {
  const t = semAcentos(pagina.html), scripts = hostsDeScripts(pagina.html);
  const frase = FRASES.find(f => t.includes(semAcentos(f)));
  if (frase) return { problema: "trocada", detalhe: `A página tem a frase "${frase}".`, scripts };
  if (!t.includes(semAcentos(site.marca))) return { problema: "trocada", detalhe: `Já não aparece "${site.marca}" na página.`, scripts };
  const novos = antes.scripts ? scripts.filter(s => !antes.scripts.includes(s)) : [];
  return { problema: null, novosScripts: novos, scripts };
}

const onde = (s) => s.host + (s.caminho || "").replace(/\/$/, "");
const TEXTOS = {
  dominio: (s) => `🔴 ${s.nome}: domínio em falta.\nO endereço ${s.host} deixou de existir, por isso o site não abre. Pode ter expirado ou sido retirado.\n• Entrar na conta onde o domínio foi registado e ver se está pago\n• Se estiver pago, falar com o apoio de quem o registou`,
  baixo: (s, d) => s.api ? `🔴 ${s.nome}: o servidor não responde.\nMotivo: ${d}. As contas e os pagamentos podem estar parados. Falhou três vezes seguidas, em dois minutos.\n• Ver as funções na consola do Firebase\n• Confirmar se há uma avaria geral em status.firebase.google.com`
    : `🔴 ${s.nome}: o site não abre.\n${onde(s)} falhou três vezes seguidas, em dois minutos. Motivo: ${d}.\n• Abrir o site no telemóvel, com os dados móveis, para confirmar\n• Ver se a última alteração publicada correu bem\nhttps://${s.host}${s.caminho || "/"}`,
  trocada: (s, d) => `🚨 ${s.nome}: a página parece ter sido trocada.\n${onde(s)}: ${d}\n• Se foste tu a mudar a página, ignora\n• Se não, muda a palavra-passe do GitHub e do Firebase e termina as outras sessões\n• Repor a última versão boa do site\nhttps://${s.host}${s.caminho || "/"}`,
  voltou: (s, ms) => `🟢 ${s.nome}: voltou ao normal.${ms ? `\nEsteve com problemas durante ${duracao(ms)}.` : ""}`,
  certificado: (s, n) => `🟠 ${s.nome}: o certificado ${n < 0 ? "já expirou" : `acaba em ${n} ${n === 1 ? "dia" : "dias"}`}.\nSem ele, o navegador mostra "Não seguro" em ${s.host}.\n• Ver as definições de HTTPS onde o site está alojado`,
  expira: (s, n) => `🟠 ${s.nome}: o domínio ${n < 0 ? "já passou da validade" : `expira em ${n} ${n === 1 ? "dia" : "dias"}`}.\n${dominioBase(s.host)} tem de ser renovado para o site não deixar de abrir.\n• Renovar na conta onde o domínio foi registado`,
  script: (s, l) => `🟡 ${s.nome}: há código novo de fora.\n${onde(s)} passou a carregar código de ${l.join(", ")}.\n• Se foste tu, ignora\n• Se não, ver já o que mudou no site`,
  sumiu: (s) => `🔴 ${s.nome}: não se consegue descarregar.\nO ficheiro da app desapareceu do endereço de sempre.\n• Ver se a última versão ficou publicada com o ficheiro`,
  assinatura: (s) => `🚨 ${s.nome}: a app não está assinada com a nossa chave.\nAlguém pode ter trocado o ficheiro.\n• Não o instalar\n• Se não foste tu, apagar essa versão no GitHub e mudar a palavra-passe`,
  mudou: (s) => `🚨 ${s.nome}: o instalador mudou sem haver uma versão nova.\nAlguém pode ter trocado o ficheiro.\n• Não o instalar\n• Se não foste tu, apagar essa versão no GitHub e mudar a palavra-passe`
};

/* Verifica um site. antes = o que ficou guardado da última vez. Devolve { avisos, depois }. */
async function verificar(site, antes = {}, f = {}) {
  const { abrir: ab = abrir, existe = dominioExiste, cert = diasCertificado, whois = whoisPt, dmarc = temDmarc, agora = Date.now() } = f;
  const avisos = [], depois = { ...antes, visto: agora };
  let problema = null, detalhe = "", pagina = null;
  const t0 = Date.now();
  try {
    pagina = await ab(`https://${site.host}${site.caminho || "/"}`);
    if (pagina.estado >= (site.api ? 500 : 400)) { problema = "baixo"; detalhe = `erro ${pagina.estado}`; }
  } catch (e) {
    problema = (await existe(site.host)) === "nao" ? "dominio" : "baixo";
    detalhe = e.name === "TimeoutError" ? "demorou demasiado" : "sem resposta";
  }
  if (!problema && !site.api) {
    const a = analisarPagina(site, pagina, antes);
    if (a.problema) { problema = a.problema; detalhe = a.detalhe; }
    else { if (a.novosScripts.length) avisos.push(TEXTOS.script(site, a.novosScripts)); depois.scripts = a.scripts; }
  }
  depois.falhas = problema ? (antes.falhas || 0) + 1 : 0;
  /* Uma página trocada avisa logo; as falhas de rede precisam de duas seguidas. */
  if (problema && problema !== antes.avisado && (problema === "trocada" || depois.falhas >= FALHAS_PARA_AVISAR)) {
    avisos.push(TEXTOS[problema](site, detalhe)); depois.avisado = problema; depois.desde = agora;
  }
  if (!problema && antes.avisado) { avisos.push(TEXTOS.voltou(site, antes.desde && agora - antes.desde)); depois.avisado = null; depois.desde = null; }
  depois.problema = problema;
  depois.hist = [...(antes.hist || []), problema === "baixo" || problema === "dominio" ? -1 : Date.now() - t0].slice(-HIST);

  /* Uma vez por dia: certificado e validade do domínio (as páginas dentro de outro site já vão com ele). */
  if (!site.caminho && agora - (antes.diario || 0) > 23 * 36e5) {
    depois.diario = agora;
    if (problema !== "dominio" && problema !== "baixo") {
      const n = await cert(site.host);
      if (n !== null) { depois.cert = n; if (n > DIAS_CERT) depois.certAvisado = false; else if (!antes.certAvisado) { avisos.push(TEXTOS.certificado(site, n)); depois.certAvisado = true; } }
    }
    if (site.host.split(".").length === 2 && site.host.endsWith(".pt")) {
      const dm = await dmarc(site.host); if (dm !== null) depois.dmarc = dm;
      const w = await whois(site.host);
      if (w && w.registado) { depois.dominio = w.dias; if (w.dias > DIAS_DOMINIO) depois.expiraAvisado = false; else if (!antes.expiraAvisado) { avisos.push(TEXTOS.expira(site, w.dias)); depois.expiraAvisado = true; } }
    }
  }
  return { avisos, depois };
}

/* À primeira falha não espera pela volta seguinte: volta a tentar duas vezes, com 50 segundos de intervalo. Se falhar sempre, avisa já.
   Parte sempre do estado anterior, para a volta contar como uma só verificação no gráfico. */
const espera = (ms) => new Promise(ok => setTimeout(ok, ms));
async function insistir(f, s, antes = {}, pausa = () => espera(5e4)) {
  let r = await f(s, antes);
  for (let k = 0; k < 2 && r.depois.problema && r.depois.falhas === 1 + k && !r.depois.avisado; k++) { await pausa(); r = await f(s, { ...antes, falhas: k ? 1 : 0 }); if (!k && r.depois.problema && !r.depois.avisado) r.depois.falhas = 2; }
  return r;
}

/* node functions/vigia.js : mostra o estado de todos agora, sem guardar nem avisar ninguém. */
if (require.main === module) (async () => {
  for (const s of SITES) {
    const { avisos, depois: d } = await verificar(s, { falhas: 1 });
    console.log(`${d.problema || "bem"} | ${s.id} | certificado ${d.cert ?? "-"} dias | domínio ${d.dominio ?? "-"} dias | código de fora: ${(d.scripts || []).join(", ") || "nenhum"}`);
    avisos.forEach(a => console.log("   AVISO: " + a.replace(/\n/g, " / ")));
  }
  for (const a of APPS) { try { if (a.pc) { console.log(a.nome, JSON.stringify(await lerExe(a.url))); continue; } const r = await lerApk(a.url); console.log(`${a.nome} | existe ${r.existe} | ${r.tamanho} | ${r.chave}`); } catch (e) { console.log(a.nome, "ERRO", e.message); } }
})();
module.exports = { donos, abrir, insistir, escondido, SITES, APPS, verificar, verificarApp, verificarPc, lerApk, certificadoDoBloco, painel, analisarPagina, lerWhois, hostsDeScripts, whoisPt, diasCertificado };

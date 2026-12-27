/* Vigia de sites: vê se cada site abre, se o domínio existe, quando acaba o certificado e se a página ainda é a nossa.
   Só avisa quando algo muda (caiu, voltou, está a acabar), nunca a mesma coisa duas vezes.
   Este ficheiro não depende do Firebase, para se poder testar sozinho (node --test functions/vigia.test.js). */
const dns = require("node:dns").promises;
const tls = require("node:tls");
const net = require("node:net");

/* marca: texto que a página tem sempre. Se desaparecer, alguém trocou a página (ou ela mudou de nome). */
const SITES = [
  { host: "awdigital.pt", nome: "AW", marca: "sites cuidados" },
  { host: "beautystudio.pt", nome: "Xana", marca: "Beauty Studio" },
  { host: "inesdigitalstudio.pt", nome: "Inês", marca: "Inês Digital Studio" },
  { host: "player.awdigital.pt", nome: "AWplayer", marca: "AWplayer" },
  { host: "studio.awdigital.pt", nome: "Modelo Studio", marca: "Template Studio" },
  { host: "restaurante.awdigital.pt", nome: "Modelo Restaurante", marca: "Template Restaurant" }
];
const FRASES = ["hacked by", "pwned by", "defaced by", "site apreendido", "pirateado por", "gothic panda"];
const DIAS_CERT = 10, DIAS_DOMINIO = 30, FALHAS_PARA_AVISAR = 2;

const semAcentos = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const hostsDeScripts = (html) => [...new Set([...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?(?:https?:)?\/\/([^/"'\s>:]+)/gi)].map(m => m[1].toLowerCase()))].sort();
const dominioBase = (host) => host.split(".").slice(-2).join(".");

async function abrir(url) {
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15000), headers: { "User-Agent": "AW-Vigia/1.0", "Cache-Control": "no-cache" } });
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

/* Olha para a página e diz se ainda parece nossa. */
function analisarPagina(site, pagina, antes = {}) {
  const t = semAcentos(pagina.html), scripts = hostsDeScripts(pagina.html);
  const frase = FRASES.find(f => t.includes(semAcentos(f)));
  if (frase) return { problema: "trocada", detalhe: `A página tem a frase "${frase}".`, scripts };
  if (!t.includes(semAcentos(site.marca))) return { problema: "trocada", detalhe: `Já não aparece "${site.marca}" na página.`, scripts };
  const novos = antes.scripts ? scripts.filter(s => !antes.scripts.includes(s)) : [];
  return { problema: null, novosScripts: novos, scripts };
}

const TEXTOS = {
  dominio: (s) => `🔴 ${s.nome}: o domínio ${s.host} não existe.\nPode ter expirado ou sido retirado. Entra já no registo do domínio e confirma se está pago.`,
  baixo: (s, d) => `🔴 ${s.nome}: ${s.host} não abre (${d}).\nJá tentei em duas verificações seguidas.`,
  trocada: (s, d) => `🚨 ${s.nome}: a página de ${s.host} parece ter sido trocada.\n${d}\nSe não foste tu: muda a palavra-passe do GitHub/Firebase, termina as outras sessões e repõe a última versão boa.`,
  voltou: (s) => `🟢 ${s.nome}: ${s.host} voltou ao normal.`,
  certificado: (s, n) => `🟠 ${s.nome}: o certificado de ${s.host} ${n < 0 ? "já expirou" : `acaba em ${n} dia(s)`}. Sem ele, o navegador mostra "Inseguro".`,
  expira: (s, n) => `🟠 ${s.nome}: o domínio ${dominioBase(s.host)} ${n < 0 ? "já passou da validade" : `expira em ${n} dia(s)`}. Confirma a renovação.`,
  script: (s, l) => `🟡 ${s.nome}: ${s.host} passou a carregar código de ${l.join(", ")}.\nSe foste tu, ignora. Se não, vê já o que mudou no site.`
};

/* Verifica um site. antes = o que ficou guardado da última vez. Devolve { avisos, depois }. */
async function verificar(site, antes = {}, f = {}) {
  const { abrir: ab = abrir, existe = dominioExiste, cert = diasCertificado, whois = whoisPt, agora = Date.now() } = f;
  const avisos = [], depois = { ...antes, visto: agora };
  let problema = null, detalhe = "", pagina = null;
  try {
    pagina = await ab(`https://${site.host}/`);
    if (pagina.estado >= 400) { problema = "baixo"; detalhe = `erro ${pagina.estado}`; }
  } catch (e) {
    problema = (await existe(site.host)) === "nao" ? "dominio" : "baixo";
    detalhe = e.name === "TimeoutError" ? "demorou demasiado" : "sem resposta";
  }
  if (!problema) {
    const a = analisarPagina(site, pagina, antes);
    if (a.problema) { problema = a.problema; detalhe = a.detalhe; }
    else { if (a.novosScripts.length) avisos.push(TEXTOS.script(site, a.novosScripts)); depois.scripts = a.scripts; }
  }
  depois.falhas = problema ? (antes.falhas || 0) + 1 : 0;
  /* Uma página trocada avisa logo; as falhas de rede precisam de duas seguidas. */
  if (problema && problema !== antes.avisado && (problema === "trocada" || depois.falhas >= FALHAS_PARA_AVISAR)) {
    avisos.push(TEXTOS[problema](site, detalhe)); depois.avisado = problema; depois.desde = agora;
  }
  if (!problema && antes.avisado) { avisos.push(TEXTOS.voltou(site)); depois.avisado = null; depois.desde = null; }
  depois.problema = problema;

  /* Uma vez por dia: certificado e validade do domínio. */
  if (agora - (antes.diario || 0) > 23 * 36e5) {
    depois.diario = agora;
    if (problema !== "dominio" && problema !== "baixo") {
      const n = await cert(site.host);
      if (n !== null) { depois.cert = n; if (n > DIAS_CERT) depois.certAvisado = false; else if (!antes.certAvisado) { avisos.push(TEXTOS.certificado(site, n)); depois.certAvisado = true; } }
    }
    if (site.host.split(".").length === 2 && site.host.endsWith(".pt")) {
      const w = await whois(site.host);
      if (w && w.registado) { depois.dominio = w.dias; if (w.dias > DIAS_DOMINIO) depois.expiraAvisado = false; else if (!antes.expiraAvisado) { avisos.push(TEXTOS.expira(site, w.dias)); depois.expiraAvisado = true; } }
    }
  }
  return { avisos, depois };
}

function resumo(linhas) {
  const maus = linhas.filter(l => l.d.problema);
  return `${maus.length ? "🔴" : "🟢"} Vigia da semana: ${linhas.length - maus.length} de ${linhas.length} sites bem.\n` +
    linhas.map(({ s, d }) => `${d.problema ? "✗" : "✓"} ${s.host}${d.problema ? " com problema" : ""}${d.dominio != null ? `, domínio renova em ${d.dominio} dias` : ""}`).join("\n");
}

/* node functions/vigia.js : mostra o estado de todos agora, sem guardar nem avisar ninguém. */
if (require.main === module) (async () => {
  for (const s of SITES) {
    const { avisos, depois: d } = await verificar(s, { falhas: 1 });
    console.log(`${d.problema || "bem"} | ${s.host} | certificado ${d.cert ?? "-"} dias | domínio ${d.dominio ?? "-"} dias | código de fora: ${(d.scripts || []).join(", ") || "nenhum"}`);
    avisos.forEach(a => console.log("   AVISO: " + a.replace(/\n/g, " / ")));
  }
})();
module.exports = { SITES, verificar, analisarPagina, lerWhois, hostsDeScripts, resumo, whoisPt, diasCertificado };

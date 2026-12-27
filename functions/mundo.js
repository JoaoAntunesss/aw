/* Alertas do mundo: junta o que foi atacado lá fora e compara com o que usamos.
   Fontes: CISA KEV (falhas a ser usadas em ataques), Have I Been Pwned (fugas de dados, CC BY 4.0) e OSV (falhas por versão).
   pecas.json é a lista das peças dos nossos sites, servidor e apps. Atualiza-a quando mudares versões. */
const PECAS = require("./pecas.json");
const LOCK = require("./package-lock.json");
const { simples } = require("./explica.js");
const KEV = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
const HIBP = "https://haveibeenpwned.com/api/v3/breaches";

/* Tecnologia e serviços de que dependemos: uma notícia sobre eles merece atenção. */
const TECNO = /\b(android|chromium|chrome|webkit|firebase|github|node\.?js|npm|windows|electron|capacitor|nodemailer|stripe|telegram)\b/i;
const SERVICOS = ["dominios.pt", "ovh.com", "github.com", "google.com", "firebase.com", "stripe.com", "telegram.org", "instagram.com", "tiktok.com", "facebook.com", "npmjs.com", "jsdelivr.com", "emailjs.com", "improvmx.com", "elevenlabs.io", "canva.com", "adobe.com"];

const TIPOS = [[["CWE-78", "CWE-77"], "Deixa correr comandos no servidor"], [["CWE-94", "CWE-95", "CWE-502", "CWE-1321", "CWE-470", "CWE-98", "CWE-829", "CWE-1336"], "Deixa correr código de fora"], [["CWE-89"], "Dá acesso à base de dados"],
  [["CWE-79"], "Mete código estranho nas páginas"], [["CWE-22", "CWE-23", "CWE-36", "CWE-73"], "Deixa ler ficheiros que deviam estar fechados"], [["CWE-434"], "Deixa enviar ficheiros maliciosos"],
  [["CWE-287", "CWE-288", "CWE-306", "CWE-290", "CWE-303", "CWE-305"], "Deixa entrar sem palavra-passe"], [["CWE-798", "CWE-1392", "CWE-259"], "Tem uma palavra-passe de fábrica"],
  [["CWE-269", "CWE-264", "CWE-862", "CWE-863", "CWE-284", "CWE-266", "CWE-639"], "Dá permissões a quem não as devia ter"], [["CWE-416", "CWE-787", "CWE-125", "CWE-119", "CWE-120", "CWE-121", "CWE-122", "CWE-190", "CWE-843", "CWE-362"], "Estraga a memória e pode abrir caminho a código de fora"],
  [["CWE-918"], "Usa o servidor para chegar a sítios internos"], [["CWE-200", "CWE-203", "CWE-201", "CWE-209", "CWE-522"], "Mostra informação que devia ser privada"], [["CWE-352"], "Faz ações em nome de quem está com sessão aberta"]];
const tipoDe = (cwes = []) => (TIPOS.find(([l]) => l.some(c => cwes.includes(c))) || [0, "Está a ser usada em ataques"])[1];
const DADOS = { "Email addresses": "emails", "Passwords": "palavras-passe", "Names": "nomes", "Phone numbers": "telefones", "Physical addresses": "moradas", "Dates of birth": "datas de nascimento", "Usernames": "nomes de utilizador", "IP addresses": "endereços IP", "Geographic locations": "localizações", "Credit cards": "cartões", "Partial credit card data": "partes de cartões", "Government issued IDs": "documentos de identificação", "Purchases": "compras", "Job titles": "cargos", "Employers": "empregadores", "Genders": "género", "Private messages": "mensagens privadas", "Bank account numbers": "contas bancárias", "Photos": "fotografias", "Support tickets": "pedidos de apoio", "Nationalities": "nacionalidades", "Social media profiles": "redes sociais", "Passport numbers": "passaportes", "Health records": "dados de saúde" };
/* primeiro o que mais custa perder */
const PESO = ["palavras-passe", "cartões", "contas bancárias", "documentos de identificação", "passaportes", "dados de saúde", "mensagens privadas", "moradas", "telefones", "emails", "nomes"];
function dadosDe(l = []) { const t = l.map(x => DADOS[x]).filter(Boolean); t.sort((a, b) => (PESO.indexOf(a) + 1 || 99) - (PESO.indexOf(b) + 1 || 99)); return t.slice(0, 4); }

const doDominio = (d, l) => l.some(s => d === s || d.endsWith("." + s));
/* A página do fabricante com a correção vem nas notas da CISA, antes dos links gerais. */
function correcao(n) { const u = (String(n || "").match(/https:\/\/[^\s;"'<>]+/g) || []).find(x => !/(^https:\/\/)([^/]*\.)?(cisa\.gov|nist\.gov|cve\.org)\//i.test(x)); return u && u.length < 400 ? { corr: u } : {}; }
function lerKev(j) {
  return j.vulnerabilities.slice().sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).map(v => ({
    id: v.cveID, nome: `${v.vendorProject} ${v.product}`.replace(/^(\S+) \1\b/, "$1").slice(0, 70), tipo: tipoDe(v.cwes), dia: v.dateAdded, resgate: v.knownRansomwareCampaignUse === "Known", nosso: TECNO.test(`${v.vendorProject} ${v.product}`), ...correcao(v.notes), des: simples(v.shortDescription) }));
}
function lerHibp(j) {
  return j.filter(b => b.IsVerified && !b.IsSensitive && !b.IsSpamList && !b.IsStealerLog && !b.IsMalware).sort((a, b) => b.AddedDate.localeCompare(a.AddedDate)).map(b => ({
    id: b.Name, nome: b.Title.slice(0, 60), dominio: b.Domain || "", contas: b.PwnCount, dados: dadosDe(b.DataClasses), dia: b.AddedDate.slice(0, 10), nosso: doDominio((b.Domain || "").toLowerCase(), SERVICOS), portugal: /\.pt$/i.test(b.Domain || ""), des: simples(b.Description) }));
}
/* Mostra as mais recentes, mas nunca deixa cair uma que nos toque nos últimos 45 dias. */
function escolhe(l, n, agora) { const lim = new Date(agora - 45 * 864e5).toISOString().slice(0, 10), nossas = l.filter(x => (x.nosso || x.portugal) && x.dia >= lim).slice(0, 3); const nomes = new Set(); return [...new Set([...nossas, ...l])].filter(x => !nomes.has(x.nome || x.id) && nomes.add(x.nome || x.id)).slice(0, n).sort((a, b) => b.dia.localeCompare(a.dia)); }

function todasAsPecas() {
  const l = LOCK.packages, vivo = PECAS.filter(p => !(p.o.length === 1 && p.o[0] === "Servidor da AW"));
  for (const [k, v] of Object.entries(l)) if (k && !v.dev && v.version) vivo.push({ n: k.split("node_modules/").pop(), e: "npm", v: v.version, o: ["Servidor da AW"] });
  const visto = new Set(); return vivo.filter(p => { const k = p.n + p.v + p.o; return visto.has(k) ? false : visto.add(k); });
}
const NIVEL = { CRITICAL: 4, HIGH: 3, MODERATE: 2, LOW: 1 };
const maior = (a, b) => { const p = v => v.split(/[.-]/).map(x => (/^\d+$/.test(x) ? +x : -1)), x = p(a), y = p(b); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
/* Para cada peça com falhas: a mais grave e a primeira versão que as resolve a todas. */
function juntar(p, vulns) {
  let nivel = 0, corrige = null, semCorrecao = false;
  for (const d of vulns) {
    nivel = Math.max(nivel, NIVEL[(d.database_specific || {}).severity] || 2);
    const f = (d.affected || []).filter(a => a.package && a.package.name === p.n).flatMap(a => (a.ranges || []).flatMap(r => r.events.map(e => e.fixed).filter(Boolean))).filter(v => /^\d+(\.\d+)*$/.test(v) && maior(v, p.v) > 0).sort(maior)[0];
    if (!f) semCorrecao = true; else if (!corrige || maior(f, corrige) > 0) corrige = f;
  }
  return { n: p.n, v: p.v, onde: p.o, quantas: vulns.length, nivel, corrige: semCorrecao ? null : corrige, cves: [...new Set(vulns.flatMap(d => [d.id, ...(d.aliases || [])]).filter(c => /^CVE-\d+-\d+$/.test(c)))] };
}
const buscar = async (u, o = {}) => { const r = await fetch(u, { signal: AbortSignal.timeout(25000), headers: { "User-Agent": "AW-Aegis/1.0" }, ...o }); if (!r.ok) throw new Error(u + " " + r.status); return r.json(); };
async function verFalhas(pecas = todasAsPecas()) {
  const r = await buscar("https://api.osv.dev/v1/querybatch", { method: "POST", body: JSON.stringify({ queries: pecas.map(p => ({ package: { name: p.n, ecosystem: p.e }, version: p.v })) }) }), saida = [];
  for (let i = 0; i < pecas.length; i++) {
    const v = (r.results[i] || {}).vulns || []; if (!v.length) continue;
    const D = []; for (let k = 0; k < v.length; k += 10) D.push(...await Promise.all(v.slice(k, k + 10).map(x => buscar("https://api.osv.dev/v1/vulns/" + encodeURIComponent(x.id)))));
    saida.push(juntar(pecas[i], D.filter(d => !d.withdrawn)));
  }
  return { total: pecas.length, falhas: saida.filter(x => x.quantas).sort((a, b) => b.nivel - a.nivel || b.quantas - a.quantas) };
}
/* EPSS (FIRST): probabilidade, de 0 a 1, de cada falha ser usada em ataques nos próximos 30 dias. Se não responder, fica a que havia. */
async function epss(d, antes = {}, pedir = buscar) {
  const ids = [...new Set([...d.falhas.map(x => x.id), ...d.nossas.flatMap(x => x.cves || [])])].filter(c => /^CVE-\d+-\d+$/.test(c)), p = {};
  try { for (let i = 0; i < ids.length; i += 60) for (const x of (await pedir("https://api.first.org/data/v1/epss?cve=" + ids.slice(i, i + 60).join(","))).data || []) if (+x.epss >= 0) p[x.cve] = +x.epss; } catch (e) { console.warn("epss", e.message); }
  const velho = Object.fromEntries([...(antes.falhas || []).map(x => [x.id, x.epss]), ...(antes.nossas || []).map(x => [x.n + x.v, x.epss])]);
  for (const x of d.falhas) { const v = p[x.id] ?? velho[x.id]; if (v != null) x.epss = v; }
  for (const x of d.nossas) { const l = (x.cves || []).map(c => p[c]).filter(v => v != null), v = l.length ? Math.max(...l) : velho[x.n + x.v]; if (v != null) x.epss = v; }
  d.nossas = d.nossas.slice().sort((a, b) => b.nivel - a.nivel || (b.epss || 0) - (a.epss || 0));
  return d;
}
/* antes = o guardado da última vez. Cada fonte falha sozinha: se uma não responder, fica o que havia. */
async function verMundo(antes = {}, agora = Date.now()) {
  const [k, h, o] = await Promise.allSettled([buscar(KEV).then(lerKev), buscar(HIBP).then(lerHibp), verFalhas()]);
  const kev = k.status === "fulfilled" ? k.value : null, hibp = h.status === "fulfilled" ? h.value : null, osv = o.status === "fulfilled" ? o.value : null;
  [k, h, o].forEach(x => x.status === "rejected" && console.warn("mundo", String(x.reason)));
  const semana = new Date(agora - 7 * 864e5).toISOString().slice(0, 10), mes = new Date(agora - 30 * 864e5).toISOString().slice(0, 10);
  const d = { v: 3,
    visto: kev || hibp ? agora : antes.visto || null,
    falhas: kev ? escolhe(kev, 6, agora) : antes.falhas || [], fugas: hibp ? escolhe(hibp, 6, agora) : antes.fugas || [],
    novas: kev ? kev.filter(x => x.dia >= semana).length : antes.novas ?? null, contas: hibp ? hibp.filter(x => x.dia >= mes).reduce((a, b) => a + b.contas, 0) : antes.contas ?? null,
    fugas30: hibp ? hibp.filter(x => x.dia >= mes).length : antes.fugas30 ?? null, pecas: osv ? osv.total : antes.pecas ?? null, vistoPecas: osv ? agora : antes.vistoPecas || null, nossas: osv ? osv.falhas : antes.nossas || []
  };
  await epss(d, antes);
  /* Avisos: só o que é novo e nos toca. Na primeira vez, um resumo em vez de uma chuva de mensagens. */
  const avisos = [], sabidos = new Set(antes.sabidos || []), chaves = [], primeira = !antes.sabidos;
  if (osv) { const graves = osv.falhas.filter(x => x.nivel >= 3), novo = graves.filter(x => !sabidos.has(`o:${x.n}@${x.v}:${x.nivel}`)); graves.forEach(x => chaves.push(`o:${x.n}@${x.v}:${x.nivel}`));
    if (novo.length) avisos.push({ id: "pecas", texto: `🟠 ${novo.length === 1 ? "Uma peça nossa tem" : novo.length + " peças nossas têm"} falhas graves conhecidas.\n` + novo.slice(0, 6).map(x => `– ${x.n} ${x.v} (${x.onde.join(", ")})${x.corrige ? `: atualizar para ${x.corrige} ou mais recente` : ": ainda sem correção para todas"}`).join("\n") + (novo.length > 6 ? `\nE mais ${novo.length - 6}, no painel.` : "") + "\n• Atualizar primeiro o que está no servidor\n• Ver a lista completa no painel, em Gestão" }); }
  else (antes.sabidos || []).filter(c => c.startsWith("o:")).forEach(c => chaves.push(c));
  const lim = new Date(agora - 14 * 864e5).toISOString().slice(0, 10);
  for (const [l, p, f] of [[kev, "k", x => `🟡 Falha a ser usada em ataques: ${x.nome}.\n${x.tipo}. Usamos ou os nossos visitantes usam.\n• Instalar as atualizações pendentes no PC e no telemóvel\nhttps://nvd.nist.gov/vuln/detail/${x.id}`], [hibp, "h", x => `🟡 Fuga de dados: ${x.nome}.\nSaíram ${x.dados.join(", ") || "dados de clientes"}. `+(x.contas?` Contas expostas: ${x.contas.toLocaleString("pt-PT")}.`:"")+`\n• Se tens conta lá, mudar a palavra-passe\n• Não a repetir noutros sítios\nhttps://haveibeenpwned.com/Breach/${encodeURIComponent(x.id)}`]]) {
    if (!l) { (antes.sabidos || []).filter(c => c.startsWith(p + ":")).forEach(c => chaves.push(c)); continue; }
    for (const x of l.filter(x => (x.nosso || x.portugal) && x.dia >= lim)) { const c = `${p}:${x.id}`; chaves.push(c); if (!primeira && !sabidos.has(c)) avisos.push({ id: "mundo", texto: f(x) }); }
  }
  d.sabidos = [...new Set(chaves)];
  return { d, avisos };
}
/* O que qualquer pessoa pode ver: as notícias. As nossas falhas nunca saem daqui. */
const paraTodos = (d) => ({ visto: d.visto, falhas: d.falhas, fugas: d.fugas, novas: d.novas, contas: d.contas, fugas30: d.fugas30, pecas: d.pecas, vistoPecas: d.vistoPecas });
module.exports = { epss, verMundo, lerKev, lerHibp, juntar, paraTodos, maior, escolhe };
if (require.main === module) verMundo().then(({ d, avisos }) => { console.log(JSON.stringify(paraTodos(d), null, 1)); console.log(JSON.stringify(d.nossas)); avisos.forEach(a => console.log("AVISO", a.texto)); });

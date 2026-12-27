/* Relatório mensal: a cada verificação junta uns números por site ao documento do mês (vigia/mes-AAAA-MM), que só a gestão lê. */
const partes = (t) => Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(t)).map(x => [x.type, x.value]));
const mesDe = (t) => { const p = partes(t); return `${p.year}-${p.month}`; };
const anterior = (m) => { const [a, b] = m.split("-").map(Number); return b === 1 ? `${a - 1}-12` : `${a}-${String(b - 1).padStart(2, "0")}`; };
const vazio = (agora) => ({ ini: agora, ate: agora, sites: {} });
/* sites = [{ s, d }] acabados de verificar */
function juntar(antes, sites, agora) {
  const m = antes && antes.sites ? antes : vazio(agora), dia = String(+partes(agora).day); m.ate = agora;
  for (const { s, d } of sites) {
    if (d.visto !== undefined && agora - d.visto > 9 * 6e4) continue; // esta verificação falhou do nosso lado: não conta contra o site
    const x = m.sites[s.id] = m.sites[s.id] || { ini: agora, n: 0, ok: 0, ms: 0, dias: {}, falhas: [] };
    const v = (d.hist || []).slice(-1)[0], bem = !d.problema, k = x.dias[dia] = x.dias[dia] || [0, 0];
    x.n++; k[0]++; if (bem) { x.ok++; k[1]++; if (v >= 0) { x.ms += v; x.nms = (x.nms || 0) + 1; } }
    const aberta = x.falhas.find(f => !f.ate);
    if (d.avisado && !aberta && x.falhas.length < 60) x.falhas.push({ de: Math.max(d.desde || agora, m.ini), tipo: d.avisado });
    if (!d.avisado && aberta) aberta.ate = agora;
    for (const c of ["cert", "dominio", "dmarc"]) if (d[c] != null) x[c] = d[c];
    x.nome = s.nome; x.host = s.host + (s.caminho || "").replace(/\/$/, ""); x.cliente = !!s.cliente;
  }
  return m;
}
module.exports = { juntar, mesDe, anterior, partes };

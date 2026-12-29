/* O Aegis encontra sozinho o que é nosso, para não ser preciso acrescentar nada à mão:
   - apps: as que estão na página de transferências do site (descarregar/index.html);
   - páginas: as pastas que estão no sitemap.xml;
   - sites de clientes: os domínios dos pedidos aceites na gestão (só se veem na gestão).
   O que está escrito em vigia.js fica sempre; daqui só se junta. Não depende do Firebase, para se testar sozinho. */
const MAX = 20, DIA = 864e5, DE_NOSSO = /^https:\/\/(awdigital\.pt|github\.com\/JoaoAntunesss)\/[\w./-]+\.(apk|exe)$/i;
const igual = (u) => String(u).toLowerCase();
const entidades = (s) => s.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');
/* "AW Turnos: escalas e férias" -> "AW Turnos" */
function nomeDaPagina(html) {
  const t = entidades(((/<title[^>]*>([^<]{2,200})/i.exec(html) || [])[1] || "").trim());
  return t.split(/\s*[:·|]\s*|\s+[–—-]\s+/)[0].trim().slice(0, 40);
}
function transferencias(html) {
  const m = /var L\s*=\s*(\{.*?\});/s.exec(html); if (!m) return null;
  try { return JSON.parse(m[1]); } catch (e) { return null; }
}
function apps(L, conhecidas) {
  const tem = new Set(conhecidas.map(a => igual(a.url)));
  return Object.entries(L).filter(([k, x]) => DE_NOSSO.test(x[2]) && !/portatil/.test(k) && !tem.has(igual(x[2])))
    .map(([k, x]) => ({ id: "app-" + k, nome: String(x[0]).slice(0, 40), url: x[2], ...(/\.exe$/i.test(x[2]) ? { pc: true } : {}) }));
}
function paginas(xml, L, conhecidos) {
  const tem = new Set(conhecidos.map(s => s.id)), produto = new Set(Object.values(L).map(x => `awdigital.pt/${x[1]}`).concat("awdigital.pt/aegis", "awdigital.pt/funcionalidades"));
  return [...xml.matchAll(/<loc>\s*https:\/\/awdigital\.pt(\/[\w/-]+\/)\s*<\/loc>/g)].map(m => ({ host: "awdigital.pt", caminho: m[1], id: ("awdigital.pt" + m[1]).slice(0, -1), grupo: "site" }))
    .filter(s => !tem.has(s.id) && !produto.has(s.id));
}
const limpo = (d) => { const h = String(d || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/?#].*$/, ""); return /^(?=.{4,100}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,20}$/.test(h) ? h : ""; };
function clientes(pedidos, conhecidos) {
  const tem = new Set(conhecidos.map(s => s.host));
  return [...new Set(pedidos.map(p => limpo((p.dominio || {}).nome || (p.dominioCliente || {}).nome)).filter(h => h && !tem.has(h)))].map(h => ({ host: h, id: h, grupo: "cliente", cliente: true }));
}
/* Junta o que apareceu de novo à lista guardada. Um site só entra depois de abrir uma vez, para não avisar de um que ainda não está no ar.
   O que sair da origem deixa de ser vigiado passado um dia: até lá, se foi alguém que o apagou, o aviso já saiu. */
async function atualizar(antes, fontes, base, f) {
  const { abrir, agora = Date.now() } = f, lista = { sites: [...(antes.sites || [])], apps: [...(antes.apps || [])] }, novos = [];
  const vistos = { sites: null, apps: null };
  if (fontes.L) {
    vistos.apps = apps(fontes.L, base.APPS);
    if (fontes.sitemap && fontes.pedidos) vistos.sites = [...paginas(fontes.sitemap, fontes.L, base.SITES), ...clientes(fontes.pedidos, base.SITES)];
  }
  for (const t of ["sites", "apps"]) {
    if (!vistos[t]) continue; // a origem não respondeu: fica tudo como estava
    const agoraHa = new Map(vistos[t].map(x => [x.id, x])), fixos = new Set(base[t === "sites" ? "SITES" : "APPS"].map(x => x.id));
    lista[t] = lista[t].filter(x => !fixos.has(x.id)).map(({ falta, ...x }) => agoraHa.has(x.id) ? x : { ...x, falta: falta || agora }).filter(x => !x.falta || agora - x.falta < DIA);
    for (const x of vistos[t]) {
      if (lista[t].some(y => y.id === x.id) || lista[t].length >= MAX) continue;
      if (t === "sites") {
        let p; try { p = await abrir("https://" + x.host + (x.caminho || "/")); } catch (e) { continue; }
        const nome = p.estado === 200 ? nomeDaPagina(p.html) : ""; if (!nome) continue;
        x.nome = x.marca = nome;
      }
      lista[t].push(x); novos.push(x);
    }
  }
  return { lista, novos };
}
module.exports = { atualizar, transferencias, nomeDaPagina, apps, paginas, clientes, limpo };

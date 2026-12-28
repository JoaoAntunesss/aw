/* Contas novas nas apps (AWplayer, Cockpit e Freezer).
   1. Quem apaga a conta e volta com o mesmo email não ganha outro dia grátis: herda a data da primeira conta.
      Se já pagava e o email está confirmado, herda também a subscrição, para não pagar duas vezes.
   2. O texto do aviso que chega ao Telegram e à app da AW em cada registo. */

// a mesma caixa de correio escrita de outra maneira: ana+teste@gmail.com e a.n.a@gmail.com são ana@gmail.com
function chaveEmail(email) {
  const [nome, dom] = String(email || "").toLowerCase().trim().split("@");
  if (!nome || !dom) return "";
  const base = nome.split("+")[0] || nome, g = dom === "gmail.com" || dom === "googlemail.com";
  return (g ? base.replace(/\./g, "") : base) + "@" + (g ? "gmail.com" : dom);
}

// outras contas da mesma pessoa nesta app
async function contasAnteriores(col, uid, email) {
  const chave = chaveEmail(email);
  if (!chave) return [];
  const r = await Promise.all([col.where("email", "==", email).limit(20).get(), col.where("chave", "==", chave).limit(20).get()]);
  const m = new Map();
  r.forEach(s => s.docs.forEach(d => { if (d.id !== uid) m.set(d.id, { id: d.id, ref: d.ref, ...d.data() }); }));
  return [...m.values()];
}

// dados com que nasce uma conta nova
function contaNova({ email, verificado, inicio, agora, antes }) {
  const ini = Math.min(agora, Math.max(agora - 30 * 86400e3, Number(inicio) || agora));
  const d = { email, chave: chaveEmail(email), inicio: Math.min(ini, ...antes.map(x => Number(x.inicio) || ini)) };
  if (antes.length) d.repetida = true;
  const sub = verificado && antes.filter(x => x.sub && x.email === email).sort((a, b) => (b.ate || 0) - (a.ate || 0))[0];
  if (sub) { d.sub = String(sub.sub); d.cliente = String(sub.cliente || ""); d.subVisto = 0; }
  return { d, de: sub || null };
}

const APPS = { player: "AWplayer", app_cockpit: "Cockpit", app_freezer: "Freezer" };
const MAX_DIA = 30; // avisos por dia; a partir daí só no painel

function textoRegisto(app, c, total) {
  const quem = String(c.email || "(sem email)").slice(0, 80);
  return [
    `${app}: ${c.repetida ? "conta que voltou" : "novo registo"}`,
    quem,
    c.sub ? "Já tinha subscrição, passou para a conta nova." : c.repetida ? "Já teve o dia grátis, por isso não recebe outro." : "Começou agora as 24 horas grátis.",
    total ? `${total} ${total === 1 ? "conta" : "contas"} nesta app.` : ""
  ].filter(Boolean).join("\n");
}

// quantos avisos já saíram hoje: "sim", "ultimo" (avisa que vai parar) ou "nao"
const podeAvisar = (n) => n < MAX_DIA ? "sim" : n === MAX_DIA ? "ultimo" : "nao";

module.exports = { chaveEmail, contasAnteriores, contaNova, textoRegisto, podeAvisar, APPS, MAX_DIA };

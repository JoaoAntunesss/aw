/* As mensagens do AW Aegis no Telegram. Cada aviso é um texto simples: a 1.ª linha é o título (com o emoji do nível),
   as linhas com "• " são o que fazer, uma linha com um endereço vira botão e o resto é a explicação. */
const PAINEL = "https://awdigital.pt/aegis/";
const NIVEIS = { "🚨": ["Urgente", 4], "🔴": ["Urgente", 3], "🟠": ["Atenção", 2], "🟡": ["A confirmar", 1], "🟢": ["Resolvido", 0], "🔵": ["Novo", 0] };
const h = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const hora = (t) => new Date(t).toLocaleTimeString("pt-PT", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" });
function duracao(ms) {
  const m = Math.max(1, Math.round(ms / 6e4)), H = Math.floor(m / 60), D = Math.floor(H / 24);
  return D ? `${D} ${D === 1 ? "dia" : "dias"}${H % 24 ? ` e ${H % 24} h` : ""}` : H ? `${H} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`;
}
function ler(texto) {
  const [primeira, ...resto] = texto.split("\n"), m = primeira.match(/^(\p{Extended_Pictographic})\uFE0F?\s*(.*)$/u), a = { emoji: m ? m[1] : "🟡", titulo: (m ? m[2] : primeira).replace(/\.$/, ""), corpo: [], passos: [], link: null };
  for (const l of resto) if (/^https?:\/\/\S+$/.test(l)) a.link = l; else if (l.startsWith("• ")) a.passos.push(l.slice(2)); else if (l) a.corpo.push(l);
  return a;
}
const bloco = (a) => `<b>${h(a.titulo)}</b>${a.corpo.length ? "\n" + h(a.corpo.join("\n")) : ""}`;
const passos = (l) => l.length ? `\n\n<b>O que fazer</b>\n${l.map((p, i) => `${i + 1}. ${h(p)}`).join("\n")}` : "";
/* Devolve as mensagens prontas a enviar. Se vários avisos do mesmo nível chegarem juntos, vão numa só. */
function mensagens(textos, agora = Date.now()) {
  const g = new Map(); for (const t of textos) { const a = ler(t), n = (NIVEIS[a.emoji] || NIVEIS["🟡"])[0]; if (!g.has(n)) g.set(n, []); g.get(n).push(a); }
  return [...g].map(([nome, l]) => {
    l.sort((a, b) => (NIVEIS[b.emoji] || [0, 1])[1] - (NIVEIS[a.emoji] || [0, 1])[1]);
    const so = l.length === 1, botoes = [{ text: "Abrir o Aegis", url: PAINEL }]; if (so && l[0].link) botoes.push({ text: "Ver mais", url: l[0].link });
    const meio = so ? bloco(l[0]) + passos(l[0].passos) : `<b>${l.length} avisos ao mesmo tempo</b>\n\n` + l.slice(0, 12).map(bloco).join("\n\n") + (l.length > 12 ? `\n\nE mais ${l.length - 12}, no painel.` : "") + passos([...new Set(l.flatMap(a => a.passos))].slice(0, 4));
    return envio(`${l[0].emoji} <b>AW Aegis</b> · ${nome}\n\n${meio}\n\n<i>Visto às ${hora(agora)}</i>`, botoes, ["Resolvido", "Novo", "A confirmar"].includes(nome));
  });
}
const envio = (text, botoes, calado) => ({ text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, disable_notification: !!calado, reply_markup: { inline_keyboard: [botoes] } });
/* Segunda-feira: primeiro o que está mal, depois os números, e a lista completa fechada (abre-se com um toque). */
const PROB = { baixo: "não abre", dominio: "domínio em falta", trocada: "página alterada", sumiu: "transferência em falta", assinatura: "assinatura errada", mudou: "ficheiro alterado" };
function semana(linhas) {
  const maus = linhas.filter(l => l.d.problema), ms = linhas.filter(l => l.s.host && !l.s.api).flatMap(l => (l.d.hist || []).filter(x => x >= 0));
  const datas = linhas.filter(l => l.d.dominio != null).map(l => [l.d.dominio, l.s.host]).sort((a, b) => a[0] - b[0]), prox = datas[0];
  let t = `${maus.length ? "🟠" : "🟢"} <b>AW Aegis</b> · Resumo da semana\n\n<b>${maus.length ? `${linhas.length - maus.length} de ${linhas.length} serviços bem` : `Os ${linhas.length} serviços estão bem`}</b>`;
  if (maus.length) t += `\n\n<b>Por resolver</b>\n${maus.map(({ s, d }) => `• ${h(s.nome)}: ${PROB[d.problema] || "com problema"}`).join("\n")}`;
  const n = []; if (ms.length) n.push(`Os sites respondem em ${Math.round(ms.reduce((a, b) => a + b, 0) / ms.length)} ms, em média`); if (prox) n.push(`O próximo domínio a renovar é ${h(prox[1])}, daqui a ${prox[0]} dias`);
  if (n.length) t += "\n\n" + n.join("\n");
  t += `\n\n<blockquote expandable><b>Todos os serviços</b>\n${linhas.map(({ s, d }) => `${d.problema ? "✗" : "✓"} ${h(s.nome)}`).join("\n")}</blockquote>`;
  return envio(t, [{ text: "Abrir o Aegis", url: PAINEL }], true);
}
/* Todas as manhãs, enviado por outro programa: diz que o Aegis está a trabalhar, ou que parou. g = o documento da gestão. */
function vida(g, agora = Date.now()) {
  const b = [{ text: "Abrir o Aegis", url: PAINEL }];
  if (!g || !g.agora || agora - g.agora > 35 * 6e4) return envio(`🔴 <b>AW Aegis</b> · Urgente\n\n<b>O Aegis parou</b>\n${g && g.agora ? `A última verificação foi há ${duracao(agora - g.agora)}.` : "Não há nenhuma verificação guardada."} Até voltar, ninguém está a vigiar os sites.\n\n<b>O que fazer</b>\n1. Ver a função vigiaSites na consola do Firebase\n2. Confirmar se há uma avaria geral em status.firebase.google.com`, b, false);
  const m = g.itens.filter(x => !x.ok);
  return envio(`${m.length ? "🟠" : "🟢"} <b>AW Aegis</b> · Sinal de vida\n\n${m.length ? `${g.itens.length - m.length} de ${g.itens.length} serviços bem. Por resolver:\n${m.map(x => `• ${h(x.nome)}: ${PROB[x.problema] || "com problema"}`).join("\n")}` : `Os ${g.itens.length} serviços estão bem.`}\n\n<i>Última verificação às ${hora(g.agora)}</i>`, b, true);
}
/* Dia 1: os relatórios do mês passado estão prontos. */
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const relatorios = (mes, nomes) => envio(`🟢 <b>AW Aegis</b> · Relatórios de ${MESES[+mes.slice(5) - 1]}\n\n${nomes.length ? `Já podes ver e enviar:\n${nomes.map(n => "• " + h(n)).join("\n")}` : "Ainda não há clientes para este mês."}`, [{ text: "Abrir os relatórios", url: PAINEL + "relatorio/?m=" + mes }], true);
module.exports = { vida, relatorios, mensagens, semana, duracao, ler };

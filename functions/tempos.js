/* Tempos de resposta do AW Aegis: quanto demorámos a dar por cada problema e a resolvê-lo.
   Conta sempre pelo pior: um problema começa na última vez em que o serviço foi visto bem. Guarda-se em vigia/_tempos. */
const DIA = 864e5, media = (l) => l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null;
/* linhas = [{ s, d }] da vigia. est = o guardado (ou vazio). */
function seguir(est, linhas, agora, escondido = () => false) {
  const e = est && est.ini ? est : { ini: agora, bem: {}, abertos: {}, feitos: [], pecas: {}, corrigidas: [] };
  for (const { s, d } of linhas) {
    if (!d.visto || d.visto < agora - 1000) continue; // não foi verificado nesta volta
    const a = e.abertos[s.id];
    if (d.avisado && !a) e.abertos[s.id] = { nome: s.nome, tipo: d.avisado, de: e.bem[s.id] || null, aviso: Math.max(d.desde || 0, e.bem[s.id] || 0) || d.visto, ...(escondido(s) ? { esc: 1 } : {}) };
    else if (!d.avisado && a) { e.feitos.push({ ...a, fim: d.visto }); delete e.abertos[s.id]; }
    if (!d.problema) e.bem[s.id] = d.visto;
  }
  e.feitos = e.feitos.filter(x => x.fim > agora - 180 * DIA).slice(-200);
  return e;
}
/* peças com falhas conhecidas: quando soubemos e quando deixaram de aparecer */
function pecas(e, nossas, agora) {
  const vivas = new Set(nossas.map(x => `${x.n}@${x.v}`));
  for (const k of vivas) if (!e.pecas[k]) e.pecas[k] = agora;
  for (const k in e.pecas) if (!vivas.has(k)) { e.corrigidas.push({ k, de: e.pecas[k], fim: agora }); delete e.pecas[k]; }
  e.corrigidas = e.corrigidas.slice(-100);
  return e;
}
function resumo(e, agora, publico) {
  const v = (x) => !publico || !x.esc, l = e.feitos.filter(x => v(x) && x.fim > agora - 90 * DIA), a = Object.values(e.abertos).filter(v);
  return { ini: e.ini, n: l.length, abertos: a.length, dar: media([...l, ...a].filter(x => x.de).map(x => Math.max(0, x.aviso - x.de))), resolver: media(l.map(x => x.fim - x.aviso)),
    ult: l.slice(-3).reverse().map(x => ({ nome: x.nome, t: x.aviso, dar: x.de ? x.aviso - x.de : null, resolver: x.fim - x.aviso })),
    ...(publico ? {} : { corrigidas: e.corrigidas.length, corrigir: media(e.corrigidas.map(x => x.fim - x.de)) }) };
}
module.exports = { seguir, pecas, resumo };

/* Tabela pequena para o AWplayer das boxes antigas: em que plataformas está cada título e o que está em alta.
   Junta os ficheiros do AWplayer (streaming.json, trending.json) num formato que a box lê depressa e com pouca memória.
   O nome é limpo exatamente como na app da box (Flix.norm); se mudares aqui, muda lá. */
const ORDEM = ["p-netflix", "p-hbo", "p-disney", "p-prime", "p-apple", "p-sky", "p-filmin", "p-paramount", "p-rtp", "p-opto", "p-tvi", "p-crunchy", "p-mubi", "p-rakuten", "p-pluto", "p-hayu", "p-filmbox", "p-plex"];
const LIXO = new Set(["4k", "uhd", "fhd", "hd", "sd", "multi", "legendado", "dublado", "pt", "vo"]), ARTIGO = new Set(["the", "a", "an", "o", "os", "as"]);
function limpar(nome) {
  const m = /^[A-Z]{2,3} *[:|-] */.exec(nome), s = (m && m[0].length < nome.length ? nome.slice(m[0].length) : nome).normalize("NFD");
  let r = 0, q = 0, w = "", palavras = 0, primeira = null; const o = [];
  for (let i = 0; i <= s.length; i++) {
    let c = i < s.length ? s[i] : " ";
    if (c === "(") r++; else if (c === ")") { if (r) r--; }
    if (c === "[") q++; else if (c === "]") { if (q) q--; }
    if (c >= "\u0300" && c <= "\u036f") continue;
    if (c >= "A" && c <= "Z") c = c.toLowerCase();
    const dentro = !r && !q;
    if (dentro && ((c >= "a" && c <= "z") || (c >= "0" && c <= "9"))) { w += c; continue; }
    if (w) { if (!/^(19|20)\d\d$/.test(w) && !LIXO.has(w)) { if (!palavras++) primeira = w; o.push(w); } w = ""; }
    if (dentro && c === "&") { palavras++; if (primeira === null) primeira = "and"; o.push("and"); }
  }
  if (palavras > 1 && ARTIGO.has(primeira)) o.shift();
  return o.join(" ");
}
const chave = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };
const ano = (y) => (y > 1900 && y < 2100 ? y : 0);
function tabela(streaming, trending) {
  const m = new Map();
  for (const [nomes, y, tipo, pl] of streaming.t || []) {
    const marca = pl.reduce((a, p) => { const i = ORDEM.indexOf(p); return i < 0 ? a : a | (1 << i); }, 0);
    if (!marca) continue;
    for (const n of new Set(nomes.map(limpar))) { if (!n) continue; const h = chave(tipo + n), k = h + "/" + ano(y); m.set(k, [h, (m.get(k) || [0, 0])[1] | marca, ano(y)]); }
  }
  const l = [...m.values()].sort((a, b) => a[0] - b[0]), t = [];
  for (const tipo of ["m", "s"]) (trending[tipo] || []).slice(0, 100).forEach(([nomes, y], i) => { for (const n of new Set(nomes.map(limpar))) if (n) t.push([chave(tipo + n), i, ano(y)]); });
  t.sort((a, b) => a[0] - b[0]);
  const b = Buffer.alloc(12 + l.length * 10 + t.length * 8); let p = 0;
  p = b.writeInt32BE(0x41574632, p); p = b.writeInt32BE(l.length, p);
  for (const [h, x, y] of l) { p = b.writeInt32BE(h, p); p = b.writeInt32BE(x, p); p = b.writeInt16BE(y, p); }
  p = b.writeInt32BE(t.length, p);
  for (const [h, i, y] of t) { p = b.writeInt32BE(h, p); p = b.writeInt16BE(i, p); p = b.writeInt16BE(y, p); }
  return b;
}
module.exports = { ORDEM, limpar, chave, tabela };

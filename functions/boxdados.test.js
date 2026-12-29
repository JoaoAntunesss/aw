const test = require("node:test"), a = require("node:assert"), d = require("./boxdados.js");
test("nomes limpos", () => {
  for (const [x, y] of [["Here (2024) [DE]", "here"], ["Tyler Perry's Duplicity - 2025", "tyler perry s duplicity"], ["PT - A Última Paragem (2021)", "ultima paragem"], ["Love & Hip Hop", "love and hip hop"], ["The", "the"], ["EN: 1917", ""], ["Orwell: 2+2=5 (2025)", "orwell 2 2 5"]]) a.equal(d.limpar(x), y);
});
test("tabela ordenada e legível", () => {
  const b = d.tabela({ t: [[["Zé", "Ze"], 2020, "m", ["p-netflix"]], [["Ze"], 2020, "m", ["p-hbo"]], [["B"], 2001, "s", ["p-plex", "nada"]], [["C"], 2001, "s", ["nada"]]] }, { m: [[["Ze"], 2020]], s: [] });
  a.equal(b.readInt32BE(0), 0x41574632); a.equal(b.readInt32BE(4), 2);
  const r = [0, 1].map(i => [b.readInt32BE(8 + i * 10), b.readInt32BE(12 + i * 10), b.readInt16BE(16 + i * 10)]);
  a.ok(r[0][0] < r[1][0]); a.deepEqual(r.find(x => x[0] === d.chave("mze")).slice(1), [3, 2020]); a.deepEqual(r.find(x => x[0] === d.chave("sb")).slice(1), [1 << 17, 2001]);
  a.equal(b.readInt32BE(28), 1); a.equal(b.length, 12 + 20 + 8);
});

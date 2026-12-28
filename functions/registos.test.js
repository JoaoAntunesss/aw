const t = require("node:test"), a = require("node:assert/strict");
const { chaveEmail, contasAnteriores, contaNova, textoRegisto, podeAvisar, MAX_DIA } = require("./registos.js");
const H = 3600e3, agora = 1_800_000_000_000;
const col = (docs) => ({ where: (k, _o, v) => ({ limit: () => ({ get: async () => ({ docs: docs.filter(d => d[k] === v).map(({ id, ...x }) => ({ id, ref: id, data: () => x })) }) }) }) });

t("a mesma caixa de correio dá a mesma chave", () => {
  a.equal(chaveEmail("A.na+x@Gmail.com"), "ana@gmail.com"); a.equal(chaveEmail("ana@googlemail.com"), "ana@gmail.com");
  a.equal(chaveEmail("a.na+x@sapo.pt"), "a.na@sapo.pt"); a.equal(chaveEmail(""), ""); a.equal(chaveEmail("sem-arroba"), "");
});
t("primeira conta: tem o dia grátis inteiro", () => {
  const { d } = contaNova({ email: "ana@gmail.com", verificado: true, inicio: agora, agora, antes: [] });
  a.equal(d.inicio, agora); a.equal(d.repetida, undefined);
});
t("apagou a conta e voltou com o mesmo email: não ganha outro dia", async () => {
  const antes = await contasAnteriores(col([{ id: "velha", email: "ana@gmail.com", inicio: agora - 200 * 24 * H }]), "nova", "ana@gmail.com");
  const { d } = contaNova({ email: "ana@gmail.com", verificado: true, inicio: agora, agora, antes });
  a.ok(d.inicio + 24 * H < agora); a.equal(d.repetida, true);
});
t("ana+1 também é a Ana", async () => {
  const antes = await contasAnteriores(col([{ id: "v", email: "ana@gmail.com", chave: "ana@gmail.com", inicio: 5 }]), "n", "ana+1@gmail.com");
  a.equal(antes.length, 1);
});
t("a própria conta e outras pessoas não contam", async () => {
  a.equal((await contasAnteriores(col([{ id: "n", email: "ana@gmail.com" }, { id: "r", email: "rui@gmail.com" }]), "n", "ana@gmail.com")).length, 0);
  a.equal((await contasAnteriores(col([{ id: "x", email: "" }]), "n", "")).length, 0);
});
t("quem pagava recupera a subscrição, só com o email confirmado e igual", () => {
  const antes = [{ id: "v", email: "ana@gmail.com", inicio: 5, sub: "sub_1", cliente: "cus_1", ate: 9 }];
  a.equal(contaNova({ email: "ana@gmail.com", verificado: true, agora, antes }).d.sub, "sub_1");
  a.equal(contaNova({ email: "ana@gmail.com", verificado: false, agora, antes }).d.sub, undefined);
  a.equal(contaNova({ email: "ana+1@gmail.com", verificado: true, agora, antes }).d.sub, undefined);
});
t("data inventada pelo aparelho não estica o período", () => {
  a.equal(contaNova({ email: "a@b.pt", inicio: agora + 99 * H, agora, antes: [] }).d.inicio, agora);
  a.equal(contaNova({ email: "a@b.pt", inicio: "lixo", agora, antes: [] }).d.inicio, agora);
});
t("texto do aviso e limite por dia", () => {
  a.match(textoRegisto("Freezer", { email: "ana@gmail.com" }, 12), /^Freezer: novo registo\nana@gmail\.com\n.*24 horas grátis\.\n12 contas nesta app\.$/);
  a.match(textoRegisto("Cockpit", { email: "x", repetida: true }, 1), /voltou[\s\S]*não recebe outro[\s\S]*1 conta /);
  a.deepEqual([podeAvisar(0), podeAvisar(MAX_DIA), podeAvisar(MAX_DIA + 1)], ["sim", "ultimo", "nao"]);
});

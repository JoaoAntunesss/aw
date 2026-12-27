/* Avisos no telemóvel (app da AW). Cada aparelho está em dispositivos/{código}, ligado à conta que o registou.
   Falhar um aviso nunca pode estragar o resto: quem chama não espera erros daqui. */
const corta = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s; };
const MORTOS = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"]);
async function enviar(admin, uids, { titulo, texto, onde = "projeto", grupo = "aw" }) {
  try {
    uids = [...new Set(uids.filter(Boolean))].slice(0, 10); if (!uids.length) return 0;
    const L = (await admin.firestore().collection("dispositivos").where("uid", "in", uids).limit(100).get()).docs; if (!L.length) return 0;
    const r = await admin.messaging().sendEachForMulticast({ tokens: L.map(d => d.id), android: { priority: "high", ttl: 864e5 }, data: { titulo: corta(titulo, 80), texto: corta(texto, 300), onde: String(onde), grupo: String(grupo) } });
    await Promise.all(r.responses.map((x, i) => !x.success && MORTOS.has(x.error && x.error.code) ? L[i].ref.delete() : null));
    return r.successCount;
  } catch (e) { console.error("push", e.message); return 0; }
}
const daEquipa = async (admin) => { try { return (await admin.firestore().collection("admins").limit(10).get()).docs.map(d => d.id); } catch (e) { console.error("push", e.message); return []; } };
module.exports = { enviar, daEquipa, corta };

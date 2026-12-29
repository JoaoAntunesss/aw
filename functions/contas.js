/* Contas de cliente das apps, geridas no painel da AW (só administradores).
   Servem para quem não consegue fazer isto sozinho: a AW cria a conta, põe uma palavra-passe nova e mete a lista.
   Só mexe em contas @awdigital.pt, que são criadas por nós. As contas com email próprio ficam de fora.
   A lista fica cifrada na conta exatamente como a app a guarda (src/25-cloud-sync.js do AWplayer). */
const { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv } = require("crypto");
const DOMINIO = "@awdigital.pt";

class Erro extends Error { constructor(codigo, texto) { super(texto); this.codigo = codigo; } }
const mau = (t) => new Erro("invalid-argument", t);

// "user1" ou "user1@awdigital.pt"; qualquer outro domínio é recusado
function utilizador(x) {
  const s = String(x || "").toLowerCase().trim(), nome = s.endsWith(DOMINIO) ? s.slice(0, -DOMINIO.length) : s;
  if (!/^[a-z0-9](?:[a-z0-9._-]{0,28}[a-z0-9])?$/.test(nome)) throw mau("Utilizador inválido: usa só letras sem acentos, números, ponto ou hífen.");
  return nome + DOMINIO;
}
function palavra(x) {
  if (typeof x !== "string" || x.length < 6 || x.length > 64) throw mau("A palavra-passe precisa de 6 a 64 caracteres.");
  if (/^\s|\s$/.test(x)) throw mau("A palavra-passe não pode começar nem acabar com um espaço.");
  return x;
}
const texto = (x, n) => String(x == null ? "" : x).trim().slice(0, n);
/* A lista que vem do formulário. Sem palavra-passe nova, fica a que já lá estava, se for o mesmo servidor e utilizador. */
function lista(x, antiga) {
  const o = x || {}, nome = texto(o.nome, 60) || "TV";
  if (o.tipo === "m3u") {
    const url = texto(o.url, 1500);
    if (!/^https?:\/\/\S+$/i.test(url)) throw mau("O link da lista tem de começar por http:// ou https://.");
    return { name: nome, type: "m3u", url };
  }
  let server = texto(o.server, 300).replace(/\/+$/, "");
  if (server && !/^https?:\/\//i.test(server)) server = "http://" + server;
  if (!/^https?:\/\/[^\s/]+\S*$/i.test(server)) throw mau("Falta o servidor da lista.");
  const user = texto(o.user, 200);
  if (!user) throw mau("Falta o utilizador da lista.");
  const mesma = antiga && antiga.type === "xtream" && antiga.server === server && antiga.user === user;
  const pass = o.pass ? String(o.pass).slice(0, 200) : mesma ? antiga.pass || "" : "";
  if (!pass) throw mau("Falta a palavra-passe da lista.");
  return { name: nome, type: "xtream", server, user, pass };
}

/* cifra igual à da app: PBKDF2 do uid, AES-256-GCM, "iv.dados" em base64 */
const chave = (uid) => pbkdf2Sync(uid + "|AntunesPlayer.sync.v1", "AntunesPlayer-salt-v1", 120000, 32, "sha256");
function fechar(obj, k) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", k, iv);
  return iv.toString("base64") + "." + Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final(), c.getAuthTag()]).toString("base64");
}
function abrir(s, k) {
  const [a, b] = String(s).split("."), d = Buffer.from(b, "base64"), c = createDecipheriv("aes-256-gcm", k, Buffer.from(a, "base64"));
  c.setAuthTag(d.subarray(-16));
  return JSON.parse(Buffer.concat([c.update(d.subarray(0, -16)), c.final()]).toString("utf8"));
}
// o que o painel mostra: nunca a palavra-passe da lista
const mostrar = (s) => s.type === "xtream" ? { id: s.id, nome: s.name, tipo: "xtream", server: s.server, user: s.user } : { id: s.id, nome: s.name, tipo: "m3u", url: s.url || "" };

/* f = { auth, ref(uid), gratis: { ler(), juntar(email) }, agora() } */
function gestor(f) {
  const conta = async (email) => {
    try { return await f.auth().getUserByEmail(email); }
    catch (e) { if (e.code === "auth/user-not-found") throw new Erro("not-found", "Essa conta já não existe."); throw e; }
  };
  const ler = async (uid) => { const v = (await f.ref(uid).get()).val(); return v && v.d ? { t: v.t || 0, dados: abrir(v.d, chave(uid)) } : { t: 0, dados: null }; };
  /* muda só as listas; favoritos, perfis e progresso voltam como vieram. Se a box gravar ao mesmo tempo, recomeça. */
  const mudar = async (uid, fn) => {
    for (let i = 0; i < 4; i++) {
      const { t, dados } = await ler(uid), d = dados || { favs: [], lists: [], set: {} };
      const sources = fn((d.sources || []).slice()), novo = { d: fechar({ ...d, sources }, chave(uid)), t: Math.max(f.agora(), t + 1), dev: "painelaw" };
      const r = await f.ref(uid).transaction((v) => v === null || (v.t || 0) === t ? novo : undefined);
      if (r.committed) return sources;
    }
    throw new Erro("aborted", "A conta estava a ser usada. Tenta outra vez.");
  };
  return {
    async listar() {
      const G = await f.gratis.ler(), l = []; let p;
      do { const r = await f.auth().listUsers(1000, p); l.push(...r.users); p = r.pageToken; } while (p);
      return { contas: l.filter(u => (u.email || "").endsWith(DOMINIO)).map(u => ({ email: u.email, criada: +new Date(u.metadata.creationTime) || 0, entrou: +new Date(u.metadata.lastSignInTime) || 0, gratis: G.includes(u.email) })).sort((a, b) => b.criada - a.criada) };
    },
    async criar(x) {
      const email = utilizador(x.utilizador), password = palavra(x.palavra), l = x.lista ? lista(x.lista) : null;
      let u;
      try { u = await f.auth().createUser({ email, password, emailVerified: true }); }
      catch (e) { if (e.code === "auth/email-already-exists") throw new Erro("already-exists", "Já existe uma conta com esse utilizador."); throw e; }
      if (x.gratis) await f.gratis.juntar(email);
      if (l && f.ref) await mudar(u.uid, () => [{ id: "s" + f.agora().toString(36), ...l }]);
      return { email };
    },
    async senha(x) {
      const email = utilizador(x.utilizador), password = palavra(x.palavra);
      await f.auth().updateUser((await conta(email)).uid, { password });
      return { email };
    },
    async listas(x) { const u = await conta(utilizador(x.utilizador)); return { listas: (((await ler(u.uid)).dados || {}).sources || []).map(mostrar) }; },
    async guardar(x) {
      const u = await conta(utilizador(x.utilizador));
      const r = await mudar(u.uid, (s) => {
        const i = x.id ? s.findIndex(y => y.id === x.id) : -1;
        if (x.id && i < 0) throw new Erro("not-found", "Essa lista já não está na conta.");
        const n = lista(x.lista, s[i]);
        if (i < 0) return [...s, { id: "s" + f.agora().toString(36), ...n }];
        const { url, server, user, pass, text, ...resto } = s[i]; // guarda o guia e o resto que a app lá pôs
        s[i] = { ...resto, ...n }; return s;
      });
      return { listas: r.map(mostrar) };
    },
    async tirar(x) { const u = await conta(utilizador(x.utilizador)); return { listas: (await mudar(u.uid, (s) => s.filter(y => y.id !== x.id))).map(mostrar) }; }
  };
}
const ACOES = ["listar", "criar", "senha", "listas", "guardar", "tirar"];
const ACOES_APP = ["listar", "criar", "senha"]; // Cockpit e Freezer não têm listas
module.exports = { ACOES_APP, utilizador, palavra, lista, chave, fechar, abrir, mostrar, gestor, Erro, ACOES, DOMINIO };

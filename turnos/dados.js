// Onde vivem os dados do AW Turnos. Dois modos com a mesma forma: demonstração (só neste navegador) e a sério (Firebase).
// Tudo o que se grava é um mapa { caminho: valor } dentro da equipa; null apaga.
export const CFG = { apiKey: 'AIzaSyBERdxp6p3bx_ADEOeoBgx80A-r4pZcnco', authDomain: 'aw-sites-e31c3.firebaseapp.com', projectId: 'aw-sites-e31c3', appId: '1:235001912200:web:6c32f43eefaef83785783d', databaseURL: 'https://aw-sites-e31c3-default-rtdb.europe-west1.firebasedatabase.app' };
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
export const novoId = (n = 12) => { const a = 'abcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(n)); return [...r].map(x => a[x % 32]).join(''); };
const copia = x => x === undefined ? null : JSON.parse(JSON.stringify(x));
export const ler = (o, c) => c.split('/').reduce((x, k) => x == null ? undefined : x[k], o);
export function aplicar(o, m) {
  for (const [c, v] of Object.entries(m)) {
    const ks = c.split('/'), pais = []; let x = o;
    for (const k of ks.slice(0, -1)) { pais.push([x, k]); if (x[k] == null || typeof x[k] !== 'object') x[k] = {}; x = x[k]; }
    if (v === null) delete x[ks.at(-1)]; else x[ks.at(-1)] = copia(v);
    for (const [p, k] of pais.reverse()) if (p[k] && typeof p[k] === 'object' && !Object.keys(p[k]).length) delete p[k];
  }
  return o;
}

/* ---------- demonstração ---------- */
export function demo(exemplo, avisa) {
  const CH = 'aw-turnos-demo-2'; let D = null, eu = 'u1';
  try { D = JSON.parse(localStorage.getItem(CH)); } catch { }
  if (!D || !D.info) D = exemplo();
  const estado = () => ({ ...copia(D), eu: { uid: eu, pid: (D.membros[eu] || {}).pid, admin: !!(D.admins || {})[eu] } });
  const diz = () => { try { localStorage.setItem(CH, JSON.stringify(D)); } catch { } avisa(estado()); };
  return { demo: true, abre: diz, async grava(m) { const n = aplicar(copia(D), m); if (!Object.keys(n.admins || {}).length) throw Error('ultimo-admin'); D = n; diz(); }, comoQuem(u) { eu = u; diz(); }, repor() { D = exemplo(); eu = 'u1'; diz(); }, fecha() { } };
}

/* ---------- a sério ---------- */
let F = null;
export async function firebase() {
  if (F) return F;
  const [{ initializeApp }, A, B] = await Promise.all(['app', 'auth', 'database'].map(x => import(`${SDK}firebase-${x}.js`)));
  const app = initializeApp(CFG), auth = A.getAuth(app), db = B.getDatabase(app), T = window.AWT_TESTE; // só os testes ligam o simulador
  if (T && location.hostname === 'localhost') { A.connectAuthEmulator(auth, `http://localhost:${T.auth}`, { disableWarnings: true }); B.connectDatabaseEmulator(db, 'localhost', T.db); }
  const r = c => B.ref(db, 'turnos/' + c), val = async c => (await B.get(r(c))).val();
  let ligado = false; B.onValue(B.ref(db, '.info/connected'), s => { ligado = s.val() === true; });
  const espera = async () => { for (let i = 0; i < 40 && !ligado; i++) await new Promise(ok => setTimeout(ok, 100)); if (!ligado) throw Error('sem-rede'); };
  F = {
    conta: f => A.onAuthStateChanged(auth, f), entrar: (e, p) => A.signInWithEmailAndPassword(auth, e, p), criar: (e, p) => A.createUserWithEmailAndPassword(auth, e, p),
    esqueci: e => A.sendPasswordResetEmail(auth, e), sair: () => A.signOut(auth), uid: () => auth.currentUser && auth.currentUser.uid,
    async equipas() { return Object.keys(await val('contas/' + F.uid()) || {}); },
    async podeCriar() { try { return await val('criadores/' + F.uid()) === true; } catch { return false; } },
    convite: (eq, c) => val(`eq/${eq}/convites/${c}`),
    async criaEquipa(nome, quem, entra) {
      await espera(); const eq = novoId(), pid = novoId(8), u = F.uid();
      await B.set(r('eq/' + eq), { info: { nome, conta: 'uteis', m: 1, t: 1 }, admins: { [u]: true }, membros: { [u]: { pid } }, pessoas: { [pid]: { n: quem, f: '', h: 40, fd: 22, o: 0, x: !entra, u } } });
      await B.set(r(`contas/${u}/${eq}`), true); return eq;
    },
    async aceita(eq, cod, c) {
      await espera(); const u = F.uid(), m = { [`membros/${u}`]: { pid: c.pid, conv: cod }, [`pessoas/${c.pid}/u`]: u, [`convites/${cod}`]: null }; if (c.adm) m[`admins/${u}`] = true;
      await B.update(r('eq/' + eq), m); await B.set(r(`contas/${u}/${eq}`), true);
    },
    async esquece(eq) { await B.set(r(`contas/${F.uid()}/${eq}`), null); },
    abre(eq, desde, avisa, falha) {
      const u = F.uid(), S = { eq }; let solta = [], modo = null, t, vivo = true; const vi = new Set();
      const liga = (k, q, n) => { const id = k + (n || ''); solta.push(B.onValue(q, s => { vi.add(id); if (n) (S['_' + k] ||= {})[n] = s.val() || {}; else S[k] = s.val() || {}; clearTimeout(t); t = setTimeout(junta, 15); }, e => { if (vivo) falha(e); })); };
      const partes = ['info', 'pessoas', 'pub', 'ferias'];
      const junta = () => { if (!vivo || !partes.every(k => vi.has(k)) || (modo ? !['rasc', 'ped', 'membros', 'convites'].every(k => vi.has(k)) : !(vi.has('peda') && vi.has('pedb')))) return;
        const { _ped, ...o } = S; if (!modo) { o.ped = { ...(_ped || {}).a, ...(_ped || {}).b }; o.rasc = {}; o.membros = {}; o.convites = {}; } avisa({ ...copia(o), eu: { uid: u, pid: S.meu.pid, admin: modo } }); };
      const c = k => r(`eq/${eq}/${k}`);
      const prende = () => { solta.forEach(f => f()); solta = []; vi.clear(); delete S._ped;
        liga('info', c('info')); liga('pessoas', c('pessoas')); liga('ferias', c('ferias')); liga('pub', B.query(c('pub'), B.orderByKey(), B.startAt(desde)));
        if (modo) { liga('rasc', B.query(c('rasc'), B.orderByKey(), B.startAt(desde))); liga('ped', c('ped')); liga('membros', c('membros')); liga('convites', c('convites')); }
        else { liga('ped', B.query(c('ped'), B.orderByChild('pid'), B.equalTo(S.meu.pid)), 'a'); liga('ped', B.query(c('ped'), B.orderByChild('com'), B.equalTo(S.meu.pid)), 'b'); } };
      let fim = () => { }, fim2 = () => { };
      fim2 = B.onValue(c('membros/' + u), s => { if (!s.exists()) return falha(Error('fora')); S.meu = s.val(); fim();
        fim = B.onValue(c('admins'), a => { S.admins = a.val() || {}; const n = !!S.admins[u]; if (n !== modo) { modo = n; prende(); } else junta(); }, e => { if (vivo) falha(e); }); }, falha);
      return { eq, async grava(m) { await espera(); await B.update(r('eq/' + eq), m); }, async apaga() { await espera(); vivo = false; await B.set(r('eq/' + eq), null); }, fecha() { vivo = false; clearTimeout(t); fim(); fim2(); solta.forEach(f => f()); } };
    }
  };
  return F;
}

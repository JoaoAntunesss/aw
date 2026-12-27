/* Raio-X do teu site. O servidor lê a página e devolve o resultado; aqui só se mostra. Tudo o que vem de fora entra como texto. */
const API='https://europe-west1-aw-sites-e31c3.cloudfunctions.net/raioX',$=i=>document.getElementById(i);
const Z={cadeado:'Cadeado',telemovel:'Telemóvel',rapidez:'Rapidez',google:'Google',contacto:'Contacto',email:'Email'},ORD={mal:0,med:1,info:2,bem:3},EST={bem:'Está bem',med:'A melhorar',mal:'A corrigir',info:'Não se vê'};
const D={bem:'M4 10.5l4 4 8-9',med:'M10 4v8M10 16h.01',mal:'M5 5l10 10M15 5L5 15',info:'M4 10h12'};
const ERR={invalido:'Isso não parece um endereço de site. Escreve, por exemplo, oteunegocio.pt.',naoexiste:'Não encontrei esse endereço. Confirma se está bem escrito. Se estiver, o domínio não está ligado a nenhum site.',naoabre:'O site não abriu. Se também não abrir no teu telemóvel, está em baixo: fala com quem o aloja.',recusou:'O site não deixou o nosso servidor entrar, por isso não lhe dou nota. Não quer dizer que esteja mal: há proteções que bloqueiam visitas automáticas.',estado:'O endereço responde, mas a página dá erro. Confirma se é mesmo este.',naopagina:'Esse endereço abre um ficheiro, não uma página.',limite:'Já fizeste muitos raios-X seguidos. Espera dez minutos e tenta outra vez.',falhou:'Algo correu mal do nosso lado. Tenta outra vez daqui a um minuto.'};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const corta=(t,n)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t;
const icone=c=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 20 20');s.setAttribute('aria-hidden','true');p.setAttribute('d',D[c]);s.append(p);return s};
let vez=0;
function limpa(){$('res').hidden=true;$('nota').hidden=true;document.querySelectorAll('.chapa [data-z]').forEach(g=>{delete g.dataset.c});$('xt').textContent='Título do site'}
function aviso(t,e){$('av').textContent=t;$('av').className=e?'e':''}
function linha(l){const li=el('li'),z=el('p','z '+l.c),a=el('div'),f=el('div','fz');z.append(icone(l.c),el('b','',Z[l.z]),el('span','sr',': '+EST[l.c]));a.append(el('h3','',l.t),el('p','',l.d));li.append(z,a);if(l.f){f.append(el('b','','Como se resolve'),el('p','s',l.f));li.append(f)}li.dataset.zona=l.z;return li}
function mostra(r){
  const n=String(r.nota).replace('.',','),fr=r.nota>=8.5?'Está em boa forma':r.nota>=6.5?'Está bem, com falhas':r.nota>=4.5?'Precisa de cuidados':'Precisa de ajuda',tr=r.linhas.filter(l=>l.c==='mal'||l.c==='med'),ok=r.linhas.filter(l=>l.c==='bem'),inf=r.linhas.filter(l=>l.c==='info');
  $('xu').textContent=corta(r.site,34);$('xt').textContent=corta(r.titulo||'Sem título',20);
  document.querySelectorAll('.chapa [data-z]').forEach(g=>{const l=r.linhas.filter(x=>x.z===g.dataset.z&&x.c!=='info');if(l.length)g.dataset.c=l.reduce((a,x)=>ORD[x.c]<ORD[a]?x.c:a,'bem')});
  $('nn').textContent=n;$('nt').textContent=fr;$('nota').hidden=false;$('chapa').dataset.e='feito';$('ct').textContent=`Raio-X de ${r.site}: nota ${n} em 10`;
  const R=$('res');R.textContent='';const cb=el('div','cabr'),t=el('div'),bs=el('div','bs');t.append(el('h2','',tr.length?(tr.length===1?'Há uma coisa a tratar':`Há ${tr.length} coisas a tratar`):'Não encontrei nada a corrigir'),el('p','s',`${r.site} teve ${n} em 10. As que pesam mais estão primeiro.`));
  const c=el('button','bt o','Copiar link do resultado');c.type='button';c.onclick=()=>navigator.clipboard.writeText(location.origin+location.pathname+'#'+r.site).then(()=>{c.textContent='Link copiado'},()=>{c.textContent='Copia o endereço da barra'}).finally(()=>setTimeout(()=>c.textContent='Copiar link do resultado',2200));
  const app=typeof window.partilhar==='function',p=el('button','bt o',app?'Partilhar':'Guardar em PDF');p.type='button';p.onclick=()=>app?window.partilhar(`O raio-X de ${r.site}: nota ${n} em 10`,'https://awdigital.pt/raio-x/#'+r.site):print();bs.append(c,p);cb.append(t,bs);R.append(cb);
  const ul=el('ul','li');[...tr,...inf].forEach(l=>ul.append(linha(l)));if(ul.children.length)R.append(ul);
  if(ok.length){const d=el('details'),u=el('ul','li');d.append(el('summary','',ok.length===1?'Ver o que está bem':`Ver as ${ok.length} coisas que estão bem`));ok.forEach(l=>u.append(linha(l)));d.append(u);d.open=!tr.length;R.append(d)}
  const ct=el('div','cta'),cx=el('div'),a=el('a','bt',tr.length?'Pedir ajuda':'Ver o AW Aegis');cx.append(el('h2','',tr.length?'Queres que tratemos disto?':'Queres que continue assim?'),el('p','s',tr.length?'Montamos-te um site novo, já com tudo isto resolvido. Vês antes de pagar.':'O AW Aegis vigia os sites que montamos e avisa se algum falhar.'));a.href=tr.length?'../#pedir':'../aegis/';ct.append(cx,a);R.append(ct);
  R.hidden=false;aviso('');history.replaceState(null,'','#'+r.site);
}
function falha(r){$('chapa').dataset.e='vazia';if(r.erro==='rede'){aviso(`Isso é uma página no ${r.rede}, não um site teu. As redes ajudam, mas quem manda lá são eles. `);const a=el('a','','Vê como ficava o teu próprio site');a.href='../#templates';$('av').append(a)}else aviso(ERR[r.erro]||ERR.falhou,true)}
async function ver(s){
  s=s.trim();limpa();if(!s){$('chapa').dataset.e='vazia';aviso('Escreve primeiro o endereço do site.',true);$('u').focus();return}
  const eu=++vez,b=$('b');b.disabled=true;$('chapa').dataset.e='ler';$('xu').textContent=corta(s.replace(/^https?:\/\/(www\.)?/i,'').replace(/\/.*$/,''),34);aviso('A ver o site. Demora uns segundos.');
  let r;try{const q=await Promise.all([fetch(API,{method:'POST',body:s.replace(/[?#].*$/,''),signal:AbortSignal.timeout(45000)}).then(x=>x.json()),new Promise(k=>setTimeout(k,900))]);r=q[0]}catch(e){r={erro:navigator.onLine===false?'':'falhou'};if(!r.erro){r.erro='rede2';ERR.rede2='Estás sem internet. Liga-te e tenta outra vez.'}}
  if(eu!==vez)return;b.disabled=false;if(r.erro)return falha(r);mostra(r);if(innerWidth<901)$('chapa').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})
}
$('f').addEventListener('submit',e=>{e.preventDefault();ver($('u').value)});
$('chapa').addEventListener('click',e=>{const g=e.target.closest('[data-c]');if(!g)return;const l=document.querySelector(`[data-zona="${g.dataset.z}"]`);if(!l)return;const d=l.closest('details');if(d)d.open=true;l.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'})});
addEventListener('beforeprint',()=>document.querySelectorAll('details').forEach(d=>d.open=true));
const h=decodeURIComponent(location.hash.slice(1));if(h&&/^[\w.-]+$/.test(h)){$('u').value=h;ver(h)}

/* Check-up de automação: tudo se calcula aqui. Guarda as escolhas só neste navegador. */
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},SEM=52/12;
let S={neg:'salao',v:{},vh:''};try{const g=JSON.parse(localStorage.getItem('aw-automacao')||'null');if(g&&NEG[g.neg]&&g.v)S=Object.assign(S,g)}catch(e){}
const guarda=()=>{try{localStorage.setItem('aw-automacao',JSON.stringify(S))}catch(e){}};
const T=()=>NEG[S.neg].t.map((t,i)=>{const g=(S.v[S.neg]||{})[i]||{};return{...t,i,on:g.on??i<4,n:g.n??t.n,m:g.m??t.m}}),poe=(i,o)=>{const v=S.v[S.neg]=S.v[S.neg]||{};v[i]={...v[i],...o};guarda()};
const custo=t=>typeof t.c==='number'?extra(t.c):CUSTO[t.c];
/* minutos -> texto, arredondado ao quarto de hora porque é uma estimativa */
const horas=m=>{m=Math.round(m/15)*15;if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+' h'+(r&&h<10?' '+r:'')};
const euros=n=>new Intl.NumberFormat('pt-PT',{maximumFractionDigits:0}).format(n)+'\u00a0€';
const conta=()=>{const l=T().filter(t=>t.on&&t.n>0&&t.m>0).map(t=>({...t,g:t.n*t.m,a:t.n*t.m*t.p[0],b:t.n*t.m*t.p[1]}));return{l,g:l.reduce((s,t)=>s+t.g,0),a:l.reduce((s,t)=>s+t.a,0),b:l.reduce((s,t)=>s+t.b,0)}};
/* tipos */
for(const k in NEG){const b=el('button','',NEG[k].n);b.type='button';b.setAttribute('role','radio');b.dataset.k=k;$('tipos').append(b)}
const escolhe=k=>{S.neg=k;guarda();tarefas();pinta()};
$('tipos').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)escolhe(b.dataset.k)});
$('tipos').addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const K=Object.keys(NEG),k=K[(K.indexOf(S.neg)+d+K.length)%K.length];escolhe(k);$('tipos').querySelector(`[data-k=${k}]`).focus()});
/* tarefas */
function passo(t,campo,rot,max,inc){const w=el('div','ps'),id=`${campo}${t.i}`,l=el('label','',rot),i=el('input'),me=el('button','','−'),ma=el('button','','+');l.htmlFor=id;i.id=id;i.type='number';i.inputMode='numeric';i.min=0;i.max=max;i.value=t[campo];me.type=ma.type='button';me.setAttribute('aria-label',`Menos: ${rot}, ${t.t}`);ma.setAttribute('aria-label',`Mais: ${rot}, ${t.t}`);
  const v=n=>{n=Math.max(0,Math.min(max,Math.round(n)||0));poe(t.i,{[campo]:n});return n},anda=d=>{const a=+i.value||0,s=a>=30?5:inc;i.value=v(d>0?Math.floor(a/s)*s+s:Math.ceil(a/s)*s-s);linha(t.i);pinta()};me.onclick=()=>anda(-1);ma.onclick=()=>anda(1);i.oninput=()=>{v(+i.value);linha(t.i);pinta()};i.onblur=()=>{i.value=v(+i.value)};const c=el('div');c.append(me,i,ma);w.append(l,c);return w}
function linha(i){const t=T()[i];$('q'+i).textContent=t.on?horas(t.n*t.m)+' por semana':''}
function tarefas(){document.querySelectorAll('#tipos button').forEach(b=>{const o=b.dataset.k===S.neg;b.setAttribute('aria-checked',o);b.tabIndex=o?0:-1});const u=$('tar');u.textContent='';
  T().forEach(t=>{const li=el('li',t.on?'on':''),l=el('label','tt'),c=el('input'),x=el('span'),q=el('span','q');c.type='checkbox';c.checked=t.on;x.append(el('b','',t.t),el('i','',t.e));q.id='q'+t.i;l.append(c,x,q);const n=el('div','nn');n.append(passo(t,'n','Vezes por semana',400,1),passo(t,'m','Minutos de cada vez',240,1));n.hidden=!t.on;c.onchange=()=>{poe(t.i,{on:c.checked});n.hidden=!c.checked;li.classList.toggle('on',c.checked);linha(t.i);pinta()};li.append(l,n);u.append(li);linha(t.i)})}
/* mostrador: 160 marcas, uma por cada quarto de hora de uma semana de 40 horas */
const N=160,g=document.createElementNS('http://www.w3.org/2000/svg','g');$('svg').append(g);const M=Array.from({length:N},(_,i)=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path'),a=(i/N*360-90)*Math.PI/180,x=r=>`${(300+r*Math.cos(a)).toFixed(1)} ${(300+r*Math.sin(a)).toFixed(1)}`;p.setAttribute('d',`M${x(i%20?212:204)}L${x(276)}`);p.style.transitionDelay=i*3+'ms';g.append(p);return p});
function pinta(){const r=conta(),q=Math.min(N,Math.round(r.g/15)),v=Math.min(q,Math.round((r.a+r.b)/2/15)),mes=[r.a*SEM,r.b*SEM];M.forEach((p,i)=>p.setAttribute('class',i<v?'v':i<q?'g':''));
  const lo=Math.round(mes[0]/60),hi=Math.round(mes[1]/60);$('nh').textContent=!r.g?'0 h':hi<1?'< 1 h':lo===hi||!lo?hi+' h':`${lo} a ${hi} h`;$('nu').textContent='por mês para ti';
  $('dt').textContent=`De ${horas(r.g)} por semana em tarefas repetidas, podes recuperar entre ${horas(r.a)} e ${horas(r.b)}`;
  $('frase').textContent=!r.g?'Escolhe pelo menos uma tarefa.':r.g>2400?`Isto dá ${horas(r.g)} por semana, mais do que uma semana de trabalho. Confirma os números, ou divide por várias pessoas.`:`Gastas ${horas(r.g)} por semana nisto. Podes recuperar entre ${horas(r.a)} e ${horas(r.b)}.`;
  const o=$('passos');o.textContent='';const L=r.l.slice().sort((a,b)=>(b.a+b.b)-(a.a+a.b));let jaSite=false;L.forEach(t=>{const li=el('li'),a=el('div'),b=el('div','cu'),k=t.c==='modelo'&&jaSite?CUSTO.mesmo:custo(t);if(t.c==='modelo')jaSite=true;a.append(el('h3','',t.t),el('p','s',t.k));b.append(el('b','',k[0]),el('p','s',k[1]));const h=el('p','ho');h.append(el('b','',horas((t.a+t.b)/2*SEM)),el('span','','por mês'));li.append(h,a,b);o.append(li)});$('plano').hidden=!L.length;
  const vh=+String(S.vh).replace(',','.')||0;$('ve').textContent=vh&&r.g?`Entre ${euros(mes[0]/60*vh)} e ${euros(mes[1]/60*vh)} por mês em tempo teu.`:'';
  $('mail').href='mailto:awdigital.pt@gmail.com?subject='+encodeURIComponent('Check-up de automação')+'&body='+encodeURIComponent('Olá,\n\nFiz o check-up de automação e gostava da vossa opinião.\n\n'+resumo(L,r)+'\n\nO meu negócio chama-se: ')}
const resumo=(L,r)=>`${NEG[S.neg].n}\nTempo em tarefas repetidas: ${horas(r.g)} por semana\nPosso recuperar: entre ${horas(r.a*SEM)} e ${horas(r.b*SEM)} por mês\n\n`+L.map((t,i)=>`${i+1}. ${t.t}: ${t.n} vezes por semana, ${t.m} min. Solução: ${custo(t)[0].toLowerCase()}`).join('\n');
$('cp').onclick=()=>{const r=conta(),L=r.l.slice().sort((a,b)=>(b.a+b.b)-(a.a+a.b));navigator.clipboard.writeText(resumo(L,r)+'\n\nhttps://awdigital.pt/automacao/').then(()=>{$('cp').textContent='Resumo copiado'},()=>{$('cp').textContent='Não consegui copiar'}).finally(()=>setTimeout(()=>{$('cp').textContent='Copiar resumo'},2200))};
if(typeof window.partilhar==='function'){$('pdf').textContent='Partilhar';$('pdf').onclick=()=>{const r=conta();window.partilhar(`Posso recuperar entre ${horas(r.a*SEM)} e ${horas(r.b*SEM)} por mês`,'https://awdigital.pt/automacao/')}}else $('pdf').onclick=()=>print();
$('vh').value=S.vh;$('vh').oninput=e=>{S.vh=e.target.value;guarda();pinta()};tarefas();pinta();

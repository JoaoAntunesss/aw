/* O lado vermelho (como atacam), os testes para fazer no que é teu, e as salas que faltavam. */
const RED=[
[['Mapear','Fazem uma lista do que está à vista: domínios, páginas, emails, tecnologias. Tudo público, sem tocar em nada.'],['Escolher o elo fraco','Ninguém ataca a porta blindada se houver uma janela aberta. Procuram a camada que falta.']],
[['Aproveitar a pressa','Código feito depressa com IA repete os mesmos erros. Há quem procure só esses padrões.'],['Falar com a tua IA','Escondem instruções em páginas, ficheiros e emails, à espera que uma IA com acesso às tuas coisas as leia e obedeça.']],
[['Usar o que já saiu','Pegam nas palavras-passe de fugas antigas e experimentam-nas noutros sites.'],['Pedir a chave','Uma página igual à verdadeira e uma mensagem com pressa. Muitas vezes pedem também o código do segundo fator, em direto.']],
[['Fazer-se passar por ti','Sem DMARC, o nome do teu negócio aparece como remetente de uma fatura falsa.'],['Ir ao registo','Tentam convencer o apoio de quem registou o domínio de que são o dono.']],
[['Mudar o número','Trocam 101 por 102 no endereço e veem o que acontece. É dos testes mais simples e dos que mais rendem.'],['Falar com o servidor','Ignoram a página e enviam o pedido diretamente, com o que quiserem lá dentro.']],
[['Deixar robôs à procura','Percorrem repositórios públicos à procura de padrões que parecem chaves.'],['Ler o passado','Veem o histórico, onde ficam os segredos que alguém apagou “a tempo”.']],
[['Escrever onde não esperas','Põem código num nome, num comentário ou numa morada, e esperam que alguém o mostre.'],['Perguntar à base de dados','Se o texto entrar direto na pergunta à base de dados, muda a própria pergunta. Chama-se injeção de SQL.']],
[['Ler os avisos antes de ti','Quando uma falha é anunciada, comparam a versão antiga com a nova e percebem onde está.'],['Procurar versões','Muitos servidores dizem que versão usam. Basta juntar a lista à falha.']],
[['Cansar','Muitos pedidos ao mesmo tempo, vindos de aparelhos infetados em todo o mundo.'],['Dar a volta','Procuram o endereço verdadeiro do servidor, para lá chegarem sem passar pela firewall.']],
[['Fazer pouco barulho','Entram devagar e fora de horas, e usam contas verdadeiras para parecerem normais.'],['Apagar o rasto','Se os registos estiverem no mesmo sítio, apagam-nos. Por isso devem ir para outro lado.']]];
const TESTE=[
['Abre o teu site numa janela privada e escreve tudo o que se vê sem conta: emails, nomes, tecnologias e páginas esquecidas.','','lista'],
['Pede à IA que prove uma correção antiga. Volta atrás numa cópia, corre o teste e confirma que falha. Depois põe a correção e confirma que passa.','git stash\nnpm test\ngit stash pop\nnpm test',''],
['Antes de clicares num link estranho, desmonta-o no Kit e vê qual é o domínio verdadeiro.','','link'],
['Consulta o DMARC do teu domínio e cola a resposta no Kit.','nslookup -type=TXT _dmarc.o-teu-dominio.pt','dns'],
['Cola as regras da tua base de dados no Kit. Depois confirma à mão, com duas contas de teste.','','regras'],
['Procura no histórico ficheiros que nunca lá deviam ter estado, e cola um ficheiro de configuração no Kit.','git log --all --oneline -- "*.env" "*.keystore" "*.pem"','segredos'],
['Publica <b>teste</b> num formulário teu e vê se aparece a negrito. Se aparecer, qualquer código correria.','<b>teste</b>','cabecalhos'],
['Corre a verificação de peças na pasta do teu projeto.','npm audit --omit=dev',''],
['Vê os cabeçalhos de segurança do teu site. Não testes a firewall com avalanches de pedidos: podes deitar abaixo o teu site e o dos vizinhos.','curl.exe -I https://o-teu-site.pt','cabecalhos'],
['Faz a auditoria de 30 minutos do Kit e guarda o relatório. Repete daqui a um mês.','','lista']];

const codigo=(l)=>l.map((x,i)=>`<button type="button" class="li cod2" data-l="${i}"><b>Resposta ${i+1}</b><pre>${E(x[0])}</pre></button>`).join('');
const IA=[["// esconder o botão a quem não é dono\nif (pedido.dono !== eu.id) {\n  botaoVer.style.display = 'none';\n}",0,'Isto corre no navegador. Quem mudar o endereço continua a ver tudo.'],
["// confirmar no servidor\nif (pedido.dono !== sessao.pessoaId) {\n  return resposta(403);\n}\nreturn resposta(200, pedido);",1,'É esta. A comparação é feita no servidor, com a pessoa da sessão, e pára quando a resposta é não.'],
["// confirmar no servidor\nif (pedido.dono !== pedidoRecebido.pessoaId) {\n  return resposta(403);\n}\nreturn resposta(200, pedido);",0,'Parece igual, mas compara com um número que vem no próprio pedido. Quem ataca escreve lá o que quiser.']];
const PRIO=['Peça do servidor, nota 7,5, já usada em ataques','Peça do servidor, nota 9,1, sem ataques conhecidos','Programa do PC, nota 9,8, só abre ficheiros teus','Ferramenta de testes, nota 5,3, nem vai para o site'];

/* ---- terminal a fingir, usado nas missões ---- */
function terminal(r,{ola,cmds,sugere}){
  r.insertAdjacentHTML('beforeend',`<div class="term"><div class="tt" tabindex="0" role="log" aria-label="Terminal"></div><form><label class="sr" for="${sugere.id}">Comando</label><span aria-hidden="true">$</span><input id="${sugere.id}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="ajuda"><button>Correr</button></form><div class="sug">${sugere.l.map(x=>`<button type="button">${E(x)}</button>`).join('')}</div></div>`);
  const T=r.querySelector('.tt'),f=r.querySelector('form'),i=f.querySelector('input'),H=[];let h=0;
  const di=(x,c='')=>{const d=document.createElement('div');d.className=c;d.textContent=x;T.append(d);T.scrollTop=T.scrollHeight};
  const vai=v=>{v=v.trim().replace(/\s+/g,' ');if(!v)return;H.push(v);h=H.length;di('$ '+v,'eu');if(v==='limpar'){T.textContent='';return}const o=cmds(v.toLowerCase(),di);if(o)di(o)};
  f.onsubmit=e=>{e.preventDefault();vai(i.value);i.value=''};i.onkeydown=e=>{if(e.key==='ArrowUp'&&h>0){i.value=H[--h];e.preventDefault()}else if(e.key==='ArrowDown'){h=Math.min(H.length,h+1);i.value=H[h]||''}};
  r.querySelector('.sug').onclick=e=>{const b=e.target.closest('button');if(b)vai(b.textContent)};di(ola);return{di}}

Object.assign(LAB,{
0:{t:'Sala: sete camadas',d:'Primeiro sê o atacante: escolhe um ataque e desliga camadas até ele passar por todas. Depois sê o defensor e trava-o outra vez.',h:'<div class="at" role="group" aria-label="Escolhe um ataque"></div><ol class="cam"></ol><p class="res" role="status"></p>',
 f:(r,ok,av)=>{const on=CAM.map(()=>true);let a=0,passou=false;const A=r.querySelector('.at'),C=r.querySelector('.cam');A.innerHTML=AT.map((x,i)=>`<button type="button" data-i="${i}">${x[0]}</button>`).join('');C.innerHTML='<li class="raio" aria-hidden="true"></li>'+CAM.map((c,i)=>`<li data-c="${i}"><span>${c}</span><button type="button" data-t="${i}"></button></li>`).join('');
  const sim=()=>{const R=AT[a][1],p=CAM.findIndex((_,i)=>on[i]&&R[i]);[...A.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===a));C.querySelectorAll('[data-c]').forEach((l,i)=>{l.className=!on[i]?'off':i===p?'para':'';const b=l.querySelector('button');b.textContent=on[i]?'Desligar':'Ligar';b.setAttribute('aria-label',(on[i]?'Desligar ':'Ligar ')+CAM[i])});
   const f=C.querySelector(`[data-c="${p<0?6:p}"]`);C.querySelector('.raio').style.height=(f.offsetTop+(p<0?f.offsetHeight+6:f.offsetHeight/2-4)+10)+'px';r.querySelector('.res').innerHTML=p<0?'<b>Passou tudo.</b> Ninguém travou e ninguém deu por isso.':`<b>${p===6?'Não travou, mas deste por isso.':p===5?'Não travou, mas consegues recuperar.':'Travado: '+CAM[p]+'.'}</b> ${R[p].replace(/^Travado[^.]*\. /,'')}`;
   if(p<0){passou=true;av('Atacaste com sucesso. Agora defende: liga uma camada que o trave.')}else if(passou&&p<5){av('Viste os dois lados. Quanto mais camadas diferentes, mais trabalho tem quem ataca.');ok()}};
  A.onclick=e=>{const b=e.target.closest('button');if(b){a=+b.dataset.i;sim()}};C.onclick=e=>{const b=e.target.closest('[data-t]');if(b){on[b.dataset.t]=!on[b.dataset.t];sim()}};sim();new ResizeObserver(sim).observe(C)}},
1:{t:'Sala: apanha a IA em falso',d:'Pediste a três IAs que corrigissem a falha “um cliente vê o pedido de outro”. As três dizem que está seguro. Só uma está certa.',h:codigo(IA),f:escolhe(IA,'')},
7:{t:'Sala: por onde começas?',d:'Tens quatro alertas e uma tarde. Toca neles pela ordem em que os tratavas.',h:PRIO.map((x,i)=>[x,i]).sort((a,b)=>[2,0,3,1].indexOf(a[1])-[2,0,3,1].indexOf(b[1])).map(x=>`<button type="button" class="li" data-o2="${x[1]}">${x[0]}</button>`).join(''),
 f:(r,ok,av)=>{let k=0;const P=['Certo. Está exposta e há ataques a decorrer: é para hoje.','Certo. Exposta e muito grave: é a seguir, antes que apareçam ataques.','Certo. A nota assusta, mas ninguém lhe chega de fora. Esta semana.','Certo. Nem vai para o site. Fica para a próxima arrumação. A nota não decide sozinha.'];r.onclick=e=>{const b=e.target.closest('[data-o2]');if(!b||b.classList.contains('c'))return;if(+b.dataset.o2===k){b.classList.add('c');b.prepend((k+1)+'. ');av(P[k++]);if(k===4)ok()}else av('Ainda não. Pergunta: está exposta à internet, e já há ataques?')}}},
10:{t:'Missão final: a Pastelaria Aurora',d:'A dona contratou-te e assinou a autorização. Tens de encontrar a bandeira, que começa por AW{, e depois dizer-lhe o que corrigir. Escreve comandos ou toca nas sugestões.',h:'<div class="autz"><b>Autorização por escrito</b> Alvo: aurora.exemplo. Permitido: ver páginas e testar a entrada. Proibido: apagar, travar o site ou copiar dados de clientes.</div><div id="ctf"></div><div id="rel" hidden><h4>Relatório: que três correções pões em primeiro lugar?</h4><div class="lr"></div></div>',
 f:(r,ok,av)=>{let dentro=false;const cx=r.querySelector('#ctf'),rel=r.querySelector('#rel');
  const pg={'/':'Pastelaria Aurora. Encomendas, menu e área da equipa em /entrar.','/menu':'Pastel de nata 1,30 €. Bolo de aniversário por encomenda.','/robots.txt':'User-agent: *\nDisallow: /copia-antiga.txt\n# não mostrar nas pesquisas','/copia-antiga.txt':'Notas de quando mudámos o site:\n  equipa: joana\n  palavra-passe provisória: natas2024\n  (mudar depois!)','/entrar':'Entrada da equipa. Usa: entrar [nome] [palavra-passe]'};
  terminal(cx,{ola:'Ligado ao laboratório. Alvo autorizado: aurora.exemplo\nEscreve “ajuda” para veres os comandos.',sugere:{id:'ctfi',l:['ajuda','mapa','ver /robots.txt']},cmds:v=>{
   if(v==='ajuda')return'mapa                 páginas que o site mostra\nver [endereço]       abre uma página, por exemplo: ver /menu\nentrar [nome] [pp]   tenta a entrada da equipa\nlimpar               limpa o ecrã';
   if(v==='mapa')return'/\n/menu\n/entrar\nDica: muitos sites têm um ficheiro /robots.txt, com o que não querem nas pesquisas.';
   if(v.startsWith('ver ')){const p=v.slice(4);if(p==='/equipa'){if(!dentro)return'403. Só para a equipa.';rel.hidden=false;av('Bandeira encontrada. Num trabalho verdadeiro paravas aqui, sem abrir a lista de clientes. Agora o que mais vale: o relatório.');return'Bem-vinda, Joana.\nBANDEIRA: AW{a_autorizacao_vem_primeiro}\nHá aqui uma lista de clientes. A autorização não deixa copiá-la.'}return pg[p]||'404. Não existe.'}
   if(v.startsWith('entrar ')){const[,n,p]=v.split(' ');if(n==='joana'&&p==='natas2024'){dentro=true;return'Entraste como joana. O segundo fator não está ligado.\nAbre: ver /equipa'}return'Nome ou palavra-passe errados.'}
   return'Não conheço esse comando. Escreve “ajuda”.'}});
  const R=[['Apagar a cópia antiga e rever o que ficou publicado',1,'Certo. O robots.txt esconde das pesquisas, não de quem lê o ficheiro. Aliás, indicou o caminho.'],['Pôr mais uma linha no robots.txt',0,'Isso só dava mais uma pista. O robots.txt não protege nada.'],['Mudar a palavra-passe da Joana e terminar as sessões',1,'Certo. Esteve à vista, trata-se como perdida.'],['Ligar o segundo fator às contas da equipa',1,'Certo. Com ele, a palavra-passe sozinha não chegava.'],['Mudar as cores da página de entrada',0,'Fica bonita, mas entra-se na mesma.'],['Esconder o link para /entrar',0,'Quem ataca escreve o endereço à mão.']];
  const c=rel.querySelector('.lr');c.innerHTML=lin(10,R);escolhe(R,'Relatório entregue. É isto um hacker ético: autorização, provas, correções e nenhum estrago.')(c,ok,av)}}
});

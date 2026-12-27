/* Tarefas por negócio. n = vezes por semana, m = minutos de cada vez, p = parte que se recupera (de, até).
   c = quem resolve: gratis (a pessoa sozinha), modelo (já existe nos nossos sites), extra (preço fixo do site), medida (por orçamento). */
const CUSTO={gratis:['Grátis','Fazes tu, com uma ferramenta que já existe.'],modelo:['Site por 100\u00a0€','Já vem no nosso modelo. A manutenção, 15\u00a0€ por mês, é opcional.'],mesmo:['Incluído','No mesmo site, sem pagar mais.'],medida:['Por orçamento','Depende do que já usas. Dizemos o preço antes de começar.']};
const extra=p=>[p+'\u00a0€','É um extra do nosso site, pago uma vez.'];
const C={
 perguntas:{t:'Responder sempre às mesmas perguntas',e:'Preços, horário, morada, se há vaga.',n:35,m:3,p:[.4,.7],c:'gratis',k:'Escreve as respostas uma vez no WhatsApp Business, em Respostas rápidas, e liga a mensagem de ausência com o link do site.'},
 redes:{t:'Publicar nas redes todos os dias',e:'Escolher, escrever e pôr no ar.',n:5,m:25,p:[.35,.6],c:'gratis',k:'Prepara a semana de uma vez e agenda no Meta Business Suite. O tempo que se poupa é o de parar todos os dias.'},
 faturas:{t:'Passar faturas para uma folha',e:'Data, fornecedor e valor, uma a uma.',n:12,m:4,p:[.5,.8],c:'medida',k:'Fotografas ou reencaminhas a fatura, os campos são lidos e entram na tua folha. Tu só confirmas.'},
 contas:{t:'Fechar as contas do dia ou da semana',e:'Somar caixa, multibanco e marcações.',n:6,m:20,p:[.5,.75]},
 google:{t:'Pedir avaliações no Google',e:'Mandar o link a cada cliente.',n:12,m:2,p:[.8,.95],c:20,k:'Depois do serviço, o cliente recebe o pedido com o link direto para a tua página.'}};
const NEG={
 salao:{n:'Salão ou estética',t:[
  {t:'Marcar por mensagem ou telefone',e:'Ver a agenda, propor horas, confirmar.',n:40,m:5,p:[.6,.85],c:'modelo',k:'A cliente escolhe serviço, dia e hora no site, e só vê as horas livres. Tu recebes o aviso no Telegram.'},
  {t:'Lembrar as clientes da marcação',e:'Mensagem na véspera, uma a uma.',n:35,m:2,p:[.4,.6],c:'modelo',k:'O painel junta as marcações do dia seguinte e abre a mensagem já escrita no WhatsApp, umas a seguir às outras.'},
  {...C.contas,c:'modelo',k:'O painel já soma o dia, a semana e o mês, por serviço e por colaboradora.'},C.perguntas,C.google,
  {t:'Chamar quem não volta há dois meses',e:'Procurar na agenda e escrever.',n:1,m:45,p:[.6,.85],c:'medida',k:'Uma lista automática de quem não vem há 60 dias, com a mensagem pronta. Só para quem aceitou receber mensagens.'},C.redes]},
 restaurante:{n:'Restaurante ou café',t:[
  {t:'Levar a ementa e tirar pedidos simples',e:'Idas à mesa que o cliente podia fazer no telemóvel.',n:120,m:2,p:[.3,.55],c:'modelo',k:'Um QR em cada mesa abre a ementa e o pedido cai no painel com o número da mesa.'},
  {t:'Refazer a ementa e o prato do dia',e:'Escrever, imprimir, trocar.',n:6,m:20,p:[.6,.85],c:'modelo',k:'Mudas no painel e a ementa atualiza-se em todas as mesas, sem voltar a imprimir o QR.'},
  {t:'Atender reservas por telefone',e:'Ver lugares, apontar, confirmar.',n:30,m:3,p:[.4,.65],c:'medida',k:'Reserva online ligada aos lugares que tens, com confirmação automática.'},
  {...C.contas,c:'medida',k:'Os totais do dia juntam-se numa folha, a partir do que a tua caixa já exporta.'},
  {t:'Fazer a encomenda aos fornecedores',e:'Contar, escrever e enviar.',n:3,m:30,p:[.35,.6],c:'medida',k:'Uma lista com mínimos. Marcas o que falta e a encomenda sai escrita para cada fornecedor.'},C.faturas,C.google]},
 eventos:{n:'Fotografia ou eventos',t:[
  {t:'Responder a pedidos de orçamento',e:'Perguntar data, local e convidados.',n:8,m:20,p:[.4,.65],c:'modelo',k:'O formulário já recolhe data, local e convidados. Respondes com tudo à vista.'},
  {t:'Trocar mensagens sobre o dia',e:'Horários, fotografias de grupo, alterações.',n:20,m:6,p:[.35,.6],c:'modelo',k:'Cada cliente tem uma área privada com horários, listas e mensagens num só sítio.'},
  {t:'Dizer em que ponto está o trabalho',e:'“Já há novidades?”',n:8,m:5,p:[.6,.85],c:'modelo',k:'As fases do projeto ficam à vista dos dois, e o cliente vê sozinho.'},
  {t:'Escolher e dar nome a ficheiros',e:'Pastas, nomes e cópias.',n:3,m:40,p:[.4,.7],c:'medida',k:'Um pequeno programa no teu computador arruma e dá nome por data e cliente, sem apagar nada.'},C.faturas,C.google,C.redes]},
 ensino:{n:'Explicações',t:[
  {t:'Combinar horários com pais e alunos',e:'Trocas, faltas e reposições.',n:20,m:5,p:[.4,.65],c:'modelo',k:'Cada turma mostra o horário e as vagas, e os pedidos para entrar chegam ao painel.'},
  {t:'Enviar fichas e links das aulas',e:'Um a um ou grupo a grupo.',n:15,m:4,p:[.6,.85],c:'modelo',k:'Cada turma tem uma sala com as fichas, os avisos e o link do Teams ou do Zoom.'},
  {t:'Controlar quem já pagou',e:'Ver transferências e lembrar.',n:2,m:40,p:[.4,.7],c:'medida',k:'Uma folha com o estado de cada aluno e o lembrete já escrito para quem falta.'},
  {t:'Fazer o resumo para os encarregados',e:'Escrever quase o mesmo para todos.',n:4,m:20,p:[.35,.6],c:'gratis',k:'Um modelo com espaços para o nome, o que se trabalhou e o próximo passo. Mudas duas linhas em cada um.'},C.perguntas,C.redes]},
 escritorio:{n:'Escritório ou serviços',t:[
  {t:'Copiar dados entre folhas ou programas',e:'Do email para o Excel, do Excel para o sistema.',n:20,m:8,p:[.6,.85],c:'medida',k:'Um passo automático lê de um lado e escreve no outro. Tu revês as diferenças.'},
  {t:'Escrever documentos quase iguais',e:'Cartas, propostas e declarações.',n:12,m:15,p:[.5,.75],c:'medida',k:'Preenches os campos uma vez e o documento sai pronto, no teu modelo.'},
  {t:'Juntar folhas de várias pessoas',e:'Copiar, colar e procurar erros.',n:2,m:60,p:[.7,.9],c:'gratis',k:'No Excel, Dados, Obter Dados, De uma Pasta. Junta tudo e, na semana seguinte, basta carregar em Atualizar.'},
  {t:'Fazer o relatório da semana ou do mês',e:'Os mesmos gráficos com números novos.',n:1,m:90,p:[.6,.85],c:'medida',k:'O relatório lê a folha e atualiza-se. Só escreves a conclusão.'},
  {t:'Procurar documentos e emails antigos',e:'“Onde é que está aquilo?”',n:20,m:4,p:[.3,.55],c:'gratis',k:'Uma regra para o nome dos ficheiros, com data e assunto, e filtros automáticos no email.'},
  {t:'Lembrar prazos e respostas em falta',e:'Ver a lista e insistir.',n:5,m:15,p:[.5,.8],c:'medida',k:'Uma lista de prazos que avisa antes da data e mostra o que está parado.'},C.faturas]},
 loja:{n:'Loja ou oficina',t:[
  {t:'Dizer ao cliente se já está pronto',e:'Atender, ir ver, voltar.',n:25,m:4,p:[.5,.8],c:'medida',k:'Mudas o estado do trabalho e o cliente vê num link, ou recebe a mensagem já escrita.'},
  {t:'Marcar entregas ou serviços',e:'Telefone, agenda e papel.',n:20,m:5,p:[.45,.7],c:'medida',k:'O cliente escolhe a hora online, e só vê as que tens livres.'},
  {t:'Contar o que falta em stock',e:'Ver prateleiras e apontar.',n:2,m:45,p:[.35,.6],c:'medida',k:'Registas a saída com o telemóvel e a lista do que falta faz-se sozinha.'},
  {...C.contas,c:'medida',k:'Os totais do dia juntam-se numa folha, a partir do que a tua caixa já exporta.'},C.faturas,C.perguntas,C.google]}};

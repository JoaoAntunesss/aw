/* =====================================================================
   LOJA.JS — o ÚNICO ficheiro a mudar para cada novo cliente.
   Tudo o resto (site, painel, regras, funções) lê daqui.
   Depois de editar, corre: node scripts/nova-loja.mjs
   (gera manifest.json, admin-manifest.json, .firebaserc e functions/loja.json)
   ===================================================================== */
window.LOJA = {
  id: "angie-beauty", // identificador curto, sem espaços
  nome: "Angie Beauty",
  nomeCurto: "Angie Beauty", // nome na app instalada (PWA)
  slogan: "Beleza em Setúbal",
  descricao: "Unhas de gel, gelinho e Hydrafacial em Setúbal, com marcações online",
  site: "https://awdigital.pt/propostas/angie-beauty/", // endereço final do site, ex.: "https://studio.awdigital.pt" (usado no QR do cartaz). Vazio = o endereço onde o site está aberto

  // ---------- Aspeto ----------
  logo: "img/logo.svg",
  logoClaro: "img/logo-claro.svg", // opcional: versão branca do logo para o topo (sem ela, o logo vai numa pastilha branca)
  icone: "img/icone.svg", // ícone da app (quadrado)
  cores: {
    fundo: "#faf6f1",
    texto: "#1f1915",
    destaque: "#a0714f", // botões, preços
    destaqueEscuro: "#3b2a20", // títulos, banners
    painelFundo: "#f6efe8"
  },
  fontes: { titulo: "Playfair Display", texto: "Lato" }, // fontes guardadas no site (RGPD: não envia o IP à Google)
  fontesLocais: ["Playfair Display", "Lato"], // se mudares as fontes, para outra que não esteja aqui, o site volta a pedir à Google Fonts

  hero: {
    imagem: "img/ig/hero-angie.jpg",
    reserva: "img/hero.svg", // se a foto não abrir
    titulo: "Unhas e pele *cuidadas*, com tempo", // *palavra* fica em itálico de destaque
    subtitulo: "Em Setúbal. Escolha o serviço, o dia e a hora, e receba a confirmação por email."
  },
  noticiaInicial: "Na primeira visita tem um mimo grátis. Marque já online.",

  // ---------- Contactos ----------
  morada: ["Setúbal"],
  mapa: "https://maps.google.com/?q=Set%C3%BAbal",
  telefone: "939275989", // aparece no site e no botão WhatsApp
  indicativo: "351",
  redes: [{ nome: "Instagram", url: "https://www.instagram.com/angie_beautynl/" }],
  fotoLoja: "img/ig/loja.jpg",
  fotoLojaReserva: "img/loja.svg",

  galeria: [
    { src: "img/ig/g1.jpg", reserva: "img/g4.svg", alt: "Gelinho em tom nude" },
    { src: "img/ig/g2.jpg", reserva: "img/g1.svg", alt: "Unhas de gel" },
    { src: "img/ig/g3.jpg", reserva: "img/g2.svg", alt: "A Angie numa limpeza de pele" },
    { src: "img/ig/g4.jpg", reserva: "img/g3.svg", alt: "Pedicure com gel vermelho" },
    { src: "img/ig/g5.jpg", reserva: "img/g5.svg", alt: "Gelinho vermelho" },
    { src: "img/ig/g6.jpg", reserva: "img/g6.svg", alt: "Unhas de gel em tom nude" }
  ],
  // Descrição curta opcional por serviço: acrescente desc: "..." a cada serviço.

  // Fotografias e serviços tirados do Instagram da Angie (@angie_beautynl), só para a proposta.
  // ---------- Avaliações (copie as REAIS do Google; nunca invente) ----------
  // nota/total: null para esconder o cartão. lista: [] para esconder a secção.
  avaliacoes: { nota: null, total: null, link: "", lista: [] },

  // ---------- Agenda ----------
  agenda: {
    intervaloMin: 30, // tamanho de cada bloco da agenda
    // Horas de abertura por dia. Vários intervalos = pausa de almoço.
    // null = fechado. Formato: [["abre","fecha"], ...]
    horario: {
      seg: null,
      ter: [["10:00", "20:00"]],
      qua: [["10:00", "20:00"]],
      qui: [["10:00", "20:00"]],
      sex: [["10:00", "20:00"]],
      sab: [["10:00", "19:00"]],
      dom: null
    }
  },

  // ---------- Serviços (min = duração em minutos) ----------
  servicos: [
    { cat: "Unhas", nome: "Gelinho nas mãos", desc: "Verniz gel na unha natural", min: 60, preco: 18 },
    { cat: "Unhas", nome: "Unhas de gel", desc: "Alongamento ou banho de gel, a partir de 18 €", min: 120, preco: 18 },
    { cat: "Unhas", nome: "Manutenção de unhas de gel", desc: "", min: 90, preco: 20 },
    { cat: "Pés", nome: "Pedicure completa", desc: "", min: 60, preco: 20 },
    { cat: "Pés", nome: "Pedicure com gel", desc: "", min: 75, preco: 22 },
    { cat: "Pés", nome: "Spa dos pés", desc: "", min: 60, preco: 25 },
    { cat: "Rosto", nome: "Limpeza Hydrafacial", desc: "Pele luminosa e hidratada, sem dor e sem tempo de recuperação", min: 60, preco: 35 },
    { cat: "Rosto", nome: "Limpeza facial profunda", desc: "Remove impurezas e renova a pele", min: 75, preco: 40 },
    { cat: "Cabelo", nome: "Tissagem", desc: "Aplicação com costura, volume natural", min: 180, preco: 60 },
    { cat: "Cabelo", nome: "Colocação de lace", desc: "Frontal, closure, baby hair perfeito", min: 150, preco: 50 }
  ],

  pagamentos: [" MB Way", " Multibanco", " Numerário (no local)"],
  pedirNif: true,

  // Vouchers de plataformas (ex.: Odisseias). ativo:false esconde tudo.
  vouchers: { ativo: false, nome: "" },

  // ---------- Equipa ----------
  // Salão de uma pessoa: deixe a lista vazia. Com equipa: veja exemplos/loja-equipa.js
  equipa: [],

  // ---------- Painel ----------
  admin: { nome: "Angie Beauty", titulo: "Painel da Angie Beauty" },

  mensagens: {
    // {nome} {servico} {data} {hora} {loja}
    confirmacao: "Olá {nome}! A sua marcação para *{servico}* está confirmada para dia *{data} às {hora}* no {loja}. Muito obrigada!",
    confirmacaoVarias: "Olá {nome}! As suas marcações no {loja} estão confirmadas:",
    despedida: "Muito obrigada e até breve! "
  },

  // ---------- Serviços externos ----------
  // EmailJS (email de confirmação à cliente). Deixa "" para desligar.
  // A public key do EmailJS é pública por natureza: restringe o domínio no painel do EmailJS.
  // ---------- RGPD (página privacidade.html e aviso na marcação) ----------
  // Preenche com os dados de quem é responsável pelo negócio. O que ficar vazio não aparece.
  rgpd: { responsavel: "", nif: "", morada: "", email: "", retencao: "até 2 anos após a última marcação", prestador: "AW (awdigital.pt)" },

  emailjs: { publicKey: "", servico: "", template: "" },

  // Firebase do cliente (Consola Firebase > Definições do projeto > A tua app Web).
  // apiKey vazio = MODO DEMONSTRAÇÃO (dados fictícios guardados só no navegador).
  firebase: {
    apiKey: "",
    authDomain: "",
    databaseURL: "",
    projectId: "",
    appId: ""
  },
  regiaoBD: "europe-west1", // região da Realtime Database (para as Functions)
  fuso: "Europe/Lisbon",
  resumoDiario: "19:30", // hora do resumo diário no Telegram da dona

  // Ligação "Pedir suporte" no painel do cliente. O botão aparece sempre.
  // já vem preenchido; ao entregar um site junta o nome: "https://awdigital.pt/#suporte?site=NOME-DO-SITE"
  suporteUrl: "https://awdigital.pt/#suporte",
  creditos: { texto: "Site por AW · awdigital.pt", email: "awdigital.pt@gmail.com" }
};

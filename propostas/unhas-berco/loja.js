/* =====================================================================
   LOJA.JS — o ÚNICO ficheiro a mudar para cada novo cliente.
   Tudo o resto (site, painel, regras, funções) lê daqui.
   Depois de editar, corre: node scripts/nova-loja.mjs
   (gera manifest.json, admin-manifest.json, .firebaserc e functions/loja.json)
   ===================================================================== */
window.LOJA = {
  id: "unhas-berco", // identificador curto, sem espaços
  nome: "Unhas Berço",
  nomeCurto: "Unhas Berço", // nome na app instalada (PWA)
  slogan: "Nail design em Guimarães",
  descricao: "Manicure, verniz gel, gel e alongamento em Guimarães, com marcações online",
  site: "https://awdigital.pt/propostas/unhas-berco/", // endereço final do site (usado no QR do cartaz). Vazio = o endereço onde o site está aberto

  // ---------- Aspeto ----------
  logo: "img/logo.svg",
  logoClaro: "img/logo-claro.svg", // opcional: versão branca do logo para o topo
  icone: "img/icone.svg", // ícone da app (quadrado)
  cores: {
    fundo: "#faf6f5",
    texto: "#211b1c",
    destaque: "#a8707e", // botões, preços
    destaqueEscuro: "#2a2224", // títulos, banners
    painelFundo: "#f6eeef"
  },
  fontes: { titulo: "Playfair Display", texto: "Lato" }, // fontes guardadas no site (RGPD: não envia o IP à Google)
  fontesLocais: ["Playfair Display", "Lato"],

  hero: {
    imagem: "img/ig/hero.jpg",
    reserva: "img/hero.svg", // se a foto não abrir
    titulo: "Unhas cuidadas, *feitas para si*", // *palavra* fica em itálico de destaque
    subtitulo: "Na cidade Berço. Escolha o serviço, o dia e a hora, e receba a confirmação por email."
  },
  noticiaInicial: "Marcações online abertas de segunda a sexta. Escolha já o seu horário.",

  // ---------- Contactos ----------
  morada: ["Rua de Gil Vicente", "4800-151 Guimarães"],
  mapa: "https://maps.google.com/?q=Rua+de+Gil+Vicente,+4800-151+Guimar%C3%A3es",
  telefone: "962589341", // aparece no site e no botão WhatsApp
  indicativo: "351",
  redes: [
    { nome: "Instagram", url: "https://www.instagram.com/unhasberco/" },
    { nome: "TikTok", url: "https://www.tiktok.com/@unhasberco" }
  ],
  fotoLoja: "img/ig/loja.jpg",
  fotoLojaReserva: "img/loja.svg",

  galeria: [
    { src: "img/ig/g1.jpg", reserva: "img/g1.svg", alt: "Francesinha com flores em 3D" },
    { src: "img/ig/g5.jpg", reserva: "img/g2.svg", alt: "Gel com efeito pérola" },
    { src: "img/ig/g2.jpg", reserva: "img/g3.svg", alt: "Verniz gel em rosa e fúcsia" },
    { src: "img/ig/g4.jpg", reserva: "img/g4.svg", alt: "Alongamento em bordeaux" },
    { src: "img/ig/g6.jpg", reserva: "img/g5.svg", alt: "Francesa clássica" },
    { src: "img/ig/g3.jpg", reserva: "img/g6.svg", alt: "Nail art floral em rosa" }
  ],

  // Fotografias, serviços, preços, horário e contactos tirados do Instagram e da página de marcações da Unhas Berço (@unhasberco), só para a proposta.
  // ---------- Avaliações (copie as REAIS do Google; nunca invente) ----------
  avaliacoes: { nota: null, total: null, link: "", lista: [] },

  // ---------- Agenda ----------
  agenda: {
    intervaloMin: 30,
    horario: {
      seg: [["09:30", "18:00"]],
      ter: [["09:30", "18:00"]],
      qua: [["09:30", "18:00"]],
      qui: [["09:30", "18:00"]],
      sex: [["09:30", "18:00"]],
      sab: null,
      dom: null
    }
  },

  // ---------- Serviços (min = duração em minutos) ----------
  servicos: [
    { cat: "Mãos", nome: "Manicure simples", desc: "Cutículas, forma e hidratação", min: 30, preco: 10 },
    { cat: "Mãos", nome: "Verniz gel", desc: "Manicure com verniz gel, brilho até três semanas", min: 60, preco: 15 },
    { cat: "Mãos", nome: "Gel", desc: "Manicure com gel na unha natural", min: 75, preco: 18 },
    { cat: "Mãos", nome: "Alongamento em gel", desc: "Unhas mais compridas, com a forma que escolher", min: 120, preco: 22 },
    { cat: "Pés", nome: "Pedicure com verniz gel", desc: "", min: 50, preco: 20 }
  ],

  pagamentos: [" MB Way", " Multibanco", " Numerário (no local)"],
  pedirNif: true,

  // Vouchers de plataformas (ex.: Odisseias). ativo:false esconde tudo.
  vouchers: { ativo: false, nome: "" },

  // ---------- Equipa ----------
  // Salão de uma pessoa: deixe a lista vazia. Com equipa: veja exemplos/loja-equipa.js
  equipa: [],

  // ---------- Painel ----------
  admin: { nome: "Unhas Berço", titulo: "Painel da Unhas Berço" },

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

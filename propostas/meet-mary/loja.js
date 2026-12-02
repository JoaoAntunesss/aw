/* =====================================================================
   LOJA.JS — Mariana Rocha, Meet Mary (@meetmaary), proposta da AW.
   Reais, do Instagram público dela: nome, marca, local, especialidade, fotos.
   De exemplo, por confirmar com ela: preços, durações, horário, regras e telefone.
   ===================================================================== */
window.LOJA = {
  id: "meet-mary",
  nome: "Meet Mary",
  nomeCurto: "Meet Mary",
  slogan: "Mariana Rocha · Nail designer",
  descricao: "Nail designer em Leça da Palmeira. Especialista em moldes F1. Marcações online.",
  site: "",

  // ---------- Aspeto ----------
  logo: "img/logo.svg",
  logoClaro: "img/logo.svg",
  icone: "img/icone.svg",
  cores: {
    fundo: "#F6EFE6",
    texto: "#2B1A12",
    destaque: "#8C5A3C", // cacau
    destaqueEscuro: "#6B422A",
    painelFundo: "#F0E6DA"
  },
  fontes: { titulo: "Bodoni Moda", texto: "Jost" },
  fontesLocais: ["Bodoni Moda", "Jost"],

  hero: {
    imagem: "img/flor.jpg",
    titulo: "Unhas com *assinatura*",
    subtitulo: "Moldes F1, gel e nail art em Leça da Palmeira, no Paço da Boa Nova. Escolha o serviço e veja só os horários livres."
  },
  noticiaInicial: "",

  // ---------- Contactos ----------
  morada: ["Paço da Boa Nova", "Leça da Palmeira"],
  mapa: "https://maps.google.com/?q=Paço+da+Boa+Nova+Leça+da+Palmeira",
  telefone: "", // por pedir à Mariana
  indicativo: "351",
  redes: [
    { nome: "Instagram", url: "https://www.instagram.com/meetmaary/" },
    { nome: "Mariana", url: "https://www.instagram.com/_.marianarocha._/" }
  ],
  fotoLoja: "img/francesa.jpg",

  galeria: [
    { src: "img/flor.jpg", alt: "Flor vermelha com pedraria" },
    { src: "img/vermelho.jpg", alt: "Vermelho cereja" },
    { src: "img/marmore.jpg", alt: "Efeito mármore" },
    { src: "img/francesa.jpg", alt: "Francesa suave" },
    { src: "img/amarelo.jpg", alt: "Francesa amarela com flor 3D" },
    { src: "img/lilas.jpg", alt: "Lilás com animal print" },
    { src: "img/turquesa.jpg", alt: "Turquesa com detalhe" },
    { src: "img/leopardo.jpg", alt: "Francesa com leopardo" }
  ],

  // ---------- Avaliações (só reais; os feedbacks dela estão nos destaques do Instagram) ----------
  avaliacoes: { nota: null, total: null, link: "https://www.instagram.com/meetmaary/", lista: [] },

  // ---------- Agenda: horário de EXEMPLO ----------
  agenda: {
    intervaloMin: 30,
    horario: {
      seg: [["10:00", "19:00"]],
      ter: [["10:00", "19:00"]],
      qua: [["10:00", "19:00"]],
      qui: [["10:00", "19:00"]],
      sex: [["10:00", "19:00"]],
      sab: [["10:00", "14:00"]],
      dom: null
    }
  },

  // ---------- Serviços: preços e durações de EXEMPLO ----------
  servicos: [
    { cat: "Moldes F1", nome: "Aplicação em moldes F1", desc: "A especialidade da casa. Formato e comprimento à escolha.", min: 150, preco: 35 },
    { cat: "Moldes F1", nome: "Manutenção em moldes F1", desc: "Até 4 semanas após a aplicação.", min: 120, preco: 28 },
    { cat: "Gel", nome: "Aplicação em gel", desc: "", min: 120, preco: 30 },
    { cat: "Gel", nome: "Manutenção em gel", desc: "", min: 90, preco: 25 },
    { cat: "Verniz gel", nome: "Verniz gel nas mãos", desc: "", min: 60, preco: 15 },
    { cat: "Verniz gel", nome: "Verniz gel nos pés", desc: "", min: 60, preco: 15 },
    { cat: "Verniz gel", nome: "Remoção", desc: "", min: 30, preco: 8 },
    { cat: "Nail art", nome: "Francesa", desc: "", min: 30, preco: 4 },
    { cat: "Nail art", nome: "Nail art simples", desc: "Por unha.", min: 30, preco: 1 },
    { cat: "Nail art", nome: "Nail art elaborada", desc: "Preço consoante o desenho.", min: 60, preco: 10 }
  ],

  pagamentos: ["Dinheiro (no local)", "MB Way"],
  pedirNif: false,

  vouchers: { ativo: false, nome: "" },

  equipa: [],

  // ---------- Painel ----------
  admin: { nome: "Mariana", titulo: "Área da Mariana" },

  mensagens: {
    confirmacao: "Olá {nome}! Recebi o seu pedido de marcação para *{servico}*, dia *{data} às {hora}*. Está confirmado, até breve! Se precisar de alterar, avise com antecedência. Obrigada!",
    confirmacaoVarias: "Olá {nome}! Recebi os seus pedidos de marcação:",
    despedida: "Obrigada e até breve!"
  },

  rgpd: { responsavel: "", nif: "", morada: "", email: "", retencao: "até 2 anos após a última marcação", prestador: "AW (awdigital.pt)" },

  emailjs: { publicKey: "", servico: "", template: "" },

  // apiKey vazio = MODO DEMONSTRAÇÃO (dados fictícios guardados só no navegador).
  firebase: { apiKey: "", authDomain: "", databaseURL: "", projectId: "", appId: "" },
  regiaoBD: "europe-west1",
  fuso: "Europe/Lisbon",
  resumoDiario: "19:30",

  suporteUrl: "https://awdigital.pt/#suporte?site=meet-mary",
  creditos: { texto: "Site por AW · awdigital.pt", email: "awdigital.pt@gmail.com" }
};

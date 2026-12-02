/* =====================================================================
   LOJA.JS — Ana Azevedo (@_nailed.byana), proposta da AW.
   Tudo o resto (site, painel, regras, funções) lê daqui.
   Dados reais, tirados do perfil público de Instagram da Ana: nome, local, preços,
   avisos e fotos. De exemplo, por confirmar com ela: horário, durações e telefone.
   ===================================================================== */
window.LOJA = {
  id: "nailed-byana",
  nome: "Ana Azevedo",
  nomeCurto: "Ana",
  slogan: "Nail designer · São Romão, Trofa",
  descricao: "Nail designer em São Romão, Trofa. Marcações online.",
  site: "",

  // ---------- Aspeto ----------
  logo: "img/logo.svg",
  logoClaro: "img/logo-claro.svg",
  icone: "img/icone.svg",
  cores: {
    fundo: "#F4F2EF",
    texto: "#141414",
    destaque: "#8A6A2E", // ouro dos destaques dela
    destaqueEscuro: "#6B4F1D",
    painelFundo: "#F1EEE9"
  },
  fontes: { titulo: "Playfair Display", texto: "Lato" },
  fontesLocais: ["Playfair Display", "Lato"],

  hero: {
    imagem: "img/estudio.jpg",
    titulo: "Unhas feitas *com calma*",
    subtitulo: "Gel, manicure e nail art em São Romão, na Trofa. Marque a sua hora online e veja logo os horários livres."
  },
  noticiaInicial: "Agenda aberta. Marque com tempo e sem pressa: a Ana trabalha com calma. Pagamento apenas em dinheiro.",

  // ---------- Contactos ----------
  morada: ["São Romão", "Trofa"],
  mapa: "https://maps.google.com/?q=S%C3%A3o+Rom%C3%A3o+Trofa",
  telefone: "", // por pedir à Ana: aparece no site e liga o botão de WhatsApp
  indicativo: "351",
  redes: [
    { nome: "Instagram", url: "https://www.instagram.com/_nailed.byana/" }
  ],
  fotoLoja: "img/estudio.jpg",

  galeria: [
    { src: "img/folhas.jpg", alt: "Gel vermelho com folhas" },
    { src: "img/nude.jpg", alt: "Gel nude com brilhantes" },
    { src: "img/francesa.jpg", alt: "Francesa" },
    { src: "img/vermelho.jpg", alt: "Vermelho em unhas compridas" },
    { src: "img/estudio.jpg", alt: "O espaço da Ana" }
  ],

  // ---------- Avaliações (só reais; ainda não há) ----------
  avaliacoes: { nota: null, total: null, link: "", lista: [] },

  // ---------- Agenda (horário de exemplo, por confirmar com a Ana) ----------
  agenda: {
    intervaloMin: 30,
    horario: {
      seg: [["14:00", "19:00"]],
      ter: [["14:00", "19:00"]],
      qua: [["14:00", "19:00"]],
      qui: [["14:00", "19:00"]],
      sex: [["14:00", "19:00"]],
      sab: [["09:00", "13:00"]],
      dom: null
    }
  },

  // ---------- Serviços: preços reais da Ana; durações de exemplo (min) ----------
  servicos: [
    { cat: "Mãos e pés", nome: "Manicure normal", desc: "", min: 60, preco: 5 },
    { cat: "Mãos e pés", nome: "Pedicure", desc: "", min: 60, preco: 5 },
    { cat: "Mãos e pés", nome: "Aplicação gel", desc: "", min: 120, preco: 15 },
    { cat: "Mãos e pés", nome: "Manutenção gel", desc: "A partir de 5 unhas partidas cobra-se o valor de aplicação.", min: 90, preco: 12 },
    { cat: "Mãos e pés", nome: "Verniz gel mãos", desc: "", min: 60, preco: 10 },
    { cat: "Mãos e pés", nome: "Verniz gel pés", desc: "", min: 60, preco: 8 },
    { cat: "Extras", nome: "Francesa (10 unhas)", desc: "", min: 30, preco: 1.5 },
    { cat: "Extras", nome: "Nail art (cada unha)", desc: "", min: 30, preco: 0.5 }
  ],

  pagamentos: ["Dinheiro (no local)"],
  pedirNif: false,

  vouchers: { ativo: false, nome: "" },

  equipa: [],

  // ---------- Painel ----------
  admin: { nome: "Ana", titulo: "Área da Ana" },

  mensagens: {
    confirmacao: "Olá {nome}! A sua marcação para *{servico}* está confirmada para dia *{data} às {hora}*. Lembrete: tolerância de 10 minutos de atraso, máximo de 1 acompanhante e pagamento apenas em dinheiro. Obrigada!",
    confirmacaoVarias: "Olá {nome}! As suas marcações estão confirmadas:",
    despedida: "Obrigada e até breve!"
  },

  rgpd: { responsavel: "", nif: "", morada: "", email: "", retencao: "até 2 anos após a última marcação", prestador: "AW (awdigital.pt)" },

  emailjs: { publicKey: "", servico: "", template: "" },

  // apiKey vazio = MODO DEMONSTRAÇÃO (dados fictícios guardados só no navegador).
  firebase: { apiKey: "", authDomain: "", databaseURL: "", projectId: "", appId: "" },
  regiaoBD: "europe-west1",
  fuso: "Europe/Lisbon",
  resumoDiario: "19:30",

  suporteUrl: "https://awdigital.pt/#suporte?site=nailed-byana",
  creditos: { texto: "Site por AW · awdigital.pt", email: "awdigital.pt@gmail.com" }
};

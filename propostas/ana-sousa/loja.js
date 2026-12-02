/* =====================================================================
   LOJA.JS — Ana Sousa (@nailsbyanasousa_), proposta da AW.
   Dados reais, tirados do Instagram público dela e dos preçários/regras que ela
   publica no Canva: nome, local, preços, horário, regras e fotos.
   De exemplo, por confirmar com ela: durações de cada serviço e telefone.
   ===================================================================== */
window.LOJA = {
  id: "ana-sousa",
  nome: "Ana Sousa",
  nomeCurto: "Ana Sousa",
  slogan: "Nail designer certificada",
  descricao: "Nail designer certificada na Senhora da Hora. Alongamentos, gel e nail art. Marcações online.",
  site: "",

  // ---------- Aspeto ----------
  logo: "img/logo.svg",
  logoClaro: "img/logo-claro.svg",
  icone: "img/icone.svg",
  cores: {
    fundo: "#F3EFEA",
    texto: "#17100E",
    destaque: "#A3121E", // vermelho das unhas dela
    destaqueEscuro: "#7C0E17",
    painelFundo: "#F0EBE5"
  },
  fontes: { titulo: "Cormorant Garamond", texto: "Montserrat" },
  fontesLocais: ["Cormorant Garamond", "Montserrat"],

  hero: {
    imagem: "img/vermelho.jpg",
    titulo: "Unhas pensadas *ao detalhe*",
    subtitulo: "Alongamentos, gel e nail art no Centro Comercial Londres, na Senhora da Hora. Marque com antecedência e veja só os horários livres."
  },
  noticiaInicial: "Marque com antecedência. Sinal de 10€ por MB Way para confirmar a marcação. Cancelamentos e reagendamentos com 24h de antecedência.",

  // ---------- Contactos ----------
  morada: ["Centro Comercial Londres", "Senhora da Hora"],
  mapa: "https://maps.google.com/?q=Centro+Comercial+Londres+Senhora+da+Hora",
  telefone: "", // por pedir à Ana: aparece no site e liga o botão de WhatsApp
  indicativo: "351",
  redes: [
    { nome: "Instagram", url: "https://www.instagram.com/nailsbyanasousa_/" },
    { nome: "TikTok", url: "https://www.tiktok.com/@_nailsbyanasousa2.0" },
    { nome: "Workshops", url: "https://wa.link/sem5tt" }
  ],
  fotoLoja: "img/flor.jpg",

  galeria: [
    { src: "img/cristal.jpg", alt: "Flor de cristais" },
    { src: "img/borboletas.jpg", alt: "Borboletas desenhadas" },
    { src: "img/flor.jpg", alt: "Francesa com flor" },
    { src: "img/stiletto.jpg", alt: "Stiletto vermelho" },
    { src: "img/vermelho.jpg", alt: "Vermelho com gotas e pedraria" }
  ],

  // ---------- Avaliações (só reais; ainda não há) ----------
  avaliacoes: { nota: null, total: null, link: "", lista: [] },

  // ---------- Agenda: horário real da Ana (segunda a sábado, 10h às 19h) ----------
  agenda: {
    intervaloMin: 30,
    horario: {
      seg: [["10:00", "19:00"]],
      ter: [["10:00", "19:00"]],
      qua: [["10:00", "19:00"]],
      qui: [["10:00", "19:00"]],
      sex: [["10:00", "19:00"]],
      sab: [["10:00", "19:00"]],
      dom: null
    }
  },

  // ---------- Serviços: preços reais; durações de exemplo (min) ----------
  servicos: [
    { cat: "Alongamentos", nome: "Alongamento XS/S", desc: "Aplicação completa.", min: 150, preco: 25 },
    { cat: "Alongamentos", nome: "Alongamento M/L", desc: "Aplicação completa.", min: 150, preco: 30 },
    { cat: "Alongamentos", nome: "Alongamento XL", desc: "Aplicação completa.", min: 180, preco: 35 },
    { cat: "Alongamentos", nome: "Alongamento XXL", desc: "Aplicação completa.", min: 180, preco: 40 },
    { cat: "Alongamentos", nome: "Alongamento XXXL", desc: "Aplicação completa.", min: 210, preco: 45 },
    { cat: "Manutenção", nome: "Manutenção XS/S", desc: "", min: 120, preco: 20 },
    { cat: "Manutenção", nome: "Manutenção M/L", desc: "", min: 120, preco: 25 },
    { cat: "Manutenção", nome: "Manutenção XL", desc: "", min: 150, preco: 30 },
    { cat: "Manutenção", nome: "Manutenção XXL", desc: "", min: 150, preco: 35 },
    { cat: "Manutenção", nome: "Manutenção XXXL", desc: "", min: 180, preco: 40 },
    { cat: "Manicure e pedicure", nome: "Manicure", desc: "", min: 60, preco: 15 },
    { cat: "Manicure e pedicure", nome: "Verniz gel nas mãos", desc: "", min: 60, preco: 15 },
    { cat: "Manicure e pedicure", nome: "Pedicure com verniz gel", desc: "Sem remoção de calos.", min: 60, preco: 15 },
    { cat: "Manicure e pedicure", nome: "Spa de pés", desc: "Banho relaxante, massagem hidratante e esfoliação.", min: 60, preco: 20 },
    { cat: "Remoção", nome: "Remoção total", desc: "", min: 60, preco: 10 }
  ],

  pagamentos: ["Dinheiro certo", "Revolut"],
  pedirNif: false,

  vouchers: { ativo: false, nome: "" },

  equipa: [],

  // ---------- Painel ----------
  admin: { nome: "Ana", titulo: "Área da Ana" },

  mensagens: {
    confirmacao: "Olá {nome}! Recebi o seu pedido de marcação para *{servico}*, dia *{data} às {hora}*. Para confirmar, envie o sinal de 10€ por MB Way e responda a esta mensagem. Cancelamentos com 24h de antecedência. Obrigada!",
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

  suporteUrl: "https://awdigital.pt/#suporte?site=ana-sousa",
  creditos: { texto: "Site por AW · awdigital.pt", email: "awdigital.pt@gmail.com" }
};

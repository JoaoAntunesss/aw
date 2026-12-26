/* Proposta AW para a Mafalda Neves. Do Instagram público: nome, localidade, tipos de sessão e fotos. O resto é de exemplo. */
window.MARCA = {
  "id": "mafalda-neves",
  "nome": "Mafalda Neves",
  "nomeCompleto": "Mafalda Neves · Fotografia",
  "donoNome": "Mafalda",
  "slogan": "Momentos, pessoas e detalhes",
  "descricao": "Mafalda Neves, fotografia em Santa Maria da Feira: sessões exteriores, de Natal e branding.",
  "site": "https://awdigital.pt/propostas/mafalda-neves",
  "logo": "",
  "icone": "img/icone.png",
  "cores": {
    "fundo": "#F6F1EC",
    "fundo2": "#ECE3DA",
    "texto": "#1C1714",
    "suave": "#6B5E55",
    "destaque": "#8D5E42",
    "destaqueEscuro": "#5F3D29",
    "linha": "#DCCFC3"
  },
  "fontes": {
    "titulo": "Cormorant Garamond",
    "texto": "DM Sans"
  },
  "fontesLocais": [
    "Cormorant Garamond",
    "DM Sans"
  ],
  "hero": {
    "etiqueta": "Fotografia em Santa Maria da Feira",
    "titulo": "Momentos, pessoas e *detalhes*.",
    "subtitulo": "Sessões exteriores, de Natal e de branding. Pede o teu orçamento e acompanha tudo num só sítio, até receberes as fotografias.",
    "imagens": {
      "principal": "img/natal.jpg",
      "fundo": "img/sorriso.jpg",
      "frente": "img/retrato.jpg"
    },
    "nota": [
      "Do primeiro contacto",
      "à última fotografia."
    ],
    "selo": "MOMENTOS · PESSOAS · DETALHES · FOTOGRAFIA · "
  },
  "faixa": [
    "Sessão exterior",
    "Natal",
    "Branding",
    "Retrato",
    "Animais de estimação"
  ],
  "sobre": {
    "etiqueta": "Quem sou",
    "titulo": "Uma forma de *guardar*.",
    "destaque": "Sou a Mafalda. A fotografia sempre foi a minha forma de guardar aquilo que não queremos esquecer.",
    "texto": [
      "Comecei por acompanhar e observar, até perceber que também queria fazer parte deste mundo.",
      "Texto de exemplo: aqui contas como trabalhas, onde fotografas e o que cada sessão inclui."
    ],
    "foto": "img/mafalda.jpg",
    "legenda": "Mafalda, fotógrafa",
    "assinatura": "Mafalda Neves"
  },
  "servicos": [
    {
      "simbolo": "✿",
      "tipo": "Ao ar livre",
      "nome": "Sessão exterior",
      "texto": "Fotografias com luz natural, sozinho, em casal ou em família.",
      "itens": [
        "Escolha do local",
        "Conselhos sobre a roupa",
        "Galeria online"
      ]
    },
    {
      "simbolo": "✳",
      "tipo": "Marcas",
      "nome": "Branding",
      "texto": "Imagens para apresentares o teu trabalho com profissionalismo.",
      "itens": [
        "Retrato profissional",
        "Pormenores do trabalho",
        "Formatos para redes"
      ]
    },
    {
      "simbolo": "♡",
      "tipo": "Época",
      "nome": "Natal",
      "texto": "Sessões em cenário de Natal, também com os teus animais.",
      "itens": [
        "Cenário preparado",
        "Animais bem-vindos",
        "Galeria online"
      ]
    }
  ],
  "portefolio": [
    {
      "img": "img/natal.jpg",
      "categoria": "Natal",
      "titulo": "Um abraço de Natal"
    },
    {
      "img": "img/marca.jpg",
      "categoria": "Branding",
      "titulo": "Uma marca a nascer"
    },
    {
      "img": "img/casal.jpg",
      "categoria": "Natal",
      "titulo": "A família completa"
    },
    {
      "img": "img/escovas.jpg",
      "categoria": "Branding",
      "titulo": "Os pormenores do ofício"
    },
    {
      "img": "img/retrato.jpg",
      "categoria": "Bastidores",
      "titulo": "Do outro lado da câmara"
    },
    {
      "img": "img/sorriso.jpg",
      "categoria": "Branding",
      "titulo": "Retrato profissional"
    }
  ],
  "passos": [
    {
      "titulo": "Pedes um orçamento",
      "texto": "Contas a ideia, a data e o local."
    },
    {
      "titulo": "Preparamos juntos",
      "texto": "Recebes acesso à tua área de cliente: mensagens, notas e ficheiros."
    },
    {
      "titulo": "O dia da sessão",
      "texto": "Sem pressas e com atenção aos detalhes."
    },
    {
      "titulo": "Recebes as fotografias",
      "texto": "A entrega chega à tua área de cliente."
    }
  ],
  "testemunhos": [],
  tiposEvento: ["Sessão exterior", "Branding", "Natal", "Retrato", "Família", "Outro"],
  respostaEmHoras: 48,

  // ---------- Área de cliente ----------
  // Passos que o cliente vê na sua área (o painel escolhe em que passo está cada projeto)
  etapas: ["Proposta aceite", "Preparação", "Sessão", "Seleção e edição", "Entrega"],
  boasVindas: "Olá {nome}! Esta é a tua área. Aqui podemos falar sobre tudo, deixar notas para o dia e partilhar ficheiros sem se perder nada.",
  ficheiroMaxMB: 3, // ficheiros maiores: por link (WeTransfer, Google Drive)

  // ---------- Contactos ----------
  contactos: { email: "", telefone: "", instagram: "mafaldaneves.fotografia", cidade: "Santa Maria da Feira" },
  indicativo: "351",
  dominio: "",

  // ---------- Firebase (vazio = modo demonstração, dados só no navegador) ----------
  firebase: { apiKey: "", authDomain: "", databaseURL: "", projectId: "", appId: "" },
  regiaoBD: "europe-west1",
  fuso: "Europe/Lisbon",

  // Ao entregar o site: https://awdigital.pt/#suporte?site=NOME-DO-SITE
  suporteUrl: "https://awdigital.pt/#suporte?site=mafalda-neves"
};

/* Proposta AW. Reais (Instagram público e tabela de preços pública): preçário de manicure, pedicure, olhar, nail art e extras, regras do sinal e atrasos, pagamentos, morada, fotos. De exemplo: horário, durações e telefone. */
window.LOJA = {
  "avaliacoes": {
    "nota": null,
    "total": null,
    "link": "",
    "lista": []
  },
  "pedirNif": false,
  "vouchers": {
    "ativo": false,
    "nome": ""
  },
  "equipa": [],
  "rgpd": {
    "responsavel": "",
    "nif": "",
    "morada": "",
    "email": "",
    "retencao": "até 2 anos após a última marcação",
    "prestador": "AW (awdigital.pt)"
  },
  "emailjs": {
    "publicKey": "",
    "servico": "",
    "template": ""
  },
  "firebase": {
    "apiKey": "",
    "authDomain": "",
    "databaseURL": "",
    "projectId": "",
    "appId": ""
  },
  "regiaoBD": "europe-west1",
  "fuso": "Europe/Lisbon",
  "resumoDiario": "19:30",
  "creditos": {
    "texto": "Site por AW · awdigital.pt",
    "email": "awdigital.pt@gmail.com"
  },
  "logo": "img/logo.svg",
  "logoClaro": "img/logo-claro.svg",
  "icone": "img/icone.svg",
  "site": "",
  "indicativo": "351",
  "id": "sara-barros",
  "nome": "Sara Barros Beauty",
  "nomeCurto": "Sara Barros",
  "slogan": "Nails & Brows · Porto",
  "descricao": "Sara Barros Beauty, unhas de gel, sobrancelhas e brow lamination na Rua Formosa, Porto. Marcações online.",
  "cores": {
    "fundo": "#F4F2F0",
    "texto": "#141414",
    "destaque": "#8B1E2D",
    "destaqueEscuro": "#6E1724",
    "painelFundo": "#EAE7E4"
  },
  "fontes": {
    "titulo": "Bodoni Moda",
    "texto": "Outfit"
  },
  "fontesLocais": [
    "Bodoni Moda",
    "Outfit"
  ],
  "hero": {
    "imagem": "img/branco.jpg",
    "titulo": "O teu momento *de brilhar*",
    "subtitulo": "Unhas de gel, design de sobrancelhas e brow lamination na Rua Formosa, no Porto. Escolhe o serviço e vê os horários livres."
  },
  "noticiaInicial": "",
  "morada": [
    "Rua Formosa, 436",
    "Porto"
  ],
  "mapa": "https://maps.google.com/?q=Rua+Formosa+436+Porto",
  "telefone": "",
  "redes": [
    {
      "nome": "Instagram",
      "url": "https://www.instagram.com/sarabbarrosbeauty/"
    }
  ],
  "fotoLoja": "img/sara.jpg",
  "galeria": [
    {
      "src": "img/branco.jpg",
      "alt": "Branco leitoso"
    },
    {
      "src": "img/vermelho.jpg",
      "alt": "Vermelho"
    },
    {
      "src": "img/nude.jpg",
      "alt": "Nude"
    },
    {
      "src": "img/coral.jpg",
      "alt": "Coral"
    },
    {
      "src": "img/francesa.jpg",
      "alt": "Francesa"
    },
    {
      "src": "img/ombre.jpg",
      "alt": "Ombré"
    },
    {
      "src": "img/preto.jpg",
      "alt": "Preto"
    },
    {
      "src": "img/sobrancelhas.jpg",
      "alt": "Brow lamination"
    }
  ],
  "agenda": {
    "intervaloMin": 30,
    "horario": {
      "seg": null,
      "ter": [
        [
          "09:30",
          "19:00"
        ]
      ],
      "qua": [
        [
          "09:30",
          "19:00"
        ]
      ],
      "qui": [
        [
          "09:30",
          "19:00"
        ]
      ],
      "sex": [
        [
          "09:30",
          "19:00"
        ]
      ],
      "sab": [
        [
          "09:30",
          "14:00"
        ]
      ],
      "dom": null
    }
  },
  "servicos": [
    {
      "cat": "Manicure",
      "nome": "Aplicação de gel S/M",
      "desc": "",
      "min": 120,
      "preco": 25
    },
    {
      "cat": "Manicure",
      "nome": "Aplicação de gel L",
      "desc": "",
      "min": 150,
      "preco": 28
    },
    {
      "cat": "Manicure",
      "nome": "Manutenção S/M",
      "desc": "",
      "min": 90,
      "preco": 16
    },
    {
      "cat": "Manicure",
      "nome": "Manutenção L",
      "desc": "",
      "min": 120,
      "preco": 20
    },
    {
      "cat": "Manicure",
      "nome": "Verniz gel com nivelamento",
      "desc": "",
      "min": 75,
      "preco": 15
    },
    {
      "cat": "Pedicure",
      "nome": "Pedicure simples",
      "desc": "Pedicure estética: esfoliação, hidratação e lixa para calosidades leves.",
      "min": 45,
      "preco": 15
    },
    {
      "cat": "Pedicure",
      "nome": "Pedicure com verniz gel",
      "desc": "",
      "min": 60,
      "preco": 20
    },
    {
      "cat": "Pedicure",
      "nome": "Cortar e limar",
      "desc": "",
      "min": 20,
      "preco": 6
    },
    {
      "cat": "Olhar",
      "nome": "Design de sobrancelha",
      "desc": "",
      "min": 20,
      "preco": 8
    },
    {
      "cat": "Olhar",
      "nome": "Design com coloração ou henna",
      "desc": "",
      "min": 30,
      "preco": 15
    },
    {
      "cat": "Olhar",
      "nome": "Brow lamination sem coloração",
      "desc": "",
      "min": 45,
      "preco": 20
    },
    {
      "cat": "Olhar",
      "nome": "Brow lamination com coloração",
      "desc": "",
      "min": 60,
      "preco": 25
    },
    {
      "cat": "Nail art e extras",
      "nome": "Ponta francesa",
      "desc": "",
      "min": 20,
      "preco": 3
    },
    {
      "cat": "Nail art e extras",
      "nome": "Nail art simples",
      "desc": "Oferta de 2 unhas.",
      "min": 15,
      "preco": 1
    },
    {
      "cat": "Nail art e extras",
      "nome": "Mudança de formato",
      "desc": "",
      "min": 15,
      "preco": 2
    },
    {
      "cat": "Nail art e extras",
      "nome": "Remoção total",
      "desc": "",
      "min": 30,
      "preco": 5
    }
  ],
  "pagamentos": [
    "Dinheiro",
    "MB Way"
  ],
  "admin": {
    "nome": "Sara",
    "titulo": "Área da Sara"
  },
  "mensagens": {
    "confirmacao": "Olá {nome}! Recebi o seu pedido de marcação para *{servico}*, dia *{data} às {hora}*. Está confirmado, até breve! Obrigada, Sara.",
    "confirmacaoVarias": "Olá {nome}! Recebi os seus pedidos de marcação:",
    "despedida": "Obrigada e até breve!"
  },
  "suporteUrl": "https://awdigital.pt/#suporte?site=sara-barros"
};

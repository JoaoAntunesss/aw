/* Proposta AW para Tatiana Sofia Nails & Beauty. Do Instagram público: nome, morada, horário, serviços, preços e fotos. De exemplo: durações. */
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
  "logoClaro": "img/logo.svg",
  "icone": "img/icone.svg",
  "site": "",
  "indicativo": "351",
  "id": "tatiana-sofia",
  "nome": "Tatiana Sofia Nails & Beauty",
  "nomeCurto": "Tatiana Sofia",
  "slogan": "Nails & Beauty · Lisboa",
  "descricao": "Tatiana Sofia, nail designer em Lisboa: unhas de gel, verniz gel e pedicure. Marcações online.",
  "cores": {
    "fundo": "#FAF6F0",
    "texto": "#33261C",
    "destaque": "#9A7038",
    "destaqueEscuro": "#765428",
    "painelFundo": "#F0E8DC"
  },
  "fontes": {
    "titulo": "Italiana",
    "texto": "Figtree"
  },
  "fontesLocais": [
    "Italiana",
    "Figtree"
  ],
  "hero": {
    "imagem": "img/festa.jpg",
    "titulo": "Mais que unhas, *autoestima em cada detalhe*",
    "subtitulo": "Unhas de gel, verniz gel e pedicure em Lisboa. Escolhe o serviço, vê as horas livres e marca quando te der jeito."
  },
  "noticiaInicial": "",
  "morada": [
    "Rua Cassiano Branco",
    "1950-037 Lisboa"
  ],
  "mapa": "https://www.google.com/maps/search/?api=1&query=Rua+Cassiano+Branco+Lisboa",
  "telefone": "",
  "redes": [
    {
      "nome": "Instagram",
      "url": "https://www.instagram.com/tatianasofia.nails/"
    }
  ],
  "fotoLoja": "img/tatiana.jpg",
  "galeria": [
    {
      "src": "img/festa.jpg",
      "alt": "Flocos de neve"
    },
    {
      "src": "img/laco.jpg",
      "alt": "Verde com laço"
    },
    {
      "src": "img/vermelho.jpg",
      "alt": "Vermelho e branco"
    },
    {
      "src": "img/verde.jpg",
      "alt": "Francesa com verde"
    },
    {
      "src": "img/brilho.jpg",
      "alt": "Vermelho com brilho"
    }
  ],
  "agenda": {
    "intervaloMin": 30,
    "horario": {
      "seg": [
        [
          "09:00",
          "17:00"
        ]
      ],
      "ter": [
        [
          "09:00",
          "17:00"
        ]
      ],
      "qua": [
        [
          "09:00",
          "17:00"
        ]
      ],
      "qui": [
        [
          "09:00",
          "17:00"
        ]
      ],
      "sex": [
        [
          "09:00",
          "17:00"
        ]
      ],
      "sab": null,
      "dom": null
    },
    "fecharFeriados": true
  },
  "servicos": [
    {
      "cat": "Aplicação de gel",
      "nome": "Aplicação, tamanho pequeno",
      "desc": "",
      "min": 120,
      "preco": 20
    },
    {
      "cat": "Aplicação de gel",
      "nome": "Aplicação, tamanho médio",
      "desc": "",
      "min": 120,
      "preco": 25
    },
    {
      "cat": "Aplicação de gel",
      "nome": "Aplicação, tamanho grande",
      "desc": "",
      "min": 150,
      "preco": 30
    },
    {
      "cat": "Manutenção",
      "nome": "Manutenção, tamanho pequeno",
      "desc": "De 2 a 4 semanas.",
      "min": 90,
      "preco": 15
    },
    {
      "cat": "Manutenção",
      "nome": "Manutenção, tamanho médio",
      "desc": "De 2 a 4 semanas.",
      "min": 90,
      "preco": 20
    },
    {
      "cat": "Manutenção",
      "nome": "Manutenção, tamanho grande",
      "desc": "De 2 a 4 semanas.",
      "min": 120,
      "preco": 25
    },
    {
      "cat": "Verniz gel",
      "nome": "Verniz gel, mãos",
      "desc": "",
      "min": 60,
      "preco": 12
    },
    {
      "cat": "Verniz gel",
      "nome": "Verniz gel, pés",
      "desc": "",
      "min": 60,
      "preco": 12
    },
    {
      "cat": "Combos",
      "nome": "Mãos e pés com verniz gel",
      "desc": "",
      "min": 120,
      "preco": 23
    },
    {
      "cat": "Combos",
      "nome": "Extensão nas mãos e verniz gel nos pés",
      "desc": "",
      "min": 180,
      "preco": 27
    },
    {
      "cat": "Extras",
      "nome": "Remoção",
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
    "nome": "Tatiana",
    "titulo": "Área da Tatiana"
  },
  "mensagens": {
    "confirmacao": "Olá {nome}! A marcação para *{servico}* está confirmada para dia *{data} às {hora}*. Até breve! Tatiana",
    "confirmacaoVarias": "Olá {nome}! Estas marcações estão confirmadas:",
    "despedida": "Obrigada e até breve!"
  },
  "suporteUrl": "https://awdigital.pt/#suporte?site=tatiana-sofia"
};

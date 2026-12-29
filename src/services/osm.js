import {
  getIslandRegion,
  haversineKm,
  ISLAND_BOUNDS,
  isInsideIsland,
  normalizeCategory,
} from '../constants/island'

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

const QUERY_CACHE = new Map()
const CACHE_TTL_MS = 5 * 60 * 1000
const BBOX = `${ISLAND_BOUNDS.minLat},${ISLAND_BOUNDS.minLon},${ISLAND_BOUNDS.maxLat},${ISLAND_BOUNDS.maxLon}`

export const CURATED_MIRANTES = [
  {
    id: 'mir-sambaqui',
    name: 'Trapiche da Ponta do Sambaqui',
    category: 'mirantes',
    sunPhase: 'Pôr do sol',
    lat: -27.4932,
    lon: -48.5303,
    authorTag: 'Dica de morador · Norte',
    postHook: 'Quer ver um pôr do sol lindo sem a muvuca de Santo Antônio?',
    vibe: 'Pôr do Sol na Vila de Pescadores',
    priceLevel: 'Gratuito',
    highlights: ['Trapiche de madeira', 'Bem tranquilo', 'Vila açoriana', 'Ótimo com canga'],
    accessTip: 'Fica a 5 min depois de Santo Antônio de Lisboa. Dá pra ir caminhando pela orla.',
    summary:
      'Todo mundo para em Santo Antônio (que também é incrível), mas se você seguir mais 5 minutinhos até a ponta do Sambaqui pega o mesmo pôr do sol na Baía Norte com barquinhos de pesca e silêncio.',
    bestTime: 'Chegue 30 min antes do pôr do sol para pegar lugar no trapiche.',
  },
  {
    id: 'mir-santo-antonio',
    name: 'Orla de Santo Antônio de Lisboa',
    category: 'mirantes',
    sunPhase: 'Pôr do sol',
    lat: -27.5089,
    lon: -48.5186,
    authorTag: 'Clássico da Ilha · Norte',
    postHook: 'Pôr do sol clássico com ostras e a ponte lá no fundo?',
    vibe: 'Pôr do Sol & Baía Norte',
    priceLevel: 'Gratuito',
    highlights: ['Rua Cônego Serpa', 'Bares na calçada', 'Vista Ponte Hercílio Luz'],
    accessTip: 'Vindo pela SC-401, estacione nas travessas antes da rua principal no fim de tarde.',
    summary:
      'O sol cai direto na água em frente às casinhas açorianas coloridas. Dá para assistir sentado na mureta da praia ou tomando uma gelada nos decks.',
    bestTime: 'Entre 17h30 e 19h30.',
  },
  {
    id: 'mir-morro-cruz',
    name: 'Mirante do Morro da Cruz',
    category: 'mirantes',
    sunPhase: 'Pôr do sol',
    lat: -27.5892,
    lon: -48.5364,
    authorTag: 'Vista 360° · Centro',
    postHook: 'Quer enxergar a Ilha inteira de cima sem pagar ingresso?',
    vibe: 'Panorâmica 360° das Duas Baías',
    priceLevel: 'Gratuito',
    highlights: ['Vista das pontes', 'Baía Norte e Sul', 'Fácil de carro/Uber'],
    accessTip: 'Suba de carro ou app pela Av. do Antão. Venta bastante lá em cima, leve um casaco leve.',
    summary:
      'Lá de cima você entende o desenho de Florianópolis inteira: vê a Ponte Hercílio Luz, a Beira-Mar, o Continente e até a Lagoa. O final de tarde acende as luzes da cidade.',
    bestTime: 'Fim de tarde até anoitecer (evite horários desertos tarde da noite).',
  },
  {
    id: 'mir-aranhas',
    name: 'Mirante do Morro das Aranhas (Santinho)',
    category: 'mirantes',
    sunPhase: 'Nascer do sol',
    lat: -27.4682,
    lon: -48.3746,
    authorTag: 'Madrugadores · Leste/Norte',
    postHook: 'Quer ver o sol nascendo direto do mar com visual de cinema?',
    vibe: 'Nascer do Sol no Oceano',
    priceLevel: 'Gratuito',
    highlights: ['Trilha curta (20 min)', 'Inscrições rupestres perto', 'Vista Moçambique'],
    accessTip: 'Início no canto direito da Praia do Santinho. Vá de tênis e lanterna do celular se sair ainda no escuro.',
    summary:
      'Subida rápida que recompensa muito: de um lado toda a Praia do Santinho e Ingleses; do outro a imensidão reta da Praia de Moçambique recebendo os primeiros raios de sol.',
    bestTime: 'Comece a subir 30 min antes do nascer do sol.',
  },
  {
    id: 'mir-boa-vista-barra',
    name: 'Mirante da Barra da Lagoa (Piscinas Naturais)',
    category: 'mirantes',
    sunPhase: 'Nascer do sol',
    lat: -27.5754,
    lon: -48.4202,
    authorTag: 'Achado do Leste · Barra',
    postHook: 'Nascer do sol com água verde-esmeralda logo abaixo?',
    vibe: 'Nascer do Sol & Costão',
    priceLevel: 'Gratuito',
    highlights: ['Passa pela ponte pênsil', 'Farol da Barra', 'Piscinas naturais'],
    accessTip: 'Atravesse a ponte pênsil da Barra da Lagoa e siga a trilha bem marcada à direita.',
    summary:
      'Mesmo antes de descer para as Piscinas Naturais, o alto do costão dá uma vista limpa do horizonte leste. Depois que o sol nasce, já dá para dar o primeiro mergulho nas piscinas.',
    bestTime: 'Nascer do sol até 8h30 (mar calmo e quase sem gente).',
  },
  {
    id: 'mir-morro-lagoa',
    name: 'Mirante Manoel de Menezes (Morro da Lagoa)',
    category: 'mirantes',
    sunPhase: 'Nascer & Pôr do sol',
    lat: -27.6054,
    lon: -48.4778,
    authorTag: 'Parada clássica · Lagoa',
    postHook: 'Café na mão e vista panorâmica pra Lagoa e Dunas?',
    vibe: 'Vista 180° Lagoa & Dunas',
    priceLevel: 'Gratuito',
    highlights: ['Deck de madeira', 'Acesso direto de carro', 'Foto clássica'],
    accessTip: 'Na descida do Morro da Lagoa (SC-404). Tem pequeno recuo para parar.',
    summary:
      'De manhã o sol nasce na direção do mar iluminando as dunas da Joaquina; no fim da tarde a luz dourada pega toda a Lagoa da Conceição e o Canto da Lagoa.',
    bestTime: 'Manhã cedinho (luz frontal) ou pôr do sol.',
  },
  {
    id: 'mir-lampiao',
    name: 'Mirante do Morro do Lampião (Campeche)',
    category: 'mirantes',
    sunPhase: 'Nascer & Pôr do sol',
    lat: -27.6744,
    lon: -48.5008,
    authorTag: 'Trilha local · Sul',
    postHook: 'Quer uma vista 360° do Sul e da Ilha do Campeche?',
    vibe: 'Nascer & Pôr do Sol no Sul',
    priceLevel: 'Gratuito',
    highlights: ['Trilha ~25 min', 'Vista Ilha do Campeche', 'Vista Baía Sul'],
    accessTip: 'Subida pelo bairro Campeche (Rua do Gramal). Trilha íngreme no trecho final — use tênis.',
    summary:
      'Um dos segredos mais legais do Sul: do alto você vê tanto o sol nascendo atrás da Ilha do Campeche quanto se pondo sobre a Baía Sul.',
    bestTime: 'Nascer do sol ou entre 17h e 18h45.',
  },
  {
    id: 'mir-hercilio-luz',
    name: 'Parque da Luz & Ponte Hercílio Luz',
    category: 'mirantes',
    sunPhase: 'Pôr do sol',
    lat: -27.5938,
    lon: -48.5646,
    authorTag: 'Urbano & Raiz · Centro',
    postHook: 'Quer assistir ao pôr do sol caminhando na ponte mais icônica?',
    vibe: 'Pôr do Sol na Ponte Histórica',
    priceLevel: 'Gratuito',
    highlights: ['Passarela de pedestres', 'Parque verde junto', 'Iluminação noturna'],
    accessTip: 'Chegue pela Rua Felipe Schmidt ou Parque da Luz no Centro.',
    summary:
      'Dá para estender a canga no gramado do Parque da Luz ou atravessar a passarela da ponte quando o céu fica laranja atrás dos morros do Continente.',
    bestTime: '17h30 às 19h30 para pegar o entardecer e a ponte acendendo.',
  },
  {
    id: 'mir-ribeirao',
    name: 'Trapiche do Ribeirão da Ilha',
    category: 'mirantes',
    sunPhase: 'Pôr do sol',
    lat: -27.7176,
    lon: -48.5637,
    authorTag: 'Sul Raiz · Ribeirão',
    postHook: 'Pôr do sol tranquilo com som de água mansa e ostras?',
    vibe: 'Pôr do Sol na Baía Sul',
    priceLevel: 'Gratuito',
    highlights: ['Decks & trapiche', 'Igreja histórica', 'Fazendas de ostras'],
    accessTip: 'Siga pela Rod. Baldicero Filomeno até a Freguesia do Ribeirão.',
    summary:
      'A água da Baía Sul parece um espelho no fim da tarde. Mesmo sem sentar em restaurante, o trapiche e a pracinha da igreja rendem um fim de dia inesquecível.',
    bestTime: 'Final da tarde (17h30–19h).',
  },
  {
    id: 'mir-mole-galheta',
    name: 'Mirante da Praia Mole / Ponta da Galheta',
    category: 'mirantes',
    sunPhase: 'Nascer do sol',
    lat: -27.5985,
    lon: -48.4282,
    authorTag: 'Surf & Sol · Leste',
    postHook: 'Onde o sol nasce primeiro e pega os surfistas na água?',
    vibe: 'Nascer do Sol no Costão Leste',
    priceLevel: 'Gratuito',
    highlights: ['Trilha curta fácil', 'Vista Mole e Galheta', 'Clima de surf'],
    accessTip: 'Pare no canto esquerdo da Praia Mole e suba pelo caminho do costão.',
    summary:
      'Logo acima do canto esquerdo da Praia Mole, o visual abre para todo o mar leste. Em manhãs limpas, o sol surge direto da linha do horizonte.',
    bestTime: 'Ao amanhecer.',
  },
]

const ISLAND_FALLBACK_SPOTS = [
  CURATED_MIRANTES[0], // Trapiche do Sambaqui (Pôr do sol)
  {
    id: 'fb-lagoa-peri',
    name: 'Parque Municipal da Lagoa do Peri',
    category: 'cultura',
    lat: -27.7279,
    lon: -48.5108,
    authorTag: 'Achado no Sul · Parque',
    postHook: 'Quer água doce calma, sombra de árvores e fugir do mar agitado?',
    vibe: 'Parque Ecológico & Lagoa de Água Doce',
    priceLevel: 'Gratuito',
    highlights: ['Água doce sem ondas', 'Sombra e mesas', 'Trilha da Cachoeira', 'Ideal com crianças'],
    accessTip: 'Fica na Rod. Francisco Thomaz dos Santos (SC-406), entre Armação e Morro das Pedras. Chegue antes das 10h.',
    summary:
      'Maior lagoa de água doce da costa catarinense cercada de mata atlântica preservada. Dá para nadar tranquilo, fazer piquenique na sombra e ainda pegar a trilha leve até a cachoeira.',
    bestTime: 'Manhã (8h30–12h) para estacionar fácil e pegar água parada.',
  },
  {
    id: 'fb-barra-piscinas',
    name: 'Piscinas Naturais da Barra da Lagoa',
    category: 'outdoor',
    lat: -27.5758,
    lon: -48.4192,
    authorTag: 'Dica de trilha · Leste',
    postHook: 'Trilha curtinha de 20 min que termina em água transparente?',
    vibe: 'Trilha Leve & Banho nas Pedras',
    priceLevel: 'Gratuito',
    highlights: ['Trilha ~20 min', 'Água cristalina', 'Vá de tênis/papete', 'Passa pelo Projeto Tamar perto'],
    accessTip: 'Atravesse a ponte pênsil azul da Barra da Lagoa. Não vá de chinelo liso porque as pedras perto da água escorregam.',
    summary:
      'Caminhada gostosa beirando o canal e subindo o morrinho até piscinas formadas entre pedras vulcânicas. Em dias de mar calmo e sem vento sul, parece Caribe.',
    bestTime: 'Manhã cedo (antes das 10h) com mar calmo.',
  },
  {
    id: 'fb-feira-lagoa',
    name: 'Feirinha da Lagoa (Praça Bento Silvério)',
    category: 'feirinha',
    lat: -27.6033,
    lon: -48.4663,
    authorTag: 'Rolê de fim de semana · Lagoa',
    postHook: 'Procurando uma feirinha ao ar livre pra garimpar artesanato e comer algo?',
    vibe: 'Feira Criativa & Música de Rua',
    priceLevel: 'Gratuito (entrada)',
    highlights: ['Artesanato local', 'Comidinhas & doces', 'Centrinho da Lagoa', 'Clima família/jovem'],
    accessTip: 'Bem no miolo da Lagoa da Conceição; dá para ir a pé depois da praia.',
    summary:
      'As bancas tomam a pracinha com cerâmica, roupas autorais, bijuterias, comidinhas e música ao vivo por perto. Vale passar sem pressa no fim da tarde.',
    bestTime: 'Sábados e domingos entre 15h30 e 21h.',
  },
  CURATED_MIRANTES[3], // Mirante do Morro das Aranhas (Nascer do sol)
  {
    id: 'fb-jardim-botanico',
    name: 'Jardim Botânico de Florianópolis',
    category: 'cultura',
    lat: -27.5819,
    lon: -48.5046,
    authorTag: 'Parque pouco turístico · Itacorubi',
    postHook: 'Sabia que Floripa tem um Jardim Botânico gratuito pra fazer piquenique?',
    vibe: 'Parque Urbano, Trilhas Planas & Piquenique',
    priceLevel: 'Gratuito',
    highlights: ['Entrada grátis', 'Gramado enorme', 'Trilhas acessíveis', 'Estacionamento fácil'],
    accessTip: 'Na Rod. Admar Gonzaga (Itacorubi), caminho pra Lagoa. Leve canga, água e repelente.',
    summary:
      'Pouco conhecido por quem vem só pra praia, é o parque favorito dos moradores para caminhar em trilha plana, ver capivaras/aves e estender uma toalha no gramado.',
    bestTime: 'Manhã (8h–11h) ou fim de tarde (fecha no fim da tarde — confirme horário).',
  },
  {
    id: 'fb-joaquina',
    name: 'Praia da Joaquina',
    category: 'praia',
    lat: -27.6295,
    lon: -48.4488,
    authorTag: 'Clássica do Leste',
    postHook: 'Quer onda forte, dunas gigantes e um visual aberto clássico?',
    vibe: 'Surf, Dunas & Mar Aberto',
    priceLevel: 'Gratuito',
    highlights: ['Surf clássico', 'Dunas ao lado', 'Restaurantes na orla', 'Estacionamento pago'],
    accessTip: 'Acesso pela Av. das Rendeiras. Se for em dia de sol cheio, chegue antes das 9h30 para não pegar fila na entrada.',
    summary:
      'Areia larga e fofa, mar de respeito e as dunas logo atrás para escorregar de sandboard ou subir no fim da tarde e ver a luz bater na Lagoa.',
    bestTime: 'Manhã cedo (7h–10h) ou fim de tarde nas dunas.',
  },
  CURATED_MIRANTES[2], // Mirante do Morro da Cruz
  {
    id: 'fb-mercado-publico',
    name: 'Mercado Público & Centro Leste',
    category: 'bar_samba',
    lat: -27.5975,
    lon: -48.5529,
    authorTag: 'Samba & Raiz · Centro',
    postHook: 'Quer um rolê raiz de sábado com pastel de berbigão, chope e samba?',
    vibe: 'Boemia Histórica & Música ao Vivo',
    priceLevel: '$–$$',
    highlights: ['Vão central animado', 'Pastel de berbigão', 'Feirinhas perto aos sábados', 'Fácil de Uber'],
    accessTip: 'Nos fins de semana também rola movimento ótimo nas ruas Victor Meirelles e Tiradentes (Centro Leste), a 2 quadras dali.',
    summary:
      'Ponto de encontro de todas as tribos no Centro: de manhã tem feira/boxes tradicionais; no fim da tarde o vão central lota de mesas com chope e samba.',
    bestTime: 'Sábado das 11h às 19h ou happy hour quinta/sexta.',
  },
  {
    id: 'fb-lagoa-cafe',
    name: 'Centrinho da Lagoa & Beco dos Surfistas',
    category: 'cafe',
    lat: -27.6042,
    lon: -48.4648,
    authorTag: 'Cafés & Brunch · Lagoa',
    postHook: 'Bateu vontade de um café especial passado na hora antes da praia?',
    vibe: 'Cafeterias Autorais & Rua Charmosa',
    priceLevel: '$–$$',
    highlights: ['Cafés especiais', 'Brunch & pães', 'Lojinhas locais', 'Wi-Fi'],
    accessTip: 'Explore a Rua Henrique Veras do Nascimento e travessas a pé.',
    summary:
      'Melhor concentração de cafeterias descoladas, padarias artesanais e açaí de verdade da Ilha. Bom tanto pra trabalhar no notebook quanto pra passar antes da Joaquina.',
    bestTime: 'Manhã (8h–11h) ou café da tarde.',
  },
  {
    id: 'fb-corrego-grande',
    name: 'Parque Ecológico do Córrego Grande',
    category: 'cultura',
    lat: -27.5968,
    lon: -48.5112,
    authorTag: 'Natureza na cidade · Centro/Leste',
    postHook: 'Quer caminhar no meio de árvores gigantes e ver jacaré-de-papo-amarelo?',
    vibe: 'Trilha Urbana Sombreada & Lagos',
    priceLevel: 'Gratuito',
    highlights: ['Trilha curta plana', 'Muita sombra', 'Lagos & aves', 'Playground'],
    accessTip: 'Rua João Pio Duarte Silva, Córrego Grande (perto da UFSC).',
    summary:
      'Oásis super sombreado com trilhas de terra fáceis, lagos com tartarugas/jacarés e figueiras enormes. Ótima opção até em dias muito quentes ou nublados.',
    bestTime: 'Manhã ou fim de tarde.',
  },
  {
    id: 'fb-ribeirao',
    name: 'Ribeirão da Ilha (Freguesia)',
    wikiQuery: 'Ribeirão da Ilha',
    category: 'gastronomia',
    lat: -27.7176,
    lon: -48.5637,
    authorTag: 'Gastronomia · Sul',
    postHook: 'Quer comer ostras colhidas no dia com o pé quase dentro d’água?',
    vibe: 'Ostras Frescas & Decks sobre o Mar',
    priceLevel: '$$–$$$',
    highlights: ['Capital das Ostras', 'Decks sobre o mar', 'Casario açoriano', 'Pôr do sol lindo'],
    accessTip: 'Vale reservar mesa se for almoçar ou pegar pôr do sol de sábado/domingo.',
    summary:
      'Vila açoriana preservada no Sul onde os próprios produtores servem ostras frescas, moquecas e peixes em decks sobre a baía calma.',
    bestTime: 'Almoço tardio emendando no pôr do sol (15h30–19h).',
  },
  {
    id: 'fb-ilha-campeche',
    name: 'Ilha do Campeche',
    wikiQuery: 'Ilha do Campeche',
    category: 'praia',
    lat: -27.6962,
    lon: -48.4663,
    authorTag: 'Cartão-Postal · Sul',
    postHook: 'Quer água azul-turquesa transparente estilo Caribe em Floripa?',
    vibe: 'Águas Cristalinas & Trilha Guiada',
    priceLevel: '$$ (travessia de barco)',
    highlights: ['Água transparente', 'Inscrições rupestres', 'Lotação limitada', 'Leve snorkel'],
    accessTip: 'Barcos autorizados saem da Praia da Armação, Campeche ou Barra da Lagoa. No verão chegue cedo porque há limite diário de visitantes.',
    summary:
      'Patrimônio arqueológico e paisagístico com areia bem clarinha e mar azul-esverdeado super calmo para flutuação com peixes.',
    bestTime: 'Manhã (barcos a partir das 9h, voltando à tarde).',
  },
  {
    id: 'fb-costa-lagoa',
    name: 'Cachoeira & Vila da Costa da Lagoa',
    wikiQuery: 'Costa da Lagoa',
    category: 'outdoor',
    lat: -27.5625,
    lon: -48.4631,
    authorTag: 'Passeio completo · Lagoa',
    postHook: 'Trilha plana na mata, cachoeira e almoço chegando de barco?',
    vibe: 'Trilha, Cachoeira & Barco',
    priceLevel: '$–$$',
    highlights: ['Sem acesso de carro', 'Barco cooperado barato', 'Cachoeira na mata', 'Sequência de camarão'],
    accessTip: 'Você pode ir a pé pelo Canto dos Araçás (~2h) e voltar de barco até o Centrinho da Lagoa.',
    summary:
      'Comunidade isolada na margem da Lagoa da Conceição onde não passam carros. Dá pra tomar banho na cachoeira e almoçar nos trapiches.',
    bestTime: 'Saia entre 9h e 11h para curtir a cachoeira e almoçar sem pressa.',
  },
  {
    id: 'fb-palacio-cruz-sousa',
    name: 'Palácio Cruz e Sousa (Centro Histórico)',
    wikiQuery: 'Palácio Cruz e Sousa',
    category: 'cultura',
    lat: -27.5966,
    lon: -48.5494,
    authorTag: 'Cultura & Arquitetura · Centro',
    postHook: 'Quer conhecer o palácio rosa mais fotografado do Centro histórico?',
    vibe: 'Museu Histórico & Praça XV',
    priceLevel: '$ (ou gratuito alguns dias)',
    highlights: ['Figueira da Praça XV', 'Vitrais & salões', 'Centro histórico a pé'],
    accessTip: 'Fica bem em frente à Praça XV de Novembro e à figueira centenária. Fácil de combinar com o Mercado Público.',
    summary:
      'Antiga sede do governo estadual com arquitetura eclética linda, jardins internos e acervo histórico bem no coração de Florianópolis.',
    bestTime: 'Terça a sexta-feira em horário comercial ou sábado de manhã.',
  },
  {
    id: 'fb-projeto-tamar',
    name: 'Projeto Tamar — Barra da Lagoa',
    wikiQuery: 'Barra da Lagoa',
    category: 'cultura',
    lat: -27.5734,
    lon: -48.4235,
    authorTag: 'Para todas as idades · Barra',
    postHook: 'Passeio educativo pra ver tartarugas marinhas bem de perto?',
    vibe: 'Conservação Marinha & Família',
    priceLevel: '$ (ingresso solidário)',
    highlights: ['Tanques com tartarugas', 'Alimentação guiada', 'Pertinho do canal da Barra'],
    accessTip: 'Rua Professor Ademir Francisco, Barra da Lagoa. Vale checar os horários de alimentação guiada.',
    summary:
      'Base super bem cuidada de conservação de tartarugas marinhas com painéis interativos e atividades ótimas para dias nublados ou com crianças.',
    bestTime: 'Manhã ou meio da tarde.',
  },
  {
    id: 'fb-praia-daniela',
    name: 'Praia da Daniela & Pontal',
    wikiQuery: 'Praia da Daniela',
    category: 'praia',
    lat: -27.4561,
    lon: -48.5453,
    authorTag: 'Mar calminho · Norte',
    postHook: 'Procurando uma praia de água bem calma, sem ondas e cheia de sombra?',
    vibe: 'Piscina Natural & Pôr do Sol',
    priceLevel: 'Gratuito',
    highlights: ['Mar quase sem onda', 'Árvores na beira da areia', 'Pontal fotogênico'],
    accessTip: 'Fica logo depois de Jurerê Internacional. Leve cadeira e lanche porque tem menos quiosques que Jurerê.',
    summary:
      'Ponta de areia cercada por manguezal e águas super mansas da Baía Norte — ótima para família, stand-up paddle e entardecer tranquilo.',
    bestTime: 'Dia inteiro ou fim de tarde na ponta.',
  },
  {
    id: 'fb-armazem-rita-maria',
    name: 'Armazém Rita Maria',
    wikiQuery: 'Centro de Florianópolis',
    category: 'feirinha',
    lat: -27.5919,
    lon: -48.5567,
    authorTag: 'Gastronomia & Arte · Centro',
    postHook: 'Um galpão histórico de 1896 cheio de cafés, vinhos e lojinhas?',
    vibe: 'Polo Gastronômico & Cultural',
    priceLevel: '$$',
    highlights: ['Arquitetura industrial', 'Cafés, gelatos & vinhos', 'Eventos & música'],
    accessTip: 'Av. Henrique Valgas / Alameda Adolfo Konder, pertinho da Ponte Hercílio Luz.',
    summary:
      'Antiga fábrica de gelo restaurada com pátio aberto, gastronomia variada, cafés especiais e feirinhas/eventos nos fins de semana.',
    bestTime: 'Almoço, café da tarde ou happy hour.',
  },
  {
    id: 'fb-pantano-sul',
    name: 'Pântano do Sul (Bar do Arante)',
    wikiQuery: 'Pântano do Sul',
    category: 'gastronomia',
    lat: -27.7815,
    lon: -48.5106,
    authorTag: 'Tradição manezinha · Sul',
    postHook: 'Peixe frito na beira da areia onde as paredes são cheias de bilhetes?',
    vibe: 'Vila de Pescadores & Comida Típica',
    priceLevel: '$$',
    highlights: ['Milhares de bilhetes no teto', 'Barcos de pesca na areia', 'Início da trilha da Lagoinha'],
    accessTip: 'Extremo Sul da Ilha. Dá pra emendar com a Praia dos Açores ou Solidão logo adiante.',
    summary:
      'Vila tradicional de pescadores artesanais com barcos coloridos na areia e restaurantes clássicos servindo tainha, anchova e pirão de peixe.',
    bestTime: 'Almoço (12h–15h).',
  },
]

function buildOverpassQuery(category, userLocation) {
  if (category === 'perto') {
    const [lat, lon] = userLocation
      ? [userLocation.lat, userLocation.lon]
      : ISLAND_BOUNDS.center
    return `
      [out:json][timeout:12];
      (
        node["natural"="beach"]["name"](around:4500,${lat},${lon});
        way["natural"="beach"]["name"](around:4500,${lat},${lon});
        node["amenity"~"^(cafe|bar|pub|restaurant|marketplace)$"]["name"](around:3200,${lat},${lon});
        node["tourism"~"^(viewpoint|museum|attraction)$"]["name"](around:4500,${lat},${lon});
        way["leisure"="park"]["name"](around:4500,${lat},${lon});
      );
      out center 25;
    `
  }

  switch (category) {
    case 'praia':
      return `
        [out:json][timeout:12];
        (
          node["natural"="beach"]["name"](${BBOX});
          way["natural"="beach"]["name"](${BBOX});
        );
        out center 30;
      `
    case 'mirantes':
      return `
        [out:json][timeout:12];
        (
          node["tourism"="viewpoint"]["name"](${BBOX});
          node["natural"="peak"]["name"](${BBOX});
        );
        out center 25;
      `
    case 'cultura':
      return `
        [out:json][timeout:12];
        (
          way["leisure"="park"]["name"](${BBOX});
          node["leisure"="park"]["name"](${BBOX});
          node["tourism"~"^(museum|attraction)$"]["name"](${BBOX});
          way["tourism"~"^(museum|attraction)$"]["name"](${BBOX});
          node["historic"]["name"](${BBOX});
          way["historic"]["name"](${BBOX});
        );
        out center 28;
      `
    case 'gastronomia':
      return `
        [out:json][timeout:12];
        (
          node["amenity"="restaurant"]["name"](${BBOX});
          way["amenity"="restaurant"]["name"](${BBOX});
        );
        out center 28;
      `
    case 'cafe':
      return `
        [out:json][timeout:12];
        (
          node["amenity"="cafe"]["name"](${BBOX});
          node["shop"="coffee"]["name"](${BBOX});
          node["shop"="bakery"]["name"](${BBOX});
        );
        out center 28;
      `
    case 'bar_samba':
      return `
        [out:json][timeout:12];
        (
          node["amenity"~"^(bar|pub|nightclub|music_venue)$"]["name"](${BBOX});
          way["amenity"~"^(bar|pub)$"]["name"](${BBOX});
        );
        out center 28;
      `
    case 'feirinha':
      return `
        [out:json][timeout:12];
        (
          node["amenity"="marketplace"]["name"](${BBOX});
          way["amenity"="marketplace"]["name"](${BBOX});
          node["craft"="handicraft"]["name"](${BBOX});
          node["shop"="craft"]["name"](${BBOX});
          node["name"~"Feira|Feirinha|Mercado Público|Artesanato",i](${BBOX});
        );
        out center 24;
      `
    case 'outdoor':
      return `
        [out:json][timeout:12];
        (
          node["waterway"="waterfall"]["name"](${BBOX});
          way["leisure"="nature_reserve"]["name"](${BBOX});
          relation["route"="hiking"]["name"](${BBOX});
          node["tourism"="viewpoint"]["name"](${BBOX});
        );
        out center 28;
      `
    default:
      return `
        [out:json][timeout:12];
        (
          node["natural"="beach"]["name"](${BBOX});
          way["natural"="beach"]["name"](${BBOX});
        );
        out center 20;
      `
  }
}

function inferCategoryFromTags(tags = {}, fallbackCategory = 'praia') {
  if (tags.tourism === 'viewpoint' || tags.natural === 'peak') return 'mirantes'
  if (tags.natural === 'beach') return 'praia'
  if (tags.amenity === 'restaurant') return 'gastronomia'
  if (tags.amenity === 'cafe' || tags.shop === 'coffee' || tags.shop === 'bakery') return 'cafe'
  if (['bar', 'pub', 'nightclub', 'music_venue'].includes(tags.amenity)) return 'bar_samba'
  if (tags.leisure === 'park' || tags.historic || tags.tourism === 'museum' || tags.tourism === 'attraction') {
    return 'cultura'
  }
  if (
    tags.amenity === 'marketplace' ||
    tags.craft === 'handicraft' ||
    /feira|mercado|artesanato/i.test(tags.name || '')
  ) {
    return 'feirinha'
  }
  if (tags.leisure === 'nature_reserve' || tags.route === 'hiking' || tags.waterway === 'waterfall') {
    return 'outdoor'
  }
  return fallbackCategory
}

function inferSunPhaseForCoords(lat, lon) {
  // Costa Leste vê o nascer do sol no Atlântico; Baías Oeste veem o pôr do sol; morros altos veem ambos
  if (lon > -48.445) return 'Nascer do sol'
  if (lon < -48.505) return 'Pôr do sol'
  return 'Nascer & Pôr do sol'
}

function extractHighlightsFromTags(tags = {}, category) {
  const list = []
  if (tags.cuisine) {
    const firstCuisine = tags.cuisine.split(';')[0].replace(/_/g, ' ').trim()
    if (firstCuisine) list.push(firstCuisine)
  }
  if (tags.outdoor_seating === 'yes') list.push('Área externa')
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') list.push('Wi-Fi')
  if (tags.wheelchair === 'yes') list.push('Acessível')
  if (tags.dog === 'yes' || tags.pets === 'yes') list.push('Pet-friendly')
  if (tags.surface === 'sand') list.push('Areia')

  if (list.length === 0) {
    if (category === 'praia') list.push('Orla natural', 'Banho de mar')
    else if (category === 'mirantes') list.push('Vista panorâmica', 'Foto de cinema')
    else if (category === 'cultura') list.push('Parque / Cultura', 'Passeio ao ar livre')
    else if (category === 'gastronomia') list.push('Culinária local', 'Almoço & jantar')
    else if (category === 'cafe') list.push('Café & doces', 'Pausa tranquila')
    else if (category === 'bar_samba') list.push('Drinks & petiscos', 'Clima noturno')
    else if (category === 'feirinha') list.push('Artesanato', 'Cultura local')
    else if (category === 'outdoor') list.push('Trilha & Natureza', 'Leve água')
  }
  return list.slice(0, 4)
}

function inferPriceLevel(category, tags = {}) {
  if (category === 'praia' || category === 'outdoor' || category === 'mirantes') return 'Gratuito'
  if (category === 'cultura') return tags.fee === 'yes' ? '$' : 'Gratuito'
  if (category === 'feirinha') return 'Gratuito (entrada)'
  if (category === 'gastronomia') return '$$–$$$'
  return '$–$$'
}

function inferVibe(category, tags = {}) {
  if (tags.cuisine) return `Culinária ${tags.cuisine.split(';')[0].replace(/_/g, ' ')}`
  switch (category) {
    case 'praia':
      return 'Mar & Sol na Ilha'
    case 'mirantes':
      return 'Mirante Panorâmico'
    case 'cultura':
      return 'Parque, Verde & História'
    case 'gastronomia':
      return 'Sabores de Floripa'
    case 'cafe':
      return 'Cafeteria & Padaria'
    case 'bar_samba':
      return 'Noite, Música & Chope'
    case 'feirinha':
      return 'Feira & Artesanato'
    case 'outdoor':
      return 'Trilha, Cachoeira ou Parque'
    default:
      return 'Destaque da Ilha'
  }
}

function buildSmartOsmSummary(name, category, tags = {}, region = '') {
  const street = tags['addr:street'] ? ` na ${tags['addr:street']}` : ''
  const suburb = tags['addr:suburb'] || ''
  const locText = suburb ? ` em ${suburb} (${region})` : ` na região ${region} da Ilha`

  switch (category) {
    case 'praia':
      return `${name} fica${locText}. Boa pedida pra pegar sol, caminhar na orla e curtir o mar de Floripa.`
    case 'mirantes':
      return `Mirante${locText} para parar sem pressa, respirar fundo e pegar uma vista aberta da Ilha.`
    case 'cultura':
      return `Parque ou espaço cultural${street}${locText}. Ótima pausa no verde ou na história açoriana fora da muvuca.`
    case 'gastronomia':
      return `Restaurante localizado${street}${locText}. Vale conferir o cardápio do dia e frutos do mar da Ilha.`
    case 'cafe':
      return `Cafeteria/padaria${street}${locText}. Boa parada pra um café passado, pão fresco e pausa tranquila.`
    case 'bar_samba':
      return `Ponto noturno${street}${locText}. Boa pedida para petiscos, chope e música ao vivo.`
    case 'feirinha':
      return `Feira ou mercado${street}${locText}. Legal para garimpar artesanato, comidas típicas e cultura local.`
    case 'outdoor':
      return `Atrativo ao ar livre${locText}. Vá de tênis, leve água e protetor solar.`
    default:
      return `Achado${locText} na Ilha de Santa Catarina.`
  }
}

function defaultBestTime(category) {
  switch (category) {
    case 'praia':
      return 'Manhã (8h–11h) ou fim de tarde com sol mais suave.'
    case 'mirantes':
      return '25 min antes do nascer ou do pôr do sol.'
    case 'cultura':
      return 'Manhã fresca ou meio da tarde.'
    case 'gastronomia':
      return 'Almoço (12h–14h) ou pôr do sol e jantar.'
    case 'cafe':
      return 'Manhã ou café da tarde (15h–18h).'
    case 'bar_samba':
      return 'Final da tarde e noite (a partir das 18h).'
    case 'feirinha':
      return 'Manhãs de sábado ou fins de tarde em fins de semana.'
    case 'outdoor':
      return 'Início da manhã para evitar sol forte e trilhas cheias.'
    default:
      return 'Durante o dia com tempo firme.'
  }
}

function parseOverpassElements(elements, requestedCategory) {
  const seen = new Set()
  const parsed = []

  for (const el of elements || []) {
    const lat = el.lat ?? el.center?.lat
    const lon = el.lon ?? el.center?.lon
    const name = el.tags?.name?.trim()
    if (!name || !isInsideIsland(lat, lon)) continue

    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    const cat =
      requestedCategory === 'perto'
        ? inferCategoryFromTags(el.tags, 'praia')
        : requestedCategory

    const region = getIslandRegion(lat, lon)
    const tags = el.tags || {}

    parsed.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      category: cat,
      sunPhase: cat === 'mirantes' ? inferSunPhaseForCoords(lat, lon) : null,
      region,
      lat,
      lon,
      authorTag: `${region} · OpenStreetMap`,
      vibe: inferVibe(cat, tags),
      priceLevel: inferPriceLevel(cat, tags),
      highlights: extractHighlightsFromTags(tags, cat),
      openingHours: tags.opening_hours || null,
      accessTip: tags['addr:street']
        ? `Endereço aproximado: ${tags['addr:street']}${tags['addr:suburb'] ? `, ${tags['addr:suburb']}` : ''}.`
        : `Região ${region} da Ilha — confira rota no Maps/Waze.`,
      summary: buildSmartOsmSummary(name, cat, tags, region),
      bestTime: defaultBestTime(cat),
      source: 'osm',
      tags,
    })
  }

  return parsed
}

async function fetchOverpassWithFallback(ql) {
  let lastError = null
  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 11000)
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(ql)}`,
        signal: controller.signal,
      })
      clearTimeout(timeout)
      if (!res.ok) {
        lastError = new Error(`Overpass retornou ${res.status}`)
        continue
      }
      return await res.json()
    } catch (err) {
      clearTimeout(timeout)
      lastError = err
    }
  }
  throw lastError || new Error('Falha ao consultar OpenStreetMap.')
}

function mergeMirantes(osmPlaces, userLocation) {
  const curated = CURATED_MIRANTES.map((m) => ({
    ...m,
    region: getIslandRegion(m.lat, m.lon),
    source: 'curated',
  }))

  const merged = [...curated]
  for (const osm of osmPlaces) {
    const tooClose = curated.some(
      (c) =>
        c.name.toLowerCase() === osm.name.toLowerCase() ||
        haversineKm(c.lat, c.lon, osm.lat, osm.lon) < 0.35
    )
    if (!tooClose) {
      merged.push(osm)
    }
  }

  if (userLocation) {
    merged.sort(
      (a, b) =>
        haversineKm(userLocation.lat, userLocation.lon, a.lat, a.lon) -
        haversineKm(userLocation.lat, userLocation.lon, b.lat, b.lon)
    )
  }

  return merged.slice(0, 18)
}

export async function fetchOsmCategory(category, userLocation = null) {
  const cacheKey =
    category === 'perto' && userLocation
      ? `perto:${userLocation.lat.toFixed(2)},${userLocation.lon.toFixed(2)}`
      : `cat:${category}`

  const cached = QUERY_CACHE.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data
  }

  try {
    const ql = buildOverpassQuery(category, userLocation)
    const json = await fetchOverpassWithFallback(ql)
    let places = parseOverpassElements(json.elements, category)

    if (category === 'mirantes') {
      places = mergeMirantes(places, userLocation)
      QUERY_CACHE.set(cacheKey, { timestamp: Date.now(), data: places })
      return places
    }

    const refPoint = userLocation || {
      lat: ISLAND_BOUNDS.center[0],
      lon: ISLAND_BOUNDS.center[1],
    }

    if (category === 'perto' || userLocation) {
      places.sort(
        (a, b) =>
          haversineKm(refPoint.lat, refPoint.lon, a.lat, a.lon) -
          haversineKm(refPoint.lat, refPoint.lon, b.lat, b.lon)
      )
    }

    places = places.slice(0, 16)

    if (places.length === 0) {
      places = getFallbackByCategory(category, userLocation)
    }

    QUERY_CACHE.set(cacheKey, { timestamp: Date.now(), data: places })
    return places
  } catch {
    return getFallbackByCategory(category, userLocation)
  }
}

function getFallbackByCategory(category, userLocation) {
  if (category === 'mirantes') {
    return mergeMirantes([], userLocation)
  }

  const base =
    category === 'perto'
      ? ISLAND_FALLBACK_SPOTS
      : ISLAND_FALLBACK_SPOTS.filter((s) => s.category === category)

  const list = (base.length ? base : ISLAND_FALLBACK_SPOTS).map((s) => ({
    ...s,
    region: getIslandRegion(s.lat, s.lon),
    source: 'curated',
  }))

  if (userLocation) {
    list.sort(
      (a, b) =>
        haversineKm(userLocation.lat, userLocation.lon, a.lat, a.lon) -
        haversineKm(userLocation.lat, userLocation.lon, b.lat, b.lon)
    )
  }
  return list
}

export async function searchNominatimIsland(query, userLocation = null) {
  const clean = (query || '').trim()
  if (!clean) return { outOfIsland: false, places: [] }

  const cacheKey = `nom:${clean.toLowerCase()}`
  const cached = QUERY_CACHE.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data
  }

  const lower = clean.toLowerCase()
  const mainlandHints = [
    'balneário camboriú',
    'balneario camboriu',
    'bombinhas',
    'itapema',
    'palhoça',
    'palhoca',
    'são josé',
    'sao jose',
    'biguaçu',
    'biguacu',
    'guarda do embaú',
    'garopaba',
    'imbituba',
    'blumenau',
    'joinville',
    'curitiba',
    'porto alegre',
    'rio de janeiro',
    'são paulo',
  ]
  if (mainlandHints.some((city) => lower.includes(city))) {
    return {
      outOfIsland: true,
      places: [],
    }
  }

  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('q', `${clean} Florianópolis SC`)
  url.searchParams.set(
    'viewbox',
    `${ISLAND_BOUNDS.minLon},${ISLAND_BOUNDS.maxLat},${ISLAND_BOUNDS.maxLon},${ISLAND_BOUNDS.minLat}`
  )
  url.searchParams.set('bounded', '1')
  url.searchParams.set('limit', '12')
  url.searchParams.set('addressdetails', '1')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 9000)

  try {
    const res = await fetch(url.toString(), {
      headers: {
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      signal: controller.signal,
    })
    clearTimeout(timeout)
    if (!res.ok) throw new Error('Erro no Nominatim')

    const items = await res.json()
    const seen = new Set()
    const places = []

    for (const item of items) {
      const lat = parseFloat(item.lat)
      const lon = parseFloat(item.lon)
      if (!isInsideIsland(lat, lon)) continue

      const rawName =
        item.name ||
        item.display_name?.split(',')[0]?.trim() ||
        'Local na Ilha'
      const key = rawName.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)

      const category = normalizeCategory(
        `${item.type || ''} ${item.category || ''} ${clean}`
      )
      const region = getIslandRegion(lat, lon)
      const suburb =
        item.address?.suburb ||
        item.address?.neighbourhood ||
        item.address?.city_district ||
        ''

      places.push({
        id: `nom-${item.place_id}`,
        name: rawName,
        category,
        sunPhase: category === 'mirantes' ? inferSunPhaseForCoords(lat, lon) : null,
        region,
        lat,
        lon,
        authorTag: `${region} · OpenStreetMap`,
        vibe: inferVibe(category),
        priceLevel: inferPriceLevel(category),
        highlights: extractHighlightsFromTags({}, category),
        accessTip: suburb ? `Bairro ${suburb} · ${region} da Ilha.` : `Região ${region} da Ilha.`,
        summary: suburb
          ? `Localizado em ${suburb} (${region} da Ilha). Veja o clima ao vivo, estrutura e trace sua rota abaixo.`
          : `Ponto encontrado na região ${region} da Ilha de Florianópolis.`,
        bestTime: defaultBestTime(category),
        source: 'osm',
      })
    }

    if (places.length === 0) {
      const allCurated = [...ISLAND_FALLBACK_SPOTS, ...CURATED_MIRANTES]
      const matchingFallback = allCurated
        .filter(
          (s) =>
            s.name.toLowerCase().includes(lower) ||
            s.summary.toLowerCase().includes(lower) ||
            (s.postHook || '').toLowerCase().includes(lower) ||
            (s.sunPhase || '').toLowerCase().includes(lower) ||
            s.vibe.toLowerCase().includes(lower) ||
            s.category.includes(normalizeCategory(lower))
        )
        .map((s) => ({
          ...s,
          region: getIslandRegion(s.lat, s.lon),
          source: 'curated',
        }))

      if (matchingFallback.length > 0) {
        QUERY_CACHE.set(cacheKey, {
          timestamp: Date.now(),
          data: { outOfIsland: false, places: matchingFallback },
        })
        return { outOfIsland: false, places: matchingFallback }
      }
    }

    if (userLocation && places.length > 1) {
      places.sort(
        (a, b) =>
          haversineKm(userLocation.lat, userLocation.lon, a.lat, a.lon) -
          haversineKm(userLocation.lat, userLocation.lon, b.lat, b.lon)
      )
    }

    const result = { outOfIsland: false, places }
    QUERY_CACHE.set(cacheKey, { timestamp: Date.now(), data: result })
    return result
  } catch {
    clearTimeout(timeout)
    return {
      outOfIsland: false,
      places: getFallbackByCategory(normalizeCategory(clean), userLocation).slice(0, 6),
    }
  }
}

export function getInitialIslandHighlights() {
  return ISLAND_FALLBACK_SPOTS.map((s) => ({
    ...s,
    region: getIslandRegion(s.lat, s.lon),
    source: 'curated',
  }))
}

export function getRealtimeIslandFeed(islandWeather = null) {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    hour: 'numeric',
    hour12: false,
  }).format(new Date())
  const hour = Number(hourStr)
  const weekday = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
  }).format(new Date())
  const isWeekend = /sábado|sabado|domingo/i.test(weekday)
  const isRainy = (islandWeather?.rainChance ?? 0) >= 45
  const windDir = islandWeather?.windDir || ''
  const windSpeed = islandWeather?.windSpeed ?? 0

  const scored = ISLAND_FALLBACK_SPOTS.map((spot, idx) => {
    const region = getIslandRegion(spot.lat, spot.lon)
    let score = 100 - idx // Preserva variedade inicial quando empatar

    if (isRainy) {
      if (['cultura', 'cafe', 'bar_samba', 'feirinha', 'gastronomia'].includes(spot.category)) {
        score += 35
      }
      if (spot.category === 'praia' || spot.category === 'outdoor') {
        score -= 20
      }
    } else {
      if (hour >= 5 && hour < 11) {
        if (spot.sunPhase?.includes('Nascer')) score += 32
        if (['praia', 'cafe', 'outdoor'].includes(spot.category)) score += 22
      } else if (hour >= 11 && hour < 16) {
        if (['praia', 'gastronomia', 'cultura', 'outdoor'].includes(spot.category)) score += 24
      } else if (hour >= 16 && hour < 19) {
        if (spot.sunPhase?.includes('Pôr')) score += 40
        if (['mirantes', 'feirinha', 'gastronomia'].includes(spot.category)) score += 20
      } else {
        if (['bar_samba', 'gastronomia', 'feirinha'].includes(spot.category)) score += 35
      }
    }

    if (isWeekend && (spot.category === 'feirinha' || spot.category === 'bar_samba')) {
      score += 18
    }

    if (windSpeed >= 22) {
      if (windDir.startsWith('S') && (region === 'Norte' || region === 'Centro/Lagoa')) {
        score += 14
      }
      if (windDir.startsWith('N') && region === 'Sul') {
        score += 14
      }
    }

    return {
      ...spot,
      region,
      source: 'curated',
      _score: score,
    }
  })

  scored.sort((a, b) => b._score - a._score)
  return scored.map(({ _score, ...rest }) => rest)
}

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

const ISLAND_FALLBACK_SPOTS = [
  {
    id: 'fb-joaquina',
    name: 'Praia da Joaquina',
    category: 'praia',
    lat: -27.6295,
    lon: -48.4488,
    vibe: 'Surf, Dunas & Mar Aberto',
    priceLevel: 'Gratuito',
    highlights: ['Surf clássico', 'Dunas ao lado', 'Restaurantes na orla', 'Estacionamento pago'],
    accessTip: 'Acesso pela Av. das Rendeiras (Lagoa). Chegue antes das 9h30 em dias de sol.',
    summary: 'Clássica do Leste com ondas fortes para surf, dunas famosas para sandboard e faixa de areia ampla.',
    bestTime: 'Manhã cedo (7h–10h) ou fim de tarde para curtir as dunas.',
  },
  {
    id: 'fb-campeche',
    name: 'Praia do Campeche',
    category: 'praia',
    lat: -27.6798,
    lon: -48.4776,
    vibe: 'Mar Cristalino & Caminhada',
    priceLevel: 'Gratuito',
    highlights: ['Vista Ilha do Campeche', 'Faixa de areia longa', 'Esportes na areia'],
    accessTip: 'Entradas principais pela Av. Pequeno Príncipe ou Riozinho.',
    summary: 'Mar aberto azul-turquesa voltado para a Ilha do Campeche, ótima para caminhadas e banho quando o mar está calmo.',
    bestTime: 'Manhã com vento fraco ou terral.',
  },
  {
    id: 'fb-jurere',
    name: 'Praia de Jurerê',
    category: 'praia',
    lat: -27.4384,
    lon: -48.4987,
    vibe: 'Águas Calmas & Estrutura',
    priceLevel: 'Gratuito',
    highlights: ['Mar tranquilo', 'Ideal para família', 'Beach clubs', 'Calçadão arborizado'],
    accessTip: 'Acesso pela SC-401 e Rod. Jornalista Maurício Sirotsky Sobrinho.',
    summary: 'Águas calmas e mais mornas no Norte da Ilha, perfeita para banho tranquilo, stand-up paddle e caminhada na orla.',
    bestTime: 'Manhã até o pôr do sol.',
  },
  {
    id: 'fb-mole',
    name: 'Praia Mole',
    category: 'praia',
    lat: -27.6015,
    lon: -48.4335,
    vibe: 'Point Jovem, Surf & Morros',
    priceLevel: 'Gratuito',
    highlights: ['Visual dos morros', 'Quiosques animados', 'Acesso à Galheta'],
    accessTip: 'Estacionamentos na rodovia logo acima da praia; ônibus direto da Lagoa.',
    summary: 'Cercada por morros verdes no Leste da Ilha, reúne surfistas, quiosques com música e trilha leve para a Praia da Galheta.',
    bestTime: 'Entre 9h e 16h.',
  },
  {
    id: 'fb-ribeirao',
    name: 'Ribeirão da Ilha (Freguesia)',
    category: 'gastronomia',
    lat: -27.7176,
    lon: -48.5637,
    vibe: 'Ostras Frescas & História Açoriana',
    priceLevel: '$$–$$$',
    highlights: ['Capital das Ostras', 'Decks sobre o mar', 'Casario histórico'],
    accessTip: 'Rodovia Baldicero Filomeno ao sul da Ilha. Reserve no fim de semana.',
    summary: 'Berço da maricultura em Floripa: decks sobre o mar tranquilo servindo ostras frescas, sequência de camarão e pôr do sol inesquecível.',
    bestTime: 'Almoço tardio ou pôr do sol (16h30–19h).',
  },
  {
    id: 'fb-ostradamus',
    name: 'Santo Antônio de Lisboa (Rota Gastronômica)',
    category: 'gastronomia',
    lat: -27.5089,
    lon: -48.5186,
    vibe: 'Frutos do Mar & Pé na Areia',
    priceLevel: '$$–$$$',
    highlights: ['Ostras & moquecas', 'Mesas na calçada', 'Pôr do sol na baía'],
    accessTip: 'Saída pela SC-401 sentido Norte. Estacionamento nas ruas internas.',
    summary: 'Rua de pedras à beira-mar com restaurantes premiados de frutos do mar, cerveja gelada e vista direta para a Ponte Hercílio Luz ao longe.',
    bestTime: 'Fim de tarde para emendar o pôr do sol com o jantar.',
  },
  {
    id: 'fb-mercado-publico',
    name: 'Mercado Público de Florianópolis',
    category: 'bar_samba',
    lat: -27.5975,
    lon: -48.5529,
    vibe: 'Boemia, Samba & Gastronomia',
    priceLevel: '$–$$',
    highlights: ['Vão central coberto', 'Pastel de berbigão', 'Música ao vivo', 'Fácil acesso'],
    accessTip: 'No Centro histórico, ao lado do TICEN. Evite carro em horário comercial.',
    summary: 'Coração cultural de Floripa com boxes tradicionais, chope artesanal, petiscos de frutos do mar e samba animado no vão central.',
    bestTime: 'Almoço ou happy hour a partir das 17h (sexta e sábado lotam cedo).',
  },
  {
    id: 'fb-lagoa-cafe',
    name: 'Centrinho da Lagoa da Conceição',
    category: 'cafe',
    lat: -27.6042,
    lon: -48.4648,
    vibe: 'Cafés Especiais & Vibe Descolada',
    priceLevel: '$–$$',
    highlights: ['Cafés artesanais', 'Brunch & padarias', 'Wi-Fi', 'Arborizado'],
    accessTip: 'Região central da Lagoa; fácil de explorar tudo a pé.',
    summary: 'Polo acolhedor de cafeterias autorais, doces artesanais e brunchs no coração da Ilha, perfeito para começar o dia antes da praia.',
    bestTime: 'Manhã (8h–11h) ou café da tarde (15h–18h).',
  },
  {
    id: 'fb-ponte-hercilio',
    name: 'Ponte Hercílio Luz & Parque da Luz',
    category: 'cultura',
    lat: -27.5938,
    lon: -48.5646,
    vibe: 'Cartão-Postal & Pôr do Sol',
    priceLevel: 'Gratuito',
    highlights: ['Passarela de pedestres', 'Vista da Baía', 'Parque arborizado'],
    accessTip: 'Acesso a pé pela cabeceira insular no Centro.',
    summary: 'Símbolo máximo de Florianópolis inaugurado em 1926, com passarela aberta para caminhada e vista panorâmica do pôr do sol na Baía.',
    bestTime: 'Final da tarde (17h–19h) para ver a ponte iluminada.',
  },
  {
    id: 'fb-fortaleza-ponta-grossa',
    name: 'Fortaleza de São José da Ponta Grossa',
    category: 'cultura',
    lat: -27.4317,
    lon: -48.5177,
    vibe: 'História Século XVIII & Mirante',
    priceLevel: '$ (entrada acessível)',
    highlights: ['Forte histórico', 'Vista Praia do Forte', 'Canhões & muralhas'],
    accessTip: 'Fica entre Jurerê Internacional e a Praia do Forte.',
    summary: 'Fortificação de 1740 restaurada no topo do morro, com vista espetacular da Baía Norte e acesso direto à calma Praia do Forte logo abaixo.',
    bestTime: 'Manhã ou meio da tarde antes de fechar.',
  },
  {
    id: 'fb-feira-lagoa',
    name: 'Feirinha da Lagoa da Conceição',
    category: 'feirinha',
    lat: -27.6033,
    lon: -48.4663,
    vibe: 'Artesanato, Cultura & Comidinhas',
    priceLevel: 'Gratuito (entrada)',
    highlights: ['Praça Bento Silvério', 'Artesanato local', 'Comida de rua'],
    accessTip: 'Na praça principal da Lagoa da Conceição.',
    summary: 'Feira clássica ao ar livre com artistas locais, roupas, joias artesanais, música e barraquinhas gastronômicas.',
    bestTime: 'Finais de semana entre 15h e 21h.',
  },
  {
    id: 'fb-trilha-lagoinha',
    name: 'Trilha da Lagoinha do Leste',
    category: 'outdoor',
    lat: -27.7728,
    lon: -48.4875,
    vibe: 'Trilha Selvagem & Mirante Épico',
    priceLevel: 'Gratuito',
    highlights: ['Nível moderado/intenso', 'Morro da Coroa', 'Praia + Lagoa'],
    accessTip: 'Início mais curto pelo Pântano do Sul (~1h) ou mais cênico pelo Matadeiro (~2h30).',
    summary: 'Uma das trilhas mais famosas do Brasil, ligando mata atlântica, costões e o Morro da Coroa a uma praia intocada com lagoa de água doce.',
    bestTime: 'Sair cedo (antes das 9h) levando água, lanche e tênis.',
  },
  {
    id: 'fb-mirante-lagoa',
    name: 'Mirante Manoel de Menezes (Morro da Lagoa)',
    category: 'outdoor',
    lat: -27.6054,
    lon: -48.4778,
    vibe: 'Vista Panorâmica 180°',
    priceLevel: 'Gratuito',
    highlights: ['Acesso de carro', 'Vista Lagoa & Dunas', 'Café no mirante'],
    accessTip: 'Na descida da Rod. Admar Gonzaga (SC-404) rumo à Lagoa.',
    summary: 'Parada obrigatória com deck panorâmico sobre toda a Lagoa da Conceição, dunas da Joaquina e oceano Atlântico.',
    bestTime: 'Manhã clara ou fim de tarde.',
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
        node["leisure"="park"]["name"](around:4500,${lat},${lon});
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
    case 'cultura':
      return `
        [out:json][timeout:12];
        (
          node["tourism"~"^(museum|attraction)$"]["name"](${BBOX});
          way["tourism"~"^(museum|attraction)$"]["name"](${BBOX});
          node["historic"]["name"](${BBOX});
          way["historic"]["name"](${BBOX});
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
          node["tourism"="viewpoint"]["name"](${BBOX});
          node["natural"="peak"]["name"](${BBOX});
          node["waterway"="waterfall"]["name"](${BBOX});
          way["leisure"~"^(park|nature_reserve)$"]["name"](${BBOX});
          relation["route"="hiking"]["name"](${BBOX});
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
  if (tags.natural === 'beach') return 'praia'
  if (tags.amenity === 'restaurant') return 'gastronomia'
  if (tags.amenity === 'cafe' || tags.shop === 'coffee' || tags.shop === 'bakery') return 'cafe'
  if (['bar', 'pub', 'nightclub', 'music_venue'].includes(tags.amenity)) return 'bar_samba'
  if (tags.historic || tags.tourism === 'museum' || tags.tourism === 'attraction') return 'cultura'
  if (
    tags.amenity === 'marketplace' ||
    tags.craft === 'handicraft' ||
    /feira|mercado|artesanato/i.test(tags.name || '')
  ) {
    return 'feirinha'
  }
  if (
    tags.tourism === 'viewpoint' ||
    tags.leisure === 'park' ||
    tags.leisure === 'nature_reserve' ||
    tags.route === 'hiking' ||
    tags.natural === 'peak' ||
    tags.waterway === 'waterfall'
  ) {
    return 'outdoor'
  }
  return fallbackCategory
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
    else if (category === 'gastronomia') list.push('Culinária local', 'Almoço & jantar')
    else if (category === 'cafe') list.push('Café & doces', 'Pausa tranquila')
    else if (category === 'bar_samba') list.push('Drinks & petiscos', 'Clima noturno')
    else if (category === 'cultura') list.push('História & visual', 'Fotogênico')
    else if (category === 'feirinha') list.push('Artesanato', 'Cultura local')
    else if (category === 'outdoor') list.push('Contato com natureza', 'Vista panorâmica')
  }
  return list.slice(0, 4)
}

function inferPriceLevel(category, tags = {}) {
  if (category === 'praia' || category === 'outdoor') return 'Gratuito'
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
    case 'gastronomia':
      return 'Sabores de Floripa'
    case 'cafe':
      return 'Cafeteria & Padaria'
    case 'bar_samba':
      return 'Noite, Música & Chope'
    case 'cultura':
      return 'História & Pôr do Sol'
    case 'feirinha':
      return 'Feira & Artesanato'
    case 'outdoor':
      return 'Trilha, Parque ou Mirante'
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
      return `${name} fica${locText}. Ideal para curtir o mar, caminhar na orla e aproveitar o visual natural de Florianópolis.`
    case 'gastronomia':
      return `Restaurante localizado${street}${locText}. Ótima parada para saborear frutos do mar frescos e culinária regional da Ilha.`
    case 'cafe':
      return `Cafeteria/padaria localizada${street}${locText}. Boa pedida para um café especial, doces artesanais e pausa tranquila.`
    case 'bar_samba':
      return `Ponto noturno e gastronômico${street}${locText}. Excelente para petiscos, drinks, música ao vivo ou roda de samba.`
    case 'cultura':
      return `Ponto cultural e panorâmico${street}${locText}. Vale a visita para conhecer a história açoriana e garantir boas fotos.`
    case 'feirinha':
      return `Espaço de feira, mercado ou artesanato${street}${locText}. Vale garimpar produtos locais, gastronomia e cultura manezinha.`
    case 'outdoor':
      return `Atrativo ao ar livre${locText}. Leve água, protetor solar e calçado confortável para curtir o contato com a natureza.`
    default:
      return `Local de destaque${locText} na Ilha de Santa Catarina.`
  }
}

function defaultBestTime(category) {
  switch (category) {
    case 'praia':
      return 'Manhã (8h–11h) ou fim de tarde com sol mais suave.'
    case 'gastronomia':
      return 'Almoço (12h–14h) ou pôr do sol e jantar.'
    case 'cafe':
      return 'Manhã ou café da tarde (15h–18h).'
    case 'bar_samba':
      return 'Final da tarde e noite (a partir das 18h).'
    case 'cultura':
      return 'Final da tarde para luz dourada e pôr do sol.'
    case 'feirinha':
      return 'Manhãs de sábado ou fins de tarde em fins de semana.'
    case 'outdoor':
      return 'Início da manhã ou fim de tarde para evitar sol forte.'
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
      region,
      lat,
      lon,
      vibe: inferVibe(cat, tags),
      priceLevel: inferPriceLevel(cat, tags),
      highlights: extractHighlightsFromTags(tags, cat),
      openingHours: tags.opening_hours || null,
      accessTip: tags['addr:street']
        ? `Endereço aproximado: ${tags['addr:street']}${tags['addr:suburb'] ? `, ${tags['addr:suburb']}` : ''}.`
        : `Região ${region} da Ilha — confirme rota no Maps/Waze.`,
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
        region,
        lat,
        lon,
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
      const matchingFallback = ISLAND_FALLBACK_SPOTS.filter(
        (s) =>
          s.name.toLowerCase().includes(lower) ||
          s.summary.toLowerCase().includes(lower) ||
          s.vibe.toLowerCase().includes(lower) ||
          s.category.includes(normalizeCategory(lower))
      ).map((s) => ({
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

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

// Fallback curado da Ilha caso a API pública do Overpass sofra instabilidade/rate-limit momentâneo
const ISLAND_FALLBACK_SPOTS = [
  {
    id: 'fb-joaquina',
    name: 'Praia da Joaquina',
    category: 'praia',
    lat: -27.6295,
    lon: -48.4488,
    summary: 'Clássica do Leste com ondas fortes para surf, dunas famosas e faixa de areia ampla.',
    bestTime: 'Manhã cedo ou fim de tarde para ver as dunas.',
  },
  {
    id: 'fb-campeche',
    name: 'Praia do Campeche',
    category: 'praia',
    lat: -27.6798,
    lon: -48.4776,
    summary: 'Mar aberto cristalino voltado para a Ilha do Campeche, ótima para caminhadas na areia.',
    bestTime: 'Manhã com vento fraco ou terral.',
  },
  {
    id: 'fb-jurere',
    name: 'Praia de Jurerê',
    category: 'praia',
    lat: -27.4384,
    lon: -48.4987,
    summary: 'Águas calmas e mornas no Norte da Ilha, ideal para banho tranquilo e caminhadas na orla.',
    bestTime: 'Final da manhã até o pôr do sol.',
  },
  {
    id: 'fb-mole',
    name: 'Praia Mole',
    category: 'praia',
    lat: -27.6015,
    lon: -48.4335,
    summary: 'Visual cercado por morros verdes, point jovem, surf e quiosques animados.',
    bestTime: 'Entre 9h e 16h.',
  },
  {
    id: 'fb-santo-antonio',
    name: 'Santo Antônio de Lisboa',
    category: 'bar_samba',
    lat: -27.5089,
    lon: -48.5186,
    summary: 'Bairro histórico açoriano com bares pé na areia, ostras frescas e um dos pores do sol mais bonitos da Ilha.',
    bestTime: 'Fim de tarde para o pôr do sol e jantar.',
  },
  {
    id: 'fb-mercado-publico',
    name: 'Mercado Público de Florianópolis',
    category: 'bar_samba',
    lat: -27.5975,
    lon: -48.5529,
    summary: 'Coração cultural no Centro com boxes gastronômicos, música ao vivo e clima boêmio no vão central.',
    bestTime: 'Almoço ou happy hour a partir das 17h.',
  },
  {
    id: 'fb-lagoa-cafe',
    name: 'Centrinho da Lagoa da Conceição',
    category: 'cafe',
    lat: -27.6042,
    lon: -48.4648,
    summary: 'Polo charmoso de cafés especiais, padarias artesanais e gastronomia no coração da Ilha.',
    bestTime: 'Manhã ou fim de tarde.',
  },
  {
    id: 'fb-feira-lagoa',
    name: 'Feirinha da Lagoa da Conceição',
    category: 'feirinha',
    lat: -27.6033,
    lon: -48.4663,
    summary: 'Feira ao ar livre na Praça Bento Silvério com artesanato local, roupas e comidas típicas.',
    bestTime: 'Finais de semana entre 15h e 21h.',
  },
  {
    id: 'fb-trilha-lagoinha',
    name: 'Trilha da Lagoinha do Leste',
    category: 'outdoor',
    lat: -27.7728,
    lon: -48.4875,
    summary: 'Uma das trilhas mais cênicas da Ilha, conectando Pântano do Sul ou Matadeiro a uma praia selvagem e lagoa.',
    bestTime: 'Sair cedo (antes das 9h) com água e protetor.',
  },
  {
    id: 'fb-mirante-lagoa',
    name: 'Mirante Manoel de Menezes (Morro da Lagoa)',
    category: 'outdoor',
    lat: -27.6054,
    lon: -48.4778,
    summary: 'Vista panorâmica clássica da Lagoa da Conceição, dunas da Joaquina e mar aberto.',
    bestTime: 'Manhã clara ou pôr do sol.',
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
        node["amenity"~"^(cafe|bar|pub|marketplace)$"]["name"](around:3500,${lat},${lon});
        node["tourism"="viewpoint"]["name"](around:4500,${lat},${lon});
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
  if (tags.amenity === 'cafe' || tags.shop === 'coffee' || tags.shop === 'bakery') return 'cafe'
  if (['bar', 'pub', 'nightclub', 'music_venue'].includes(tags.amenity)) return 'bar_samba'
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

function buildSmartOsmSummary(name, category, tags = {}, region = '') {
  const street = tags['addr:street'] ? ` na ${tags['addr:street']}` : ''
  const suburb = tags['addr:suburb'] || ''
  const locText = suburb ? ` em ${suburb} (${region})` : ` na região ${region} da Ilha`

  switch (category) {
    case 'praia':
      return `${name} fica${locText}. Ideal para curtir o mar, caminhar na orla e aproveitar o visual natural de Florianópolis.`
    case 'cafe':
      return `Cafeteria/padaria localizada${street}${locText}. Ótima parada para um café passado, doces artesanais e pausa tranquila.`
    case 'bar_samba':
      return `Ponto noturno e gastronômico${street}${locText}. Boa pedida para petiscos, drinks, música ao vivo ou roda de samba.`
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
    case 'cafe':
      return 'Manhã ou café da tarde (15h–18h).'
    case 'bar_samba':
      return 'Final da tarde e noite (a partir das 18h).'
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

    // Evita nomes genéricos ou duplicados muito próximos
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    const cat =
      requestedCategory === 'perto'
        ? inferCategoryFromTags(el.tags, 'praia')
        : requestedCategory

    const region = getIslandRegion(lat, lon)
    parsed.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      category: cat,
      region,
      lat,
      lon,
      summary: buildSmartOsmSummary(name, cat, el.tags, region),
      bestTime: defaultBestTime(cat),
      source: 'osm',
      tags: el.tags || {},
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

    // Ordenação: se tiver GPS ou for "perto", ordena por distância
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

    // Limita a 16 resultados mais relevantes para manter o mapa limpo
    places = places.slice(0, 16)

    if (places.length === 0) {
      places = getFallbackByCategory(category, userLocation)
    }

    QUERY_CACHE.set(cacheKey, { timestamp: Date.now(), data: places })
    return places
  } catch {
    const fallback = getFallbackByCategory(category, userLocation)
    return fallback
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
  if (!clean) return []

  const cacheKey = `nom:${clean.toLowerCase()}`
  const cached = QUERY_CACHE.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data
  }

  // Checa se usuário pediu algo explicitamente no continente / fora da Ilha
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
        summary: suburb
          ? `Localizado em ${suburb} (${region} da Ilha). Veja o clima ao vivo e trace sua rota abaixo.`
          : `Ponto encontrado na região ${region} da Ilha de Florianópolis.`,
        bestTime: defaultBestTime(category),
        source: 'osm',
      })
    }

    // Fallback inteligente sobre curadoria caso Nominatim não retorne hits para termos gerais
    if (places.length === 0) {
      const matchingFallback = ISLAND_FALLBACK_SPOTS.filter(
        (s) =>
          s.name.toLowerCase().includes(lower) ||
          s.summary.toLowerCase().includes(lower) ||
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

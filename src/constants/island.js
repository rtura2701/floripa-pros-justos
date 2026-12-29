export const ISLAND_BOUNDS = {
  minLat: -27.88,
  maxLat: -27.37,
  minLon: -48.62,
  maxLon: -48.35,
  center: [-27.595, -48.475],
  leafletBounds: [
    [-27.89, -48.63],
    [-27.36, -48.34],
  ],
}

export const CATEGORIES = {
  praia: {
    id: 'praia',
    label: 'Praias',
    singular: 'Praia',
    color: '#0095E8',
    bgSoft: '#E3F4FF',
    textColor: '#0068A8',
    borderColor: '#9ED8FF',
  },
  mirantes: {
    id: 'mirantes',
    label: 'Mirantes',
    singular: 'Mirante',
    color: '#FF6B2B',
    bgSoft: '#FFF0E6',
    textColor: '#C2410C',
    borderColor: '#FFC5A8',
  },
  cultura: {
    id: 'cultura',
    label: 'Parques & Cultura',
    singular: 'Parque & Cultura',
    color: '#2563EB',
    bgSoft: '#E8F0FF',
    textColor: '#1947B8',
    borderColor: '#B4CDFF',
  },
  gastronomia: {
    id: 'gastronomia',
    label: 'Gastronomia',
    singular: 'Gastronomia',
    color: '#E85D04',
    bgSoft: '#FFF0E8',
    textColor: '#B84300',
    borderColor: '#FFC4AC',
  },
  cafe: {
    id: 'cafe',
    label: 'Café',
    singular: 'Café',
    color: '#D97706',
    bgSoft: '#FEF3DF',
    textColor: '#9B5104',
    borderColor: '#F9D699',
  },
  bar_samba: {
    id: 'bar_samba',
    label: 'Bar & Samba',
    singular: 'Bar & Samba',
    color: '#F02D65',
    bgSoft: '#FFE8F0',
    textColor: '#B51746',
    borderColor: '#FFB3C9',
  },
  feirinha: {
    id: 'feirinha',
    label: 'Feirinha',
    singular: 'Feirinha',
    color: '#FF9F1C',
    bgSoft: '#FFF5DF',
    textColor: '#B26800',
    borderColor: '#FFE09E',
  },
  outdoor: {
    id: 'outdoor',
    label: 'Trilhas',
    singular: 'Trilha & Natureza',
    color: '#00A878',
    bgSoft: '#E2F8F0',
    textColor: '#007553',
    borderColor: '#9CE5CC',
  },
}

export const FILTER_CHIPS = [
  { id: 'praia', label: 'Praias' },
  { id: 'mirantes', label: 'Mirantes' },
  { id: 'cultura', label: 'Parques & Cultura' },
  { id: 'feirinha', label: 'Feirinha' },
  { id: 'gastronomia', label: 'Gastronomia' },
  { id: 'cafe', label: 'Café' },
  { id: 'bar_samba', label: 'Bar & Samba' },
  { id: 'outdoor', label: 'Trilhas' },
  { id: 'perto', label: 'Perto de mim' },
  { id: 'salvos', label: 'Salvos' },
]

export function isInsideIsland(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number' || Number.isNaN(lat) || Number.isNaN(lon)) {
    return false
  }
  return (
    lat >= ISLAND_BOUNDS.minLat &&
    lat <= ISLAND_BOUNDS.maxLat &&
    lon >= ISLAND_BOUNDS.minLon &&
    lon <= ISLAND_BOUNDS.maxLon
  )
}

export function getIslandRegion(lat, lon, hint = '') {
  const normalizedHint = (hint || '').toLowerCase()
  if (normalizedHint.includes('norte')) return 'Norte'
  if (normalizedHint.includes('sul')) return 'Sul'
  if (normalizedHint.includes('leste')) return 'Leste'
  if (normalizedHint.includes('centro') || normalizedHint.includes('lagoa')) return 'Centro/Lagoa'

  if (typeof lat !== 'number' || typeof lon !== 'number') return 'Centro/Lagoa'

  if (lat > -27.515) return 'Norte'
  if (lat < -27.655) return 'Sul'
  if (lon > -48.46) return 'Leste'
  return 'Centro/Lagoa'
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function formatDistance(km) {
  if (km == null || Number.isNaN(km)) return null
  if (km < 1) {
    return `${Math.round(km * 1000)} m`
  }
  return `${km.toFixed(1).replace('.', ',')} km`
}

export function normalizeCategory(raw) {
  const text = (raw || '').toLowerCase().trim()
  if (
    text.includes('mirante') ||
    text.includes('nascer') ||
    text.includes('pôr do sol') ||
    text.includes('por do sol') ||
    text.includes('viewpoint')
  ) {
    return 'mirantes'
  }
  if (text.includes('praia') || text.includes('beach')) return 'praia'
  if (
    text.includes('gastron') ||
    text.includes('restaur') ||
    text.includes('ostra') ||
    text.includes('frutos') ||
    text.includes('camar') ||
    text.includes('seafood') ||
    text.includes('comer')
  ) {
    return 'gastronomia'
  }
  if (text.includes('café') || text.includes('cafe') || text.includes('coffee') || text.includes('padaria')) {
    return 'cafe'
  }
  if (
    text.includes('bar') ||
    text.includes('samba') ||
    text.includes('pub') ||
    text.includes('música') ||
    text.includes('musica') ||
    text.includes('cervej') ||
    text.includes('pagode')
  ) {
    return 'bar_samba'
  }
  if (
    text.includes('cultur') ||
    text.includes('parque') ||
    text.includes('jardim') ||
    text.includes('museu') ||
    text.includes('forte') ||
    text.includes('fortalez') ||
    text.includes('histór') ||
    text.includes('histor') ||
    text.includes('ponte')
  ) {
    return 'cultura'
  }
  if (
    text.includes('feira') ||
    text.includes('feirinha') ||
    text.includes('artesan') ||
    text.includes('mercado')
  ) {
    return 'feirinha'
  }
  if (
    text.includes('outdoor') ||
    text.includes('trilha') ||
    text.includes('cachoeira') ||
    text.includes('duna') ||
    text.includes('lagoa do peri')
  ) {
    return 'outdoor'
  }
  return 'praia'
}

export function getWindAdviceForRegion(region, windSpeed, windDir) {
  if (typeof windSpeed !== 'number' || !windDir) return null
  if (windSpeed >= 24) {
    if (windDir.startsWith('S')) {
      return region === 'Norte' || region === 'Centro/Lagoa'
        ? 'Vento Sul forte hoje, mas esta região costuma ficar mais abrigada.'
        : 'Vento Sul forte hoje — mar mais mexido na costa Leste/Sul.'
    }
    if (windDir.startsWith('N')) {
      return region === 'Sul'
        ? 'Vento Norte/NE forte hoje, porém o Sul tende a ficar mais protegido.'
        : 'Vento Norte/NE intenso — atenção a rajadas em praias abertas.'
    }
    return `Vento moderado/forte (${windSpeed} km/h ${windDir}) hoje.`
  }
  if (windSpeed <= 12) {
    return `Vento leve (${windSpeed} km/h ${windDir}) — ótimo momento para aproveitar ao ar livre.`
  }
  return `Brisa costeira de ${windSpeed} km/h (${windDir}).`
}

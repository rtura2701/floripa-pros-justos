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
    color: '#0E9AA7',
    bgSoft: '#E8F6F8',
    textColor: '#0A6F79',
    borderColor: '#BBE6EB',
    svgGlyph: 'waves',
  },
  cafe: {
    id: 'cafe',
    label: 'Café',
    singular: 'Café',
    color: '#B86B1B',
    bgSoft: '#FBF1E4',
    textColor: '#8C4E0E',
    borderColor: '#F0D5B2',
    svgGlyph: 'coffee',
  },
  bar_samba: {
    id: 'bar_samba',
    label: 'Bar & Samba',
    singular: 'Bar & Samba',
    color: '#C84B45',
    bgSoft: '#FCECEB',
    textColor: '#9E332E',
    borderColor: '#F3C5C3',
    svgGlyph: 'music',
  },
  feirinha: {
    id: 'feirinha',
    label: 'Feirinha',
    singular: 'Feirinha',
    color: '#E8982A',
    bgSoft: '#FDF3E3',
    textColor: '#A8660C',
    borderColor: '#F6D9AE',
    svgGlyph: 'shopping-bag',
  },
  outdoor: {
    id: 'outdoor',
    label: 'Outdoor',
    singular: 'Outdoor & Trilha',
    color: '#2A8C5E',
    bgSoft: '#E7F5EE',
    textColor: '#1E6945',
    borderColor: '#BCE2CE',
    svgGlyph: 'compass',
  },
}

export const FILTER_CHIPS = [
  { id: 'praia', label: 'Praias' },
  { id: 'cafe', label: 'Café' },
  { id: 'bar_samba', label: 'Bar & Samba' },
  { id: 'feirinha', label: 'Feirinha' },
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'perto', label: 'Perto de mim' },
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
  if (text.includes('praia') || text.includes('beach')) return 'praia'
  if (text.includes('café') || text.includes('cafe') || text.includes('coffee') || text.includes('padaria')) {
    return 'cafe'
  }
  if (
    text.includes('bar') ||
    text.includes('samba') ||
    text.includes('pub') ||
    text.includes('música') ||
    text.includes('musica') ||
    text.includes('cervej')
  ) {
    return 'bar_samba'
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
    text.includes('mirante') ||
    text.includes('parque') ||
    text.includes('cachoeira') ||
    text.includes('duna')
  ) {
    return 'outdoor'
  }
  return 'praia'
}

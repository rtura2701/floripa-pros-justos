const WIKI_CACHE = new Map()

function normalizeText(value) {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

function isRelevantWikiResult(title, extract, placeName) {
  const normTitle = normalizeText(title)
  const normExtract = normalizeText(extract)
  const normPlace = normalizeText(placeName)

  if (!normTitle || !normExtract) return false

  // Must either mention Florianopolis / Santa Catarina OR match a multi-word place name closely
  const geoMatch =
    normExtract.includes('florianopolis') ||
    normExtract.includes('santa catarina') ||
    normExtract.includes('ilha de santa catarina') ||
    normTitle.includes('florianopolis')

  const tokens = normPlace
    .split(/\s+/)
    .filter((w) => w.length > 3 && !['praia', 'lagoa', 'cafe', 'bar', 'feira', 'trilha', 'mirante'].includes(w))

  const nameMatch = tokens.some((token) => normTitle.includes(token))

  return geoMatch && (nameMatch || normTitle.includes(normPlace) || normPlace.includes(normTitle))
}

async function queryWikipediaLang(lang, searchQuery, placeName) {
  const url = new URL(`https://${lang}.wikipedia.org/w/api.php`)
  url.searchParams.set('action', 'query')
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')
  url.searchParams.set('generator', 'search')
  url.searchParams.set('gsrsearch', searchQuery)
  url.searchParams.set('gsrlimit', '4')
  url.searchParams.set('prop', 'extracts|pageimages')
  url.searchParams.set('exintro', '1')
  url.searchParams.set('explaintext', '1')
  url.searchParams.set('exsentences', '3')
  url.searchParams.set('piprop', 'thumbnail')
  url.searchParams.set('pithumbsize', '900')

  const res = await fetch(url.toString())
  if (!res.ok) return null
  const data = await res.json()
  const pages = Object.values(data?.query?.pages || {})
  if (!pages.length) return null

  pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99))

  for (const page of pages) {
    if (isRelevantWikiResult(page.title, page.extract, placeName)) {
      return {
        title: page.title,
        extract: page.extract || '',
        imageUrl: page.thumbnail?.source || null,
        lang,
      }
    }
  }
  return null
}

async function queryWikimediaCommons(searchQuery, placeName) {
  const url = new URL('https://commons.wikimedia.org/w/api.php')
  url.searchParams.set('action', 'query')
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')
  url.searchParams.set('generator', 'search')
  url.searchParams.set('gsrnamespace', '6')
  url.searchParams.set('gsrsearch', searchQuery)
  url.searchParams.set('gsrlimit', '5')
  url.searchParams.set('prop', 'imageinfo')
  url.searchParams.set('iiprop', 'url|mime')
  url.searchParams.set('iiurlwidth', '900')

  const res = await fetch(url.toString())
  if (!res.ok) return null
  const data = await res.json()
  const pages = Object.values(data?.query?.pages || {})
  if (!pages.length) return null

  const normPlace = normalizeText(placeName)
  const significantTokens = normPlace
    .split(/\s+/)
    .filter((t) => t.length > 3 && !['praia', 'lagoa', 'ilha'].includes(t))

  for (const page of pages) {
    const info = page.imageinfo?.[0]
    const mime = info?.mime || ''
    if (!mime.startsWith('image/') || mime === 'image/svg+xml' || mime === 'image/tiff') {
      continue
    }
    const normTitle = normalizeText(page.title)
    const hasGeo =
      normTitle.includes('florianopolis') ||
      normTitle.includes('santa catarina') ||
      significantTokens.some((tok) => normTitle.includes(tok))

    if (hasGeo && (info.thumburl || info.url)) {
      return info.thumburl || info.url
    }
  }
  return null
}

export async function fetchWikiDetails(placeName, category = 'praia') {
  const cacheKey = `${normalizeText(placeName)}::${category}`
  if (WIKI_CACHE.has(cacheKey)) {
    return WIKI_CACHE.get(cacheKey)
  }

  // Only search Wikipedia/Commons aggressively for landmarks, beaches, neighborhoods, outdoor spots
  // For small shops/bars/cafes we still try, but avoid returning unrelated articles
  const queries = [`${placeName} Florianópolis`, `${placeName} Santa Catarina`]

  let result = { summary: null, imageUrl: null, sourceLang: null }

  try {
    // 1. Portuguese Wikipedia
    for (const q of queries) {
      const pt = await queryWikipediaLang('pt', q, placeName)
      if (pt) {
        result.summary = pt.extract || null
        result.imageUrl = pt.imageUrl || null
        result.sourceLang = 'pt'
        break
      }
    }

    // 2. Fallback to English Wikipedia if missing summary or image
    if (!result.summary || !result.imageUrl) {
      const en = await queryWikipediaLang('en', `${placeName} Florianopolis`, placeName)
      if (en) {
        if (!result.summary && en.extract) {
          result.summary = en.extract
          result.sourceLang = 'en'
        }
        if (!result.imageUrl && en.imageUrl) {
          result.imageUrl = en.imageUrl
        }
      }
    }

    // 3. Fallback to Wikimedia Commons for photo
    if (!result.imageUrl) {
      const commonsUrl = await queryWikimediaCommons(
        `${placeName} Florianópolis`,
        placeName
      )
      if (commonsUrl) {
        result.imageUrl = commonsUrl
      }
    }
  } catch {
    // Fail silently and let PlaceCard render editorial fallback placeholder
  }

  WIKI_CACHE.set(cacheKey, result)
  return result
}

const WIKI_CACHE = new Map()
const IN_FLIGHT = new Map()

let wikiQueue = Promise.resolve()
function enqueueWiki(fn) {
  const next = wikiQueue.then(async () => {
    const res = await fn()
    await new Promise((r) => setTimeout(r, 150))
    return res
  })
  wikiQueue = next.catch(() => {})
  return next
}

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

  const geoMatch =
    normExtract.includes('florianopolis') ||
    normExtract.includes('santa catarina') ||
    normExtract.includes('ilha de santa catarina') ||
    normTitle.includes('florianopolis')

  const tokens = normPlace
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 3 &&
        !['praia', 'lagoa', 'cafe', 'bar', 'feira', 'trilha', 'mirante', 'parque', 'trapiche'].includes(w)
    )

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

async function queryWikimediaCommonsGallery(searchQuery, placeName, limit = 8) {
  const url = new URL('https://commons.wikimedia.org/w/api.php')
  url.searchParams.set('action', 'query')
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')
  url.searchParams.set('generator', 'search')
  url.searchParams.set('gsrnamespace', '6')
  url.searchParams.set('gsrsearch', searchQuery)
  url.searchParams.set('gsrlimit', String(limit))
  url.searchParams.set('prop', 'imageinfo')
  url.searchParams.set('iiprop', 'url|mime')
  url.searchParams.set('iiurlwidth', '900')

  const res = await fetch(url.toString())
  if (!res.ok) return []
  const data = await res.json()
  const pages = Object.values(data?.query?.pages || {})
  if (!pages.length) return []

  const normPlace = normalizeText(placeName)
  const significantTokens = normPlace
    .split(/\s+/)
    .filter((t) => t.length > 3 && !['praia', 'lagoa', 'ilha', 'morro', 'mirante'].includes(t))

  const urls = []
  for (const page of pages) {
    const info = page.imageinfo?.[0]
    const mime = info?.mime || ''
    if (!mime.startsWith('image/') || mime === 'image/svg+xml' || mime === 'image/tiff') {
      continue
    }
    const normTitle = normalizeText(page.title)
    if (/bandeira|flag|brasao|map|locator|landsat/i.test(normTitle)) {
      continue
    }
    const hasGeo =
      normTitle.includes('florianopolis') ||
      normTitle.includes('santa catarina') ||
      significantTokens.some((tok) => normTitle.includes(tok))

    const img = info.thumburl || info.url
    if (hasGeo && img && !urls.includes(img)) {
      urls.push(img)
    }
  }
  return urls
}

export async function fetchWikiDetails(placeName, category = 'praia', customQuery = null) {
  const effectiveName = (customQuery || placeName || '').trim()
  const cacheKey = `${normalizeText(effectiveName)}::${category}`
  if (WIKI_CACHE.has(cacheKey)) {
    return WIKI_CACHE.get(cacheKey)
  }

  if (IN_FLIGHT.has(cacheKey)) {
    return IN_FLIGHT.get(cacheKey)
  }

  const promise = enqueueWiki(async () => {
    if (WIKI_CACHE.has(cacheKey)) {
      return WIKI_CACHE.get(cacheKey)
    }

    const queries = [`${effectiveName} Florianópolis`, `${effectiveName} Santa Catarina`]

    let summary = null
    const images = []

    const addImage = (url) => {
      if (url && !images.includes(url)) {
        images.push(url)
      }
    }

    try {
      for (const q of queries) {
        const pt = await queryWikipediaLang('pt', q, effectiveName)
        if (pt) {
          if (pt.extract) summary = pt.extract
          addImage(pt.imageUrl)
          break
        }
      }

      if (!summary || images.length === 0) {
        const en = await queryWikipediaLang('en', `${effectiveName} Florianopolis`, effectiveName)
        if (en) {
          if (!summary && en.extract) summary = en.extract
          addImage(en.imageUrl)
        }
      }

      const commonsImages = await queryWikimediaCommonsGallery(
        `${effectiveName} Florianópolis`,
        effectiveName,
        8
      )
      for (const url of commonsImages) {
        addImage(url)
        if (images.length >= 4) break
      }
    } catch {
      // Fail silently
    }

    const result = {
      summary,
      imageUrl: images[0] || null,
      images,
    }

    WIKI_CACHE.set(cacheKey, result)
    IN_FLIGHT.delete(cacheKey)
    return result
  })

  IN_FLIGHT.set(cacheKey, promise)
  return promise
}

const WEATHER_CACHE = new Map()
const IN_FLIGHT = new Map()
const CACHE_TTL_MS = 15 * 60 * 1000 // 15 minutos

function describeWmoCode(code) {
  if (code === 0) return { label: 'Sol e céu limpo', icon: 'sun' }
  if (code === 1 || code === 2) return { label: 'Poucas nuvens', icon: 'cloud-sun' }
  if (code === 3) return { label: 'Nublado', icon: 'cloud' }
  if (code === 45 || code === 48) return { label: 'Neblina costeira', icon: 'cloud-fog' }
  if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Garoa leve', icon: 'cloud-drizzle' }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return { label: 'Chuva na área', icon: 'cloud-rain' }
  }
  if ([95, 96, 99].includes(code)) return { label: 'Trovoadas', icon: 'cloud-lightning' }
  return { label: 'Tempo variável', icon: 'cloud-sun' }
}

function compassDirection(deg) {
  if (typeof deg !== 'number' || Number.isNaN(deg)) return ''
  const dirs = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO']
  return dirs[Math.round(deg / 45) % 8]
}

// Fila simples para evitar rajadas de requisições simultâneas no Open-Meteo (429)
let queueChain = Promise.resolve()
function enqueueRequest(fn) {
  const run = queueChain.then(async () => {
    const result = await fn()
    await new Promise((r) => setTimeout(r, 120))
    return result
  })
  queueChain = run.catch(() => {})
  return run
}

export async function fetchLocalWeather(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number') {
    throw new Error('Coordenadas inválidas para consultar o clima.')
  }

  // Grade de ~10km (1 casa decimal) agrupa regiões da Ilha (Norte, Centro/Leste, Sul) evitando 429
  const cacheKey = `${lat.toFixed(1)},${lon.toFixed(1)}`
  const cached = WEATHER_CACHE.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data
  }

  if (IN_FLIGHT.has(cacheKey)) {
    return IN_FLIGHT.get(cacheKey)
  }

  const requestPromise = enqueueRequest(async () => {
    const cachedAgain = WEATHER_CACHE.get(cacheKey)
    if (cachedAgain && Date.now() - cachedAgain.timestamp < CACHE_TTL_MS) {
      return cachedAgain.data
    }

    const url = new URL('https://api.open-meteo.com/v1/forecast')
    url.searchParams.set('latitude', lat.toFixed(2))
    url.searchParams.set('longitude', lon.toFixed(2))
    url.searchParams.set(
      'current',
      'temperature_2m,weather_code,wind_speed_10m,wind_direction_10m'
    )
    url.searchParams.set('hourly', 'precipitation_probability')
    url.searchParams.set('daily', 'sunrise,sunset')
    url.searchParams.set('forecast_days', '1')
    url.searchParams.set('timezone', 'America/Sao_Paulo')

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)

    try {
      const res = await fetch(url.toString(), { signal: controller.signal })
      if (!res.ok) {
        const anyCached = WEATHER_CACHE.values().next().value
        if (anyCached?.data) return anyCached.data
        throw new Error(`Erro ao consultar Open-Meteo (${res.status})`)
      }

      const json = await res.json()
      const current = json.current || {}
      const hourlyTimes = json.hourly?.time || []
      const hourlyRain = json.hourly?.precipitation_probability || []
      const sunriseRaw = json.daily?.sunrise?.[0]
      const sunsetRaw = json.daily?.sunset?.[0]

      let rainChance = 0
      if (hourlyTimes.length > 0 && current.time) {
        const currentHourPrefix = current.time.slice(0, 13)
        const idx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix))
        const matched = idx >= 0 ? hourlyRain[idx] : hourlyRain[0]
        if (typeof matched === 'number') {
          rainChance = matched
        }
      }

      const meta = describeWmoCode(current.weather_code)
      const data = {
        temperature: Math.round(current.temperature_2m ?? 24),
        windSpeed: Math.round(current.wind_speed_10m ?? 12),
        windDir: compassDirection(current.wind_direction_10m),
        rainChance: Math.round(rainChance),
        weatherLabel: meta.label,
        weatherIcon: meta.icon,
        sunrise: sunriseRaw ? sunriseRaw.slice(11, 16) : null,
        sunset: sunsetRaw ? sunsetRaw.slice(11, 16) : null,
      }

      WEATHER_CACHE.set(cacheKey, { timestamp: Date.now(), data })
      return data
    } finally {
      clearTimeout(timeout)
      IN_FLIGHT.delete(cacheKey)
    }
  })

  IN_FLIGHT.set(cacheKey, requestPromise)
  return requestPromise
}

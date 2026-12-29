const WEATHER_CACHE = new Map()
const IN_FLIGHT = new Map()
const MARINE_CACHE = { timestamp: 0, data: null }
const CACHE_TTL_MS = 15 * 60 * 1000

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

export async function fetchMarineConditions() {
  if (MARINE_CACHE.data && Date.now() - MARINE_CACHE.timestamp < CACHE_TTL_MS) {
    return MARINE_CACHE.data
  }

  const url = new URL('https://marine-api.open-meteo.com/v1/marine')
  url.searchParams.set('latitude', '-27.63')
  url.searchParams.set('longitude', '-48.44')
  url.searchParams.set('current', 'wave_height,wave_period')
  url.searchParams.set('timezone', 'America/Sao_Paulo')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 7000)

  try {
    const res = await fetch(url.toString(), { signal: controller.signal })
    if (!res.ok) return null
    const json = await res.json()
    const current = json.current || {}
    if (typeof current.wave_height !== 'number') return null

    const data = {
      waveHeight: Number(current.wave_height.toFixed(1)),
      wavePeriod: Math.round(current.wave_period ?? 7),
    }
    MARINE_CACHE.timestamp = Date.now()
    MARINE_CACHE.data = data
    return data
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

export async function fetchLocalWeather(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number') {
    throw new Error('Coordenadas inválidas para consultar o clima.')
  }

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
    url.searchParams.set('hourly', 'temperature_2m,precipitation_probability')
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
      const hourlyTemp = json.hourly?.temperature_2m || []
      const sunriseRaw = json.daily?.sunrise?.[0]
      const sunsetRaw = json.daily?.sunset?.[0]

      let currentIdx = 0
      if (hourlyTimes.length > 0 && current.time) {
        const currentHourPrefix = current.time.slice(0, 13)
        const matchedIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix))
        if (matchedIdx >= 0) currentIdx = matchedIdx
      }

      const rainChance =
        typeof hourlyRain[currentIdx] === 'number' ? hourlyRain[currentIdx] : 0

      // Previsão resumida para as próximas 3–6 horas
      const nextHours = []
      for (let offset = 2; offset <= 6; offset += 2) {
        const i = currentIdx + offset
        if (i < hourlyTimes.length) {
          nextHours.push({
            hour: hourlyTimes[i].slice(11, 16),
            temp: Math.round(hourlyTemp[i] ?? current.temperature_2m ?? 24),
            rain: Math.round(hourlyRain[i] ?? 0),
          })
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
        nextHours,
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

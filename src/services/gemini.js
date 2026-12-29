import {
  getIslandRegion,
  ISLAND_BOUNDS,
  isInsideIsland,
  normalizeCategory,
} from '../constants/island'

export const GEMINI_STORAGE_KEY = 'ilhaguia_gemini_key'

export function getStoredGeminiKey() {
  try {
    const local = localStorage.getItem(GEMINI_STORAGE_KEY)?.trim()
    if (local) return { key: local, source: 'localStorage' }
  } catch {
    // ignore storage errors
  }
  const envKey = import.meta.env.VITE_GEMINI_API_KEY?.trim()
  if (envKey) return { key: envKey, source: 'env' }
  return { key: '', source: null }
}

export function saveGeminiKey(key) {
  const clean = (key || '').trim()
  if (!clean) {
    localStorage.removeItem(GEMINI_STORAGE_KEY)
    return
  }
  localStorage.setItem(GEMINI_STORAGE_KEY, clean)
}

export function clearGeminiKey() {
  localStorage.removeItem(GEMINI_STORAGE_KEY)
}

export async function testGeminiKey(candidateKey) {
  const key = (candidateKey || '').trim() || getStoredGeminiKey().key
  if (!key) {
    return { ok: false, message: 'Cole uma chave da Gemini API antes de testar.' }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    key
  )}`

  const runProbe = async (withSearch) => {
    const body = {
      contents: [{ role: 'user', parts: [{ text: 'Responda apenas: OK' }] }],
      generationConfig: { temperature: 0 },
    }
    if (withSearch) {
      body.tools = [{ google_search: {} }]
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return res
  }

  try {
    const searchRes = await runProbe(true)
    if (searchRes.ok) {
      return {
        ok: true,
        searchSupported: true,
        message: 'Tudo certo! Agente Gemini + Pesquisa Google ao vivo ativos.',
      }
    }

    if (searchRes.status === 401 || searchRes.status === 403) {
      return { ok: false, message: 'Chave inválida ou sem permissão no Google AI Studio.' }
    }

    const plainRes = await runProbe(false)
    if (plainRes.ok) {
      return {
        ok: true,
        searchSupported: false,
        message: 'Chave válida! Agente Gemini ativo (sem busca web neste projeto).',
      }
    }

    const errJson = await plainRes.json().catch(() => ({}))
    return {
      ok: false,
      message: errJson?.error?.message || `Erro ao validar chave (HTTP ${plainRes.status}).`,
    }
  } catch {
    return {
      ok: false,
      message: 'Falha de rede ao testar a Gemini API. Confira sua conexão.',
    }
  }
}

const SYSTEM_PROMPT = `Você é o Agente de Viagem em Tempo Real do "Floripa pros Justos", especialista EXCLUSIVAMENTE na Ilha de Santa Catarina (Florianópolis - SC, Brasil).

REGRAS GEOGRÁFICAS RÍGIDAS:
1. Você só pode recomendar lugares localizados DENTRO da Ilha de Santa Catarina (bounding box: latitude entre -27.88 e -27.37, longitude entre -48.62 e -48.35).
2. Se o usuário pedir recomendações no Continente (ex.: Estreito, Coqueiros, São José, Palhoça, Biguaçu, Balneário Camboriú, Bombinhas, Garopaba, Guarda do Embaú ou qualquer cidade fora da Ilha), NÃO recomende locais fora da Ilha. Defina "outOfIsland": true, explique educadamente em português que o app atende apenas a Ilha de Florianópolis e sugira 1 ou 2 equivalentes dentro da Ilha no campo "reply" (mantendo "places": []).
3. Leve em conta o horário/dia atual em Florianópolis e o clima/vento ao vivo informados no contexto do usuário para recomendar os melhores lugares AGORA (ex.: vento Sul forte -> praias mais abrigadas do Norte/Lagoa; dia de chuva -> cafés/Mercado Público/cultura).
4. Responda APENAS com um objeto JSON válido seguindo exatamente esta estrutura:
{
  "outOfIsland": false,
  "reply": "Resumo prático de agente de viagem (2 a 3 frases objetivas considerando o clima/momento atual).",
  "places": [
    {
      "name": "Nome real e preciso do local na Ilha",
      "category": "praia" | "gastronomia" | "cafe" | "bar_samba" | "cultura" | "feirinha" | "outdoor",
      "region": "Norte" | "Sul" | "Leste" | "Centro/Lagoa",
      "vibe": "Frase curta de estilo (ex: Ostras & Pôr do Sol)",
      "priceLevel": "Gratuito" | "$–$$" | "$$–$$$",
      "highlights": ["Dica 1", "Dica 2", "Dica 3"],
      "accessTip": "Dica rápida de trânsito, acesso ou estacionamento",
      "summary": "Resumo prático do que fazer, pedir ou observar no local.",
      "bestTime": "Melhor horário considerando clima/movimento",
      "lat": -27.6042,
      "lon": -48.4648
    }
  ]
}
5. Retorne entre 2 e 5 lugares reais dentro de lat [-27.88, -27.37] e lon [-48.62, -48.35].`

function extractJsonFromText(rawText) {
  const cleaned = (rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    const firstBrace = cleaned.indexOf('{')
    const lastBrace = cleaned.lastIndexOf('}')
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1))
    }
    throw new Error('Não foi possível interpretar a resposta estruturada da IA.')
  }
}

function extractGroundingSources(candidate) {
  const chunks = candidate?.groundingMetadata?.groundingChunks || []
  const seen = new Set()
  const sources = []
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri
    const title = chunk?.web?.title
    if (!uri || seen.has(uri)) continue
    seen.add(uri)
    sources.push({
      title: title || uri,
      url: uri,
    })
  }
  return sources.slice(0, 4)
}

function buildRealtimeContext(userLocation, islandWeather) {
  const nowFloripa = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date())

  const parts = [`Data/hora atual em Florianópolis: ${nowFloripa}.`]

  if (islandWeather) {
    parts.push(
      `Clima ao vivo na Ilha: ${islandWeather.temperature}°C, ${islandWeather.weatherLabel}, vento ${islandWeather.windSpeed} km/h (${islandWeather.windDir}), ${islandWeather.rainChance}% chance de chuva.`
    )
  }

  if (userLocation) {
    parts.push(
      `GPS atual do usuário na Ilha: lat ${userLocation.lat.toFixed(4)}, lon ${userLocation.lon.toFixed(4)}.`
    )
  }

  return parts.join('\n')
}

async function callGeminiModel({
  model,
  apiKey,
  userPrompt,
  contextText,
  useSearchGrounding,
}) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`

  const body = {
    systemInstruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: `${contextText}\n\nPedido do viajante: ${userPrompt}` }],
      },
    ],
    generationConfig: useSearchGrounding
      ? { temperature: 0.35 }
      : { temperature: 0.35, responseMimeType: 'application/json' },
  }

  if (useSearchGrounding) {
    body.tools = [{ google_search: {} }]
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 18000)

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}))
      const msg = errJson?.error?.message || `HTTP ${res.status}`
      const err = new Error(msg)
      err.status = res.status
      throw err
    }

    const data = await res.json()
    const candidate = data?.candidates?.[0]
    const rawText = candidate?.content?.parts?.map((p) => p.text || '').join('\n').trim()
    if (!rawText) {
      throw new Error('A Gemini API retornou uma resposta vazia.')
    }

    const parsed = extractJsonFromText(rawText)
    const sources = extractGroundingSources(candidate)
    return { parsed, sources, grounded: useSearchGrounding && sources.length > 0 }
  } finally {
    clearTimeout(timeout)
  }
}

export async function askGeminiAssistant(
  userPrompt,
  { userLocation = null, islandWeather = null, liveWebSearch = true } = {}
) {
  const { key } = getStoredGeminiKey()
  if (!key) {
    throw new Error('NO_KEY')
  }

  const contextText = buildRealtimeContext(userLocation, islandWeather)

  let response
  try {
    if (liveWebSearch) {
      try {
        response = await callGeminiModel({
          model: 'gemini-2.5-flash',
          apiKey: key,
          userPrompt,
          contextText,
          useSearchGrounding: true,
        })
      } catch (groundingErr) {
        // Se grounding não for permitido ou retornar formato inválido, faz fallback imediato para JSON estruturado
        if (groundingErr.status === 401 || groundingErr.status === 403) {
          throw groundingErr
        }
        response = await callGeminiModel({
          model: 'gemini-2.5-flash',
          apiKey: key,
          userPrompt,
          contextText,
          useSearchGrounding: false,
        })
      }
    } else {
      response = await callGeminiModel({
        model: 'gemini-2.5-flash',
        apiKey: key,
        userPrompt,
        contextText,
        useSearchGrounding: false,
      })
    }
  } catch (err) {
    if (err.status === 404) {
      response = await callGeminiModel({
        model: 'gemini-2.0-flash',
        apiKey: key,
        userPrompt,
        contextText,
        useSearchGrounding: false,
      })
    } else if (err.status === 400 || err.status === 401 || err.status === 403) {
      throw new Error('Chave da Gemini API inválida ou sem permissão. Verifique em Configurações.')
    } else if (err.status === 429) {
      throw new Error(
        'Limite gratuito da Gemini API atingido agora. Aguarde alguns segundos ou use as categorias do app.'
      )
    } else if (err.name === 'AbortError') {
      throw new Error('Tempo limite excedido ao consultar a Gemini API.')
    } else {
      throw new Error(`Não foi possível consultar a Gemini API: ${err.message}`)
    }
  }

  const { parsed, sources, grounded } = response
  const rawPlaces = Array.isArray(parsed?.places) ? parsed.places : []

  const validPlaces = rawPlaces
    .map((p, idx) => {
      const lat = Number(p.lat)
      const lon = Number(p.lon)
      if (!isInsideIsland(lat, lon)) return null
      const category = normalizeCategory(p.category)
      return {
        id: `ai-${Date.now()}-${idx}`,
        name: (p.name || '').trim(),
        category,
        region: getIslandRegion(lat, lon, p.region),
        vibe: (p.vibe || '').trim() || 'Recomendação do Agente',
        priceLevel: (p.priceLevel || '').trim() || null,
        highlights: Array.isArray(p.highlights) ? p.highlights.slice(0, 4) : [],
        accessTip: (p.accessTip || '').trim() || null,
        summary: (p.summary || '').trim(),
        bestTime: (p.bestTime || '').trim(),
        lat,
        lon,
        source: 'gemini',
      }
    })
    .filter((p) => p && p.name)

  return {
    outOfIsland: Boolean(parsed?.outOfIsland),
    reply:
      parsed?.reply ||
      (validPlaces.length
        ? 'Aqui estão as melhores recomendações na Ilha para o momento atual:'
        : 'Não encontrei locais exatos dentro da Ilha de Florianópolis para essa busca.'),
    places: validPlaces,
    sources,
    grounded,
    bounds: ISLAND_BOUNDS,
  }
}

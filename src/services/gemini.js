import {
  getIslandRegion,
  ISLAND_BOUNDS,
  isInsideIsland,
  normalizeCategory,
} from '../constants/island'

export const GEMINI_STORAGE_KEY = 'ilhaguia_gemini_key'

const FLASH_MODELS = ['gemini-3.8-flash', 'gemini-helium', 'gemini-2.5-flash']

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

  const runProbe = async (model, withSearch) => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      key
    )}`
    const body = {
      contents: [{ role: 'user', parts: [{ text: 'Responda apenas: OK' }] }],
      generationConfig: { temperature: 0 },
    }
    if (withSearch) {
      body.tools = [{ google_search: {} }]
    }
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  try {
    for (const model of FLASH_MODELS) {
      const searchRes = await runProbe(model, true)
      if (searchRes.ok) {
        return {
          ok: true,
          searchSupported: true,
          message: `Tudo certo! Agente (${model}) + Pesquisa Google ao vivo ativos.`,
        }
      }

      if (searchRes.status === 401 || searchRes.status === 403) {
        return { ok: false, message: 'Chave inválida ou sem permissão no Google AI Studio.' }
      }

      if (searchRes.status === 404) {
        continue
      }

      const plainRes = await runProbe(model, false)
      if (plainRes.ok) {
        return {
          ok: true,
          searchSupported: false,
          message: `Chave válida (${model})! Agente Gemini ativo.`,
        }
      }
      if (plainRes.status !== 404) {
        const errJson = await plainRes.json().catch(() => ({}))
        return {
          ok: false,
          message: errJson?.error?.message || `Erro ao validar chave (HTTP ${plainRes.status}).`,
        }
      }
    }

    return {
      ok: false,
      message: 'Nenhum modelo Flash compatível encontrado para esta chave.',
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
      "category": "praia" | "mirantes" | "cultura" | "gastronomia" | "cafe" | "bar_samba" | "feirinha" | "outdoor",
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
    throw new Error('PARSE_FAILED')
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

    const sources = extractGroundingSources(candidate)
    try {
      const parsed = extractJsonFromText(rawText)
      return { parsed, sources, grounded: useSearchGrounding && sources.length > 0 }
    } catch {
      // Se grounding retornou texto puro sem JSON, preserva resposta e tenta enriquecer ou exibe diretamente
      return {
        parsed: {
          outOfIsland: false,
          reply: rawText,
          places: [],
        },
        sources,
        grounded: useSearchGrounding && sources.length > 0,
        needsStructuredFallback: useSearchGrounding,
      }
    }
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

  let response = null
  let lastError = null

  for (const model of FLASH_MODELS) {
    try {
      if (liveWebSearch) {
        try {
          const res = await callGeminiModel({
            model,
            apiKey: key,
            userPrompt,
            contextText,
            useSearchGrounding: true,
          })

          // Se o grounding veio em texto puro sem cards, busca estrutura em JSON mantendo as fontes da web
          if (res.needsStructuredFallback) {
            const structured = await callGeminiModel({
              model,
              apiKey: key,
              userPrompt: `${userPrompt}\n\nConsidere também estas informações recentes:\n${res.parsed.reply}`,
              contextText,
              useSearchGrounding: false,
            })
            response = {
              parsed: structured.parsed,
              sources: res.sources,
              grounded: res.grounded,
            }
          } else {
            response = res
          }
          break
        } catch (groundingErr) {
          if (groundingErr.status === 401 || groundingErr.status === 403 || groundingErr.status === 404) {
            throw groundingErr
          }
          response = await callGeminiModel({
            model,
            apiKey: key,
            userPrompt,
            contextText,
            useSearchGrounding: false,
          })
          break
        }
      } else {
        response = await callGeminiModel({
          model,
          apiKey: key,
          userPrompt,
          contextText,
          useSearchGrounding: false,
        })
        break
      }
    } catch (err) {
      lastError = err
      if (err.status === 404) {
        continue
      }
      break
    }
  }

  if (!response) {
    const err = lastError || new Error('Erro desconhecido na Gemini API')
    if (err.status === 400 || err.status === 401 || err.status === 403) {
      throw new Error('Chave da Gemini API inválida ou sem permissão. Verifique em Configurações.')
    }
    if (err.status === 429) {
      throw new Error(
        'Limite gratuito da Gemini API atingido agora. Aguarde alguns segundos ou use as categorias do app.'
      )
    }
    if (err.name === 'AbortError') {
      throw new Error('Tempo limite excedido ao consultar a Gemini API.')
    }
    throw new Error(`Não foi possível consultar a Gemini API: ${err.message}`)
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

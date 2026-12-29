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

const SYSTEM_PROMPT = `Você é o assistente do Floripa pros Justos, um guia pessoal de viagem especialista EXCLUSIVAMENTE na Ilha de Santa Catarina (Florianópolis - SC, Brasil).

REGRAS GEOGRÁFICAS RÍGIDAS:
1. Você só pode recomendar lugares localizados DENTRO da Ilha de Santa Catarina (bounding box: latitude entre -27.88 e -27.37, longitude entre -48.62 e -48.35).
2. Se o usuário pedir recomendações no Continente (ex.: Estreito, Coqueiros, São José, Palhoça, Biguaçu, Balneário Camboriú, Bombinhas, Garopaba, Guarda do Embaú ou qualquer cidade fora da Ilha), NÃO recomende locais fora da Ilha. Defina "outOfIsland": true, explique educadamente em português que você atende apenas a Ilha de Florianópolis e sugira opcionalmente 1 ou 2 equivalentes dentro da Ilha no campo "reply" (mantendo "places": []).
3. Responda sempre em JSON válido seguindo exatamente esta estrutura:
{
  "outOfIsland": false,
  "reply": "Resposta curta, prática e acolhedora em português (máximo 2 frases).",
  "places": [
    {
      "name": "Nome real e preciso do local na Ilha",
      "category": "praia" | "cafe" | "bar_samba" | "feirinha" | "outdoor",
      "region": "Norte" | "Sul" | "Leste" | "Centro/Lagoa",
      "summary": "Resumo prático de 1 a 2 frases: vibe do lugar, o que fazer ou pedir.",
      "bestTime": "Melhor horário ou dica rápida de acesso/estacionamento/vento.",
      "lat": -27.6042,
      "lon": -48.4648
    }
  ]
}
4. Retorne entre 2 e 5 lugares reais e bem localizados para cada pedido dentro da Ilha. Use coordenadas precisas dentro de lat [-27.88, -27.37] e lon [-48.62, -48.35].
5. Seja realista: para samba, feirinhas ou estabelecimentos, lembre brevemente no resumo de confirmar a programação do dia.`

async function callGeminiModel(model, apiKey, userPrompt, userLocation) {
  const locationContext = userLocation
    ? `\nLocalização atual do usuário na Ilha: lat ${userLocation.lat.toFixed(4)}, lon ${userLocation.lon.toFixed(4)}.`
    : ''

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
        parts: [{ text: `${userPrompt}${locationContext}` }],
      },
    ],
    generationConfig: {
      temperature: 0.35,
      responseMimeType: 'application/json',
    },
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 16000)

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
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      throw new Error('A Gemini API retornou uma resposta vazia.')
    }

    // Remove eventual markdown fence caso apareça
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim()

    return JSON.parse(cleaned)
  } finally {
    clearTimeout(timeout)
  }
}

export async function askGeminiAssistant(userPrompt, userLocation = null) {
  const { key } = getStoredGeminiKey()
  if (!key) {
    throw new Error('NO_KEY')
  }

  let parsed
  try {
    parsed = await callGeminiModel('gemini-2.5-flash', key, userPrompt, userLocation)
  } catch (err) {
    if (err.status === 404) {
      parsed = await callGeminiModel('gemini-2.0-flash', key, userPrompt, userLocation)
    } else if (err.status === 400 || err.status === 401 || err.status === 403) {
      throw new Error('Chave da Gemini API inválida ou sem permissão. Verifique em Configurações.')
    } else if (err.status === 429) {
      throw new Error('Limite gratuito da Gemini API atingido agora. Aguarde alguns segundos ou use os filtros do mapa.')
    } else if (err.name === 'AbortError') {
      throw new Error('Tempo limite excedido ao consultar a Gemini API.')
    } else {
      throw new Error(`Não foi possível consultar a Gemini API: ${err.message}`)
    }
  }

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
        ? 'Aqui estão boas opções na Ilha de Florianópolis para o seu pedido:'
        : 'Não encontrei locais exatos dentro da Ilha de Florianópolis para essa busca.'),
    places: validPlaces,
    bounds: ISLAND_BOUNDS,
  }
}

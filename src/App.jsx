import { useCallback, useEffect, useRef, useState } from 'react'
import BottomSheet from './components/BottomSheet'
import FilterChips from './components/FilterChips'
import MapView from './components/MapView'
import SettingsModal from './components/SettingsModal'
import TopBar from './components/TopBar'
import { ISLAND_BOUNDS, isInsideIsland } from './constants/island'
import { askGeminiAssistant, getStoredGeminiKey } from './services/gemini'
import {
  fetchOsmCategory,
  getInitialIslandHighlights,
  searchNominatimIsland,
} from './services/osm'
import { fetchLocalWeather } from './services/weather'

export default function App() {
  const [places, setPlaces] = useState(() => getInitialIslandHighlights())
  const [selectedPlace, setSelectedPlace] = useState(null)
  const [activeCategory, setActiveCategory] = useState(null)

  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [assistantReply, setAssistantReply] = useState('')
  const [outOfIsland, setOutOfIsland] = useState(false)

  const [islandWeather, setIslandWeather] = useState(null)
  const [weatherLoading, setWeatherLoading] = useState(true)

  const [userLocation, setUserLocation] = useState(null)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsFlyTrigger, setGpsFlyTrigger] = useState(0)
  const [toastMsg, setToastMsg] = useState('')

  const [sheetState, setSheetState] = useState('collapsed')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [hasGeminiKey, setHasGeminiKey] = useState(() => Boolean(getStoredGeminiKey().key))

  const cardRefs = useRef(new Map())
  const searchDebounceRef = useRef(null)

  const showToast = useCallback((msg) => {
    setToastMsg(msg)
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? '' : curr))
    }, 4000)
  }, [])

  // Clima geral da Ilha na barra superior
  useEffect(() => {
    let active = true
    fetchLocalWeather(ISLAND_BOUNDS.center[0], ISLAND_BOUNDS.center[1])
      .then((data) => {
        if (active) setIslandWeather(data)
      })
      .catch(() => {
        // Silencioso na TopBar
      })
      .finally(() => {
        if (active) setWeatherLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const requestGps = useCallback(() => {
    if (!navigator.geolocation) {
      showToast('Seu navegador não suporta geolocalização.')
      return Promise.resolve(null)
    }

    setGpsLoading(true)
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
          }
          setGpsLoading(false)

          if (!isInsideIsland(coords.lat, coords.lon)) {
            setUserLocation(coords)
            showToast(
              'Você parece estar fora da Ilha. O mapa segue travado em Florianópolis (Ilha).'
            )
            resolve(coords)
            return
          }

          setUserLocation(coords)
          setGpsFlyTrigger((n) => n + 1)
          showToast('Localização GPS ativada na Ilha!')
          resolve(coords)
        },
        (err) => {
          setGpsLoading(false)
          if (err.code === err.PERMISSION_DENIED) {
            showToast('Permissão de GPS negada. Você ainda pode explorar toda a Ilha.')
          } else {
            showToast('Não foi possível obter sua localização agora.')
          }
          resolve(null)
        },
        { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
      )
    })
  }, [showToast])

  const handleSelectCategory = useCallback(
    async (categoryId) => {
      setActiveCategory(categoryId)
      setError('')
      setOutOfIsland(false)
      setAssistantReply('')
      setSelectedPlace(null)
      setLoading(true)

      if (window.innerWidth < 1024 && sheetState === 'collapsed') {
        setSheetState('half')
      }

      let loc = userLocation
      if (categoryId === 'perto' && !loc) {
        loc = await requestGps()
      }

      try {
        const results = await fetchOsmCategory(categoryId, loc)
        setPlaces(results)
        if (categoryId === 'perto' && !loc) {
          setAssistantReply(
            'GPS desativado: exibindo pontos próximos ao centro da Ilha (Lagoa / Centro).'
          )
        }
      } catch (err) {
        setError(err.message || 'Erro ao buscar lugares no OpenStreetMap.')
      } finally {
        setLoading(false)
      }
    },
    [userLocation, requestGps, sheetState]
  )

  const executeSearch = useCallback(
    async (rawText) => {
      const clean = (rawText || '').trim()
      if (!clean) return

      setActiveCategory(null)
      setError('')
      setOutOfIsland(false)
      setAssistantReply('')
      setSelectedPlace(null)
      setLoading(true)

      if (window.innerWidth < 1024 && sheetState === 'collapsed') {
        setSheetState('half')
      }

      const { key } = getStoredGeminiKey()

      try {
        if (key) {
          const aiRes = await askGeminiAssistant(clean, userLocation)
          setOutOfIsland(aiRes.outOfIsland)
          setAssistantReply(aiRes.reply)
          if (aiRes.outOfIsland) {
            setPlaces([])
          } else {
            setPlaces(aiRes.places)
            if (aiRes.places.length > 0) {
              setSelectedPlace(aiRes.places[0])
            }
          }
        } else {
          const osmRes = await searchNominatimIsland(clean, userLocation)
          if (osmRes.outOfIsland) {
            setOutOfIsland(true)
            setPlaces([])
            setAssistantReply(
              'O Floripa pros Justos é focado exclusivamente na Ilha de Santa Catarina (Florianópolis). Tente buscar uma praia, café ou bairro dentro da Ilha!'
            )
          } else {
            setPlaces(osmRes.places)
            if (osmRes.places.length > 0) {
              setSelectedPlace(osmRes.places[0])
            }
          }
        }
      } catch (err) {
        setError(err.message || 'Erro ao processar sua busca.')
      } finally {
        setLoading(false)
      }
    },
    [userLocation, sheetState]
  )

  const handleSubmitQuery = useCallback(
    (text) => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current)
      }
      searchDebounceRef.current = setTimeout(() => {
        executeSearch(text)
      }, 120)
    },
    [executeSearch]
  )

  const handleSelectPlace = useCallback(
    (place) => {
      setSelectedPlace(place)
      if (window.innerWidth < 1024 && sheetState === 'collapsed') {
        setSheetState('half')
      }
      setTimeout(() => {
        const el = cardRefs.current.get(place.id)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
      }, 120)
    },
    [sheetState]
  )

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#FAF8F5]">
      <TopBar
        islandWeather={islandWeather}
        weatherLoading={weatherLoading}
        userLocation={userLocation}
        gpsLoading={gpsLoading}
        onRequestGps={requestGps}
        onOpenSettings={() => setSettingsOpen(true)}
        hasGeminiKey={hasGeminiKey}
      />

      {/* Área principal: Sidebar fixa no desktop + Mapa ocupando todo o restante; BottomSheet flutuante no mobile */}
      <main className="relative flex flex-1 overflow-hidden">
        <BottomSheet
          sheetState={sheetState}
          onChangeSheetState={setSheetState}
          query={query}
          onQueryChange={setQuery}
          onSubmitQuery={handleSubmitQuery}
          loading={loading}
          error={error}
          assistantReply={assistantReply}
          outOfIsland={outOfIsland}
          hasGeminiKey={hasGeminiKey}
          places={places}
          selectedPlace={selectedPlace}
          onSelectPlace={handleSelectPlace}
          userLocation={userLocation}
          cardRefs={cardRefs}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Mapa + Chips Flutuantes */}
        <section className="relative z-0 flex-1 h-full w-full overflow-hidden">
          {/* Chips de Filtro Rápido */}
          <div className="pointer-events-none absolute inset-x-0 top-3 z-[450] px-3 sm:px-4">
            <div className="pointer-events-auto max-w-full">
              <FilterChips
                activeCategory={activeCategory}
                onSelectCategory={handleSelectCategory}
                loading={loading}
              />
            </div>
          </div>

          {/* Toast discreto (GPS / avisos) */}
          {toastMsg && (
            <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-[460] w-[90%] max-w-sm">
              <div className="rounded-full bg-[#0F2942]/92 backdrop-blur-sm px-4 py-2 text-center text-xs font-medium text-white shadow-lg">
                {toastMsg}
              </div>
            </div>
          )}

          <MapView
            places={places}
            selectedPlace={selectedPlace}
            onSelectPlace={handleSelectPlace}
            userLocation={userLocation}
            gpsFlyTrigger={gpsFlyTrigger}
          />
        </section>
      </main>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onKeyUpdated={() => setHasGeminiKey(Boolean(getStoredGeminiKey().key))}
      />
    </div>
  )
}

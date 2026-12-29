import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LayoutGrid, Map as MapIcon } from 'lucide-react'
import BottomSheet from './components/BottomSheet'
import FilterChips from './components/FilterChips'
import MapView from './components/MapView'
import PlaceCard from './components/PlaceCard'
import SettingsModal from './components/SettingsModal'
import StoryViewerModal from './components/StoryViewerModal'
import TopBar from './components/TopBar'
import { ISLAND_BOUNDS, isInsideIsland } from './constants/island'
import { ISLAND_STORIES } from './data/stories'
import { askGeminiAssistant, getStoredGeminiKey } from './services/gemini'
import {
  fetchOsmCategory,
  getInitialIslandHighlights,
  searchNominatimIsland,
} from './services/osm'
import { fetchLocalWeather } from './services/weather'

const SAVED_STORAGE_KEY = 'floripa_pros_justos_saved'
const LIKED_STORAGE_KEY = 'floripa_pros_justos_liked'

function loadJsonArray(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function App() {
  const [places, setPlaces] = useState(() => getInitialIslandHighlights())
  const [savedPlaces, setSavedPlaces] = useState(() => loadJsonArray(SAVED_STORAGE_KEY))
  const [likedIdsList, setLikedIdsList] = useState(() => loadJsonArray(LIKED_STORAGE_KEY))
  const [selectedPlace, setSelectedPlace] = useState(null)
  const [activeCategory, setActiveCategory] = useState(null)
  const [sunFilter, setSunFilter] = useState('all') // 'all' | 'sunrise' | 'sunset'

  const [activeStory, setActiveStory] = useState(null)
  const [seenStoryIds, setSeenStoryIds] = useState(() => new Set())

  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [assistantReply, setAssistantReply] = useState('')
  const [assistantSources, setAssistantSources] = useState([])
  const [assistantGrounded, setAssistantGrounded] = useState(false)
  const [outOfIsland, setOutOfIsland] = useState(false)
  const [liveWebSearch, setLiveWebSearch] = useState(true)

  const [islandWeather, setIslandWeather] = useState(null)
  const [weatherLoading, setWeatherLoading] = useState(true)

  const [userLocation, setUserLocation] = useState(null)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsFlyTrigger, setGpsFlyTrigger] = useState(0)
  const [toastMsg, setToastMsg] = useState('')

  const [mobileView, setMobileView] = useState('feed')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [hasGeminiKey, setHasGeminiKey] = useState(() => Boolean(getStoredGeminiKey().key))

  const cardRefs = useRef(new Map())
  const searchDebounceRef = useRef(null)

  const savedIds = useMemo(() => new Set(savedPlaces.map((p) => p.id)), [savedPlaces])
  const likedIds = useMemo(() => new Set(likedIdsList), [likedIdsList])

  const displayedPlaces = useMemo(() => {
    if (activeCategory !== 'mirantes' || sunFilter === 'all') return places
    return places.filter((p) => {
      const phase = (p.sunPhase || '').toLowerCase()
      if (sunFilter === 'sunrise') return phase.includes('nascer')
      if (sunFilter === 'sunset') return phase.includes('pôr')
      return true
    })
  }, [places, activeCategory, sunFilter])

  const showToast = useCallback((msg) => {
    setToastMsg(msg)
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? '' : curr))
    }, 4000)
  }, [])

  const handleToggleSave = useCallback(
    (place) => {
      setSavedPlaces((prev) => {
        const exists = prev.some((p) => p.id === place.id)
        const next = exists ? prev.filter((p) => p.id !== place.id) : [place, ...prev]
        try {
          localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next))
        } catch {
          // ignore storage quota errors
        }
        showToast(exists ? 'Removido do seu roteiro' : `"${place.name}" salvo no seu roteiro!`)
        if (activeCategory === 'salvos') {
          setPlaces(next)
        }
        return next
      })
    },
    [activeCategory, showToast]
  )

  const handleToggleLike = useCallback((place) => {
    setLikedIdsList((prev) => {
      const exists = prev.includes(place.id)
      const next = exists ? prev.filter((id) => id !== place.id) : [place.id, ...prev]
      try {
        localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }, [])

  const handleShare = useCallback(
    async ({ title, text }) => {
      const shareUrl = typeof window !== 'undefined' ? window.location.href : ''
      if (navigator.share) {
        try {
          await navigator.share({ title, text, url: shareUrl })
          return
        } catch {
          // User canceled or unsupported
        }
      }
      try {
        await navigator.clipboard?.writeText(`${title}\n\n${text}\n${shareUrl}`)
        showToast('Dica copiada! Cole no WhatsApp para compartilhar.')
      } catch {
        showToast('Use o botão de compartilhar do seu navegador.')
      }
    },
    [showToast]
  )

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
      // Clicar na categoria já ativa volta para o Feed misto orgânico
      if (activeCategory === categoryId && categoryId !== 'perto') {
        setActiveCategory(null)
        setSunFilter('all')
        setSelectedPlace(null)
        setPlaces(getInitialIslandHighlights())
        return
      }

      setActiveCategory(categoryId)
      setSunFilter('all')
      setError('')
      setOutOfIsland(false)
      setAssistantReply('')
      setAssistantSources([])
      setAssistantGrounded(false)
      setSelectedPlace(null)

      if (categoryId === 'salvos') {
        setPlaces(savedPlaces)
        return
      }

      setLoading(true)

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
    [activeCategory, userLocation, requestGps, savedPlaces]
  )

  const executeSearch = useCallback(
    async (rawText) => {
      const clean = (rawText || '').trim()
      if (!clean) return

      setActiveCategory(null)
      setSunFilter('all')
      setError('')
      setOutOfIsland(false)
      setAssistantReply('')
      setAssistantSources([])
      setAssistantGrounded(false)
      setSelectedPlace(null)
      setLoading(true)

      const { key } = getStoredGeminiKey()

      try {
        if (key) {
          const aiRes = await askGeminiAssistant(clean, {
            userLocation,
            islandWeather,
            liveWebSearch,
          })
          setOutOfIsland(aiRes.outOfIsland)
          setAssistantReply(aiRes.reply)
          setAssistantSources(aiRes.sources || [])
          setAssistantGrounded(Boolean(aiRes.grounded))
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
              'O Floripa pros Justos é focado exclusivamente na Ilha de Santa Catarina (Florianópolis). Tente buscar uma praia, mirante, café ou bairro dentro da Ilha!'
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
    [userLocation, islandWeather, liveWebSearch]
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

  const handleSelectPlace = useCallback((place) => {
    setSelectedPlace(place)
    setTimeout(() => {
      const el = cardRefs.current.get(place.id)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
    }, 100)
  }, [])

  const handleViewOnMap = useCallback((place) => {
    setSelectedPlace(place)
    setMobileView('map')
  }, [])

  const handleOpenStory = useCallback((story) => {
    setActiveStory(story)
    setSeenStoryIds((prev) => {
      const next = new Set(prev)
      next.add(story.id)
      return next
    })
  }, [])

  const activeMapCard = selectedPlace || displayedPlaces[0] || null

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F3F8FF]">
      <TopBar
        islandWeather={islandWeather}
        weatherLoading={weatherLoading}
        userLocation={userLocation}
        gpsLoading={gpsLoading}
        onRequestGps={requestGps}
        onOpenSettings={() => setSettingsOpen(true)}
        hasGeminiKey={hasGeminiKey}
      />

      <main className="relative flex flex-1 overflow-hidden">
        <BottomSheet
          mobileView={mobileView}
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          sunFilter={sunFilter}
          onChangeSunFilter={setSunFilter}
          islandWeather={islandWeather}
          weatherLoading={weatherLoading}
          seenStoryIds={seenStoryIds}
          onOpenStory={handleOpenStory}
          onOpenAgoraStory={() => handleOpenStory(ISLAND_STORIES[0])}
          query={query}
          onQueryChange={setQuery}
          onSubmitQuery={handleSubmitQuery}
          loading={loading}
          error={error}
          assistantReply={assistantReply}
          assistantSources={assistantSources}
          assistantGrounded={assistantGrounded}
          outOfIsland={outOfIsland}
          hasGeminiKey={hasGeminiKey}
          liveWebSearch={liveWebSearch}
          onToggleLiveWebSearch={() => setLiveWebSearch((v) => !v)}
          places={displayedPlaces}
          selectedPlace={selectedPlace}
          savedIds={savedIds}
          likedIds={likedIds}
          onToggleSave={handleToggleSave}
          onToggleLike={handleToggleLike}
          onShare={handleShare}
          onSelectPlace={handleSelectPlace}
          onViewOnMap={handleViewOnMap}
          userLocation={userLocation}
          cardRefs={cardRefs}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Mapa + Chips Flutuantes */}
        <section
          className={`
            ${
              mobileView === 'map'
                ? 'opacity-100 pointer-events-auto z-20'
                : 'opacity-0 pointer-events-none -z-10'
            }
            absolute inset-0 lg:relative lg:inset-auto lg:opacity-100 lg:pointer-events-auto lg:z-0 flex flex-1 h-full w-full overflow-hidden
          `}
        >
          <div className="pointer-events-none absolute inset-x-0 top-3 z-[450] px-3 sm:px-4">
            <div className="pointer-events-auto max-w-full">
              <FilterChips
                variant="pills"
                activeCategory={activeCategory}
                onSelectCategory={handleSelectCategory}
                loading={loading}
                savedCount={savedIds.size}
              />
            </div>
          </div>

          <MapView
            places={displayedPlaces}
            selectedPlace={selectedPlace}
            onSelectPlace={handleSelectPlace}
            userLocation={userLocation}
            gpsFlyTrigger={gpsFlyTrigger}
            visible={
              mobileView === 'map' ||
              (typeof window !== 'undefined' && window.innerWidth >= 1024)
            }
          />

          {activeMapCard && (
            <div className="lg:hidden absolute inset-x-3 bottom-20 z-[500]">
              <PlaceCard
                place={activeMapCard}
                isSelected={true}
                isSaved={savedIds.has(activeMapCard.id)}
                isLiked={likedIds.has(activeMapCard.id)}
                onToggleSave={handleToggleSave}
                onToggleLike={handleToggleLike}
                userLocation={userLocation}
                onSelect={() => setMobileView('feed')}
                compact={true}
              />
            </div>
          )}
        </section>

        {/* Toast discreto */}
        {toastMsg && (
          <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[700] w-[90%] max-w-sm">
            <div className="rounded-full bg-[#0B1F3A]/92 backdrop-blur-sm px-4 py-2 text-center text-xs font-semibold text-white shadow-lg">
              {toastMsg}
            </div>
          </div>
        )}

        {/* Alternador flutuante Mobile: Feed | Mapa (à esquerda para não colidir com badge no canto direito) */}
        <div className="lg:hidden fixed bottom-4 left-3.5 z-[600]">
          <div
            className="flex items-center gap-1 rounded-full bg-[#0B1F3A]/95 backdrop-blur-md p-1 shadow-[0_10px_28px_-6px_rgba(0,112,243,0.4)] border border-white/15"
            role="tablist"
            aria-label="Modo de visualização"
          >
            <button
              type="button"
              onClick={() => setMobileView('feed')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                mobileView === 'feed'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Feed</span>
              {displayedPlaces.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    mobileView === 'feed'
                      ? 'bg-[#E5F1FF] text-[#005AD6]'
                      : 'bg-white/15 text-white'
                  }`}
                >
                  {displayedPlaces.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                mobileView === 'map'
                  ? 'bg-linear-to-r from-[#0070F3] to-[#00B8A9] text-white shadow-sm'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Mapa</span>
            </button>
          </div>
        </div>
      </main>

      <StoryViewerModal
        key={activeStory?.id || 'closed'}
        story={activeStory}
        stories={ISLAND_STORIES}
        hasGeminiKey={hasGeminiKey}
        savedIds={savedIds}
        likedIds={likedIds}
        onToggleSave={handleToggleSave}
        onToggleLike={handleToggleLike}
        onClose={() => setActiveStory(null)}
        onSelectStory={handleOpenStory}
        onAskAgentFromStory={(prompt, fallbackCategory) => {
          setActiveStory(null)
          setMobileView('feed')
          if (hasGeminiKey) {
            setQuery(prompt)
            handleSubmitQuery(prompt)
          } else {
            handleSelectCategory(fallbackCategory)
          }
        }}
        onExploreCategory={(catId) => {
          setActiveStory(null)
          setMobileView('feed')
          handleSelectCategory(catId)
        }}
        onViewStoryOnMap={(story) => {
          setActiveStory(null)
          setSelectedPlace({
            id: story.id,
            name: story.label,
            category: story.category,
            region: story.region,
            lat: story.lat,
            lon: story.lon,
            summary: story.slides?.[0]?.body || '',
            source: 'curated',
          })
          setMobileView('map')
        }}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onKeyUpdated={() => setHasGeminiKey(Boolean(getStoredGeminiKey().key))}
      />
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import {
  Bookmark,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Droplets,
  Heart,
  MapPin,
  Navigation,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
  Waves,
  Wind,
  X,
} from 'lucide-react'
import { getWindAdviceForRegion } from '../constants/island'
import { fetchLocalWeather } from '../services/weather'
import { fetchWikiDetails } from '../services/wiki'

const SLIDE_DURATION_MS = 7500

function PostcardTile({ card, isSelected, isSaved, onSelect }) {
  const [imgUrl, setImgUrl] = useState(null)

  useEffect(() => {
    let active = true
    fetchWikiDetails(card.name, card.category, card.wikiQuery).then((res) => {
      if (active && res?.imageUrl) {
        setImgUrl(res.imageUrl)
      }
    })
    return () => {
      active = false
    }
  }, [card.name, card.category, card.wikiQuery])

  return (
    <button
      type="button"
      onClick={() => onSelect(card)}
      className={`group relative overflow-hidden rounded-2xl border text-left transition-all cursor-pointer h-32 sm:h-36 ${
        isSelected
          ? 'border-[#FFD57E] ring-2 ring-[#FFD57E] scale-[1.02] shadow-lg'
          : 'border-white/25 hover:border-white/60'
      }`}
    >
      {imgUrl ? (
        <img
          src={imgUrl}
          alt={card.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="h-full w-full bg-linear-to-br from-[#0070F3]/70 to-[#00B8A9]/70 animate-pulse" />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-[#061224]/90 via-[#061224]/25 to-transparent" />

      {isSaved && (
        <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#0070F3] text-white shadow-sm">
          <Bookmark className="h-3 w-3 fill-current" />
        </span>
      )}

      <div className="absolute inset-x-2.5 bottom-2 space-y-0.5">
        <span className="inline-block rounded-full bg-white/20 backdrop-blur-xs px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#FFD57E]">
          {card.region}
        </span>
        <p className="font-editorial text-xs sm:text-[13px] font-bold leading-tight text-white line-clamp-2">
          {card.name}
        </p>
      </div>
    </button>
  )
}

export default function StoryViewerModal({
  story,
  stories,
  savedIds,
  likedIds,
  onToggleSave,
  onToggleLike,
  onClose,
  onSelectStory,
  onExploreCategory,
  onViewStoryOnMap,
}) {
  const [slideIndex, setSlideIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [weather, setWeather] = useState(null)
  const [fetchedPhotos, setFetchedPhotos] = useState([])
  const [selectedPostcard, setSelectedPostcard] = useState(null)
  const [inspectedGalleryPhoto, setInspectedGalleryPhoto] = useState(null)

  const slides = story?.slides || []
  const storyIdx = story ? stories.findIndex((s) => s.id === story.id) : -1
  const hasPreloadedPhotos = Boolean(story?.photos?.length)
  const photos = hasPreloadedPhotos ? story.photos : fetchedPhotos

  const goNext = useCallback(() => {
    if (!story) return
    setSelectedPostcard(null)
    setInspectedGalleryPhoto(null)
    if (slideIndex < slides.length - 1) {
      setSlideIndex((i) => i + 1)
    } else if (storyIdx >= 0 && storyIdx < stories.length - 1) {
      onSelectStory(stories[storyIdx + 1])
    } else {
      onClose()
    }
  }, [story, slideIndex, slides.length, storyIdx, stories, onSelectStory, onClose])

  const goPrev = useCallback(() => {
    if (!story) return
    setSelectedPostcard(null)
    setInspectedGalleryPhoto(null)
    if (slideIndex > 0) {
      setSlideIndex((i) => i - 1)
    } else if (storyIdx > 0) {
      onSelectStory(stories[storyIdx - 1])
    }
  }, [story, slideIndex, storyIdx, stories, onSelectStory])

  useEffect(() => {
    if (!story) return undefined
    let active = true

    fetchLocalWeather(story.lat, story.lon)
      .then((data) => {
        if (active) setWeather(data)
      })
      .catch(() => {
        if (active) setWeather(null)
      })

    if (!hasPreloadedPhotos) {
      fetchWikiDetails(story.wikiQuery, story.category, story.wikiQuery).then((res) => {
        if (active) {
          setFetchedPhotos(res?.images || (res?.imageUrl ? [res.imageUrl] : []))
        }
      })
    }

    return () => {
      active = false
    }
  }, [story, hasPreloadedPhotos])

  useEffect(() => {
    if (!story) return undefined
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (inspectedGalleryPhoto) {
          setInspectedGalleryPhoto(null)
        } else {
          onClose()
        }
      }
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [story, inspectedGalleryPhoto, onClose, goNext, goPrev])

  useEffect(() => {
    if (!story || paused || selectedPostcard || inspectedGalleryPhoto) return undefined
    const timer = setTimeout(() => {
      goNext()
    }, SLIDE_DURATION_MS)
    return () => clearTimeout(timer)
  }, [story, paused, selectedPostcard, inspectedGalleryPhoto, goNext])

  if (!story) return null

  const currentSlide = slides[slideIndex] || slides[0]
  const activeBgPhoto =
    inspectedGalleryPhoto?.url ||
    photos[slideIndex % Math.max(photos.length, 1)] ||
    photos[0] ||
    null
  const windAdvice = weather
    ? getWindAdviceForRegion(story.region, weather.windSpeed, weather.windDir)
    : null

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${story.lat},${story.lon}`

  const storyPlacePayload = {
    id: story.id,
    name: story.label,
    wikiQuery: story.wikiQuery,
    category: story.category,
    region: story.region,
    lat: story.lat,
    lon: story.lon,
    summary: slides[0]?.body || `${story.label} · ${story.region}`,
    imageUrl: photos[0] || null,
    source: 'curated',
  }

  const activePostcardObj =
    selectedPostcard ||
    (currentSlide.type === 'postcards' ? currentSlide.postcards?.[0] : null)

  const postcardPlacePayload = activePostcardObj
    ? {
        id: `story-card-${activePostcardObj.name.toLowerCase().replace(/\s+/g, '-')}`,
        name: activePostcardObj.name,
        wikiQuery: activePostcardObj.wikiQuery,
        category: activePostcardObj.category,
        region: activePostcardObj.region,
        lat: activePostcardObj.lat,
        lon: activePostcardObj.lon,
        summary: activePostcardObj.hook,
        source: 'curated',
      }
    : null

  return (
    <div
      className="fixed inset-0 z-[2500] flex items-center justify-center bg-[#061224]/92 backdrop-blur-md sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Story ${story.label}`}
    >
      <div className="relative flex h-full w-full sm:h-[90dvh] sm:max-w-[430px] flex-col overflow-hidden sm:rounded-3xl bg-[#0B1F3A] text-white shadow-2xl">
        {/* Foto de fundo vibrante */}
        {activeBgPhoto && (
          <img
            src={activeBgPhoto}
            alt={story.label}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity duration-500"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-[#061224]/75 via-[#061224]/30 to-[#061224]/92" />

        {/* Barras de progresso superiores */}
        <div className="relative z-20 px-3 pt-3 space-y-2.5">
          <div className="flex items-center gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Ir para slide ${idx + 1}`}
                onClick={() => {
                  setSelectedPostcard(null)
                  setInspectedGalleryPhoto(null)
                  setSlideIndex(idx)
                }}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/30 cursor-pointer"
              >
                <div
                  className={`h-full rounded-full bg-white transition-all ${
                    idx < slideIndex
                      ? 'w-full'
                      : idx === slideIndex
                        ? 'w-full opacity-95'
                        : 'w-0'
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Cabeçalho */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-tr ${story.gradient} p-0.5`}
              >
                <div className="h-full w-full rounded-full overflow-hidden bg-[#0B1F3A] flex items-center justify-center">
                  {photos[0] ? (
                    <img src={photos[0]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Compass className="h-4 w-4 text-white" />
                  )}
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-editorial text-sm font-bold truncate drop-shadow-xs">
                    {story.label}
                  </p>
                  <span className="rounded-full bg-[#0070F3] px-2 py-0.5 text-[9.5px] font-extrabold uppercase">
                    {story.badge}
                  </span>
                </div>
                <p className="text-[11px] text-white/85 truncate drop-shadow-xs">
                  {story.region} · Atualizado agora
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="rounded-full bg-black/35 backdrop-blur-sm px-2.5 py-1 text-[10.5px] font-semibold hover:bg-black/50 cursor-pointer"
              >
                {paused || selectedPostcard || inspectedGalleryPhoto ? 'Continuar' : 'Pausar'}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar story"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/35 backdrop-blur-sm hover:bg-black/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Áreas invisíveis de toque esquerda/direita */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Slide anterior"
          className="absolute inset-y-24 left-0 z-10 w-1/6 cursor-pointer focus:outline-none"
        />
        <button
          type="button"
          onClick={goNext}
          aria-label="Próximo slide"
          className="absolute inset-y-24 right-0 z-10 w-1/6 cursor-pointer focus:outline-none"
        />

        {/* Conteúdo central */}
        <div className="relative z-20 flex-1 overflow-y-auto flex flex-col justify-end px-4 py-3 pointer-events-none">
          {/* Slide 1: Clima & Foto protagonista limpa */}
          {currentSlide.type === 'weather' && (
            <div className="pointer-events-auto rounded-3xl bg-[#061224]/72 backdrop-blur-md border border-white/20 p-4 sm:p-5 space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9F1C] px-3 py-1 text-[11px] font-extrabold text-[#0B1F3A] uppercase tracking-wide">
                  <Sparkles className="h-3 w-3" />
                  {currentSlide.tag}
                </span>
                {currentSlide.seaProfile && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#00B8A9]/28 border border-[#68E1FD]/35 px-2.5 py-1 text-[10.5px] font-bold text-[#9CE5CC]">
                    <Waves className="h-3 w-3 shrink-0" />
                    <span>{currentSlide.seaProfile}</span>
                  </span>
                )}
              </div>

              <h2 className="font-editorial text-2xl font-bold leading-tight text-white">
                {currentSlide.title}
              </h2>

              {weather && (
                <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white/10 border border-white/15 p-2.5 text-center">
                  <div>
                    <div className="flex items-center justify-center gap-1 text-[#FFD57E] text-[11px] font-bold">
                      <Sun className="h-3.5 w-3.5" />
                      <span>Agora</span>
                    </div>
                    <p className="text-lg font-extrabold tabular-nums mt-0.5">
                      {weather.temperature}°C
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-center gap-1 text-[#68E1FD] text-[11px] font-bold">
                      <Wind className="h-3.5 w-3.5" />
                      <span>Vento</span>
                    </div>
                    <p className="text-sm font-bold tabular-nums mt-1">
                      {weather.windSpeed} km/h {weather.windDir}
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-center gap-1 text-[#9CE5CC] text-[11px] font-bold">
                      <Droplets className="h-3.5 w-3.5" />
                      <span>Chuva</span>
                    </div>
                    <p className="text-lg font-extrabold tabular-nums mt-0.5">
                      {weather.rainChance}%
                    </p>
                  </div>
                </div>
              )}

              <p className="text-sm leading-relaxed text-white/95">{currentSlide.body}</p>

              {windAdvice && (
                <p className="rounded-xl bg-[#0070F3]/45 border border-[#68E1FD]/40 px-3 py-2 text-xs font-semibold text-white">
                  {windAdvice}
                </p>
              )}

              {currentSlide.tip && (
                <p className="text-xs text-[#FFE09E] font-medium">{currentSlide.tip}</p>
              )}
            </div>
          )}

          {/* Slide 2: Galeria interativa de Cartões-Postais com fotos reais */}
          {currentSlide.type === 'postcards' && (
            <div className="pointer-events-auto space-y-3">
              <div className="space-y-1 px-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9F1C] px-3 py-0.5 text-[10.5px] font-extrabold text-[#0B1F3A] uppercase tracking-wide">
                  {currentSlide.tag}
                </span>
                <h2 className="font-editorial text-xl font-bold text-white drop-shadow-sm">
                  {currentSlide.title}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(currentSlide.postcards || []).map((card) => (
                  <PostcardTile
                    key={card.name}
                    card={card}
                    isSelected={activePostcardObj?.name === card.name}
                    isSaved={savedIds?.has(
                      `story-card-${card.name.toLowerCase().replace(/\s+/g, '-')}`
                    )}
                    onSelect={(c) => {
                      setPaused(true)
                      setSelectedPostcard(c)
                    }}
                  />
                ))}
              </div>

              {activePostcardObj && postcardPlacePayload && (
                <div className="rounded-2xl bg-[#061224]/85 backdrop-blur-md border border-white/20 p-3.5 space-y-2.5 shadow-xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-editorial text-sm font-bold text-white">
                        {activePostcardObj.name}
                      </p>
                      <p className="text-xs text-white/85 leading-snug mt-0.5">
                        {activePostcardObj.hook}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onToggleLike && (
                        <button
                          type="button"
                          onClick={() => onToggleLike(postcardPlacePayload)}
                          aria-label="Curtir postal"
                          className={`flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer ${
                            likedIds?.has(postcardPlacePayload.id)
                              ? 'bg-[#F02D65] border-[#F02D65] text-white'
                              : 'bg-white/15 border-white/25 text-white'
                          }`}
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              likedIds?.has(postcardPlacePayload.id) ? 'fill-current' : ''
                            }`}
                          />
                        </button>
                      )}
                      {onToggleSave && (
                        <button
                          type="button"
                          onClick={() => onToggleSave(postcardPlacePayload)}
                          aria-label="Salvar postal no roteiro"
                          className={`flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer ${
                            savedIds?.has(postcardPlacePayload.id)
                              ? 'bg-[#0070F3] border-[#0070F3] text-white'
                              : 'bg-white/15 border-white/25 text-white'
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${
                              savedIds?.has(postcardPlacePayload.id) ? 'fill-current' : ''
                            }`}
                          />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onViewStoryOnMap({
                          id: postcardPlacePayload.id,
                          label: activePostcardObj.name,
                          category: activePostcardObj.category,
                          region: activePostcardObj.region,
                          lat: activePostcardObj.lat,
                          lon: activePostcardObj.lon,
                          slides: [{ body: activePostcardObj.hook }],
                        })
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-white text-[#0B1F3A] py-1.5 px-3 text-[11px] font-bold cursor-pointer"
                    >
                      <MapPin className="h-3 w-3 text-[#0070F3]" />
                      <span>Ver no Mapa</span>
                    </button>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${activePostcardObj.lat},${activePostcardObj.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-[#0070F3] text-white py-1.5 px-3 text-[11px] font-bold"
                    >
                      <Navigation className="h-3 w-3" />
                      <span>Ir agora</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Slide 3: Agenda & Atrações em Tempo Real (sem espera de IA) */}
          {currentSlide.type === 'agenda' && (
            <div className="pointer-events-auto rounded-3xl bg-[#061224]/78 backdrop-blur-md border border-white/20 p-5 space-y-3.5 shadow-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9F1C] px-3 py-1 text-[11px] font-extrabold text-[#0B1F3A] uppercase tracking-wide">
                <Sparkles className="h-3 w-3" />
                {currentSlide.tag}
              </span>
              <h2 className="font-editorial text-2xl font-bold leading-tight text-white">
                {currentSlide.title}
              </h2>
              <p className="text-sm leading-relaxed text-white/95">{currentSlide.body}</p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onExploreCategory(story.category)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#0070F3] to-[#00B8A9] px-4 py-3 text-sm font-bold text-white shadow-lg hover:opacity-95 cursor-pointer"
                >
                  <Compass className="h-4 w-4 text-[#FFE09E]" />
                  <span>Abrir {story.label} no Feed agora</span>
                </button>
                {currentSlide.searchQuery && (
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(currentSlide.searchQuery)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-white/15 border border-white/25 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25"
                  >
                    <span>Ver programação de hoje no Google</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Slide 2 (Praias): Galeria com 4 fotos reais clicáveis */}
          {currentSlide.type === 'gallery' && (
            <div className="pointer-events-auto space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9F1C] px-3 py-0.5 text-[10.5px] font-extrabold text-[#0B1F3A] uppercase tracking-wide">
                    <Camera className="h-3 w-3" />
                    {currentSlide.tag}
                  </span>
                  <h2 className="font-editorial text-xl font-bold text-white drop-shadow-sm">
                    {currentSlide.title}
                  </h2>
                </div>
                <span className="shrink-0 rounded-full bg-black/45 border border-white/20 px-2.5 py-1 text-[10px] font-bold text-[#68E1FD]">
                  {(currentSlide.gallery || []).length} fotos
                </span>
              </div>

              {inspectedGalleryPhoto ? (
                <div className="rounded-3xl bg-[#061224]/90 backdrop-blur-md border border-white/25 overflow-hidden shadow-2xl">
                  <div className="relative aspect-[4/3] w-full bg-[#0B1F3A]">
                    <img
                      src={inspectedGalleryPhoto.url}
                      alt={inspectedGalleryPhoto.caption}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setInspectedGalleryPhoto(null)}
                      aria-label="Voltar às 4 fotos"
                      className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-black/80 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>4 fotos</span>
                    </button>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-medium text-white leading-snug">
                      {inspectedGalleryPhoto.caption}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      {(currentSlide.gallery || []).map((item, idx) => (
                        <button
                          key={item.url}
                          type="button"
                          onClick={() => setInspectedGalleryPhoto(item)}
                          aria-label={`Ver foto ${idx + 1}`}
                          className={`h-7 w-7 rounded-full text-[11px] font-bold cursor-pointer ${
                            inspectedGalleryPhoto.url === item.url
                              ? 'bg-[#0070F3] text-white'
                              : 'bg-white/15 text-white/80 hover:bg-white/25'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(currentSlide.gallery || []).map((item, idx) => (
                      <button
                        key={item.url}
                        type="button"
                        onClick={() => {
                          setPaused(true)
                          setInspectedGalleryPhoto(item)
                        }}
                        className="group relative overflow-hidden rounded-2xl border border-white/25 hover:border-[#FFD57E] text-left transition-all cursor-pointer h-32 sm:h-36 shadow-md"
                      >
                        <img
                          src={item.url}
                          alt={item.caption}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-linear-to-t from-[#061224]/90 via-[#061224]/20 to-transparent" />
                        <span className="absolute top-2 left-2 rounded-full bg-black/50 backdrop-blur-xs px-2 py-0.5 text-[9.5px] font-extrabold text-white">
                          {idx + 1}/{(currentSlide.gallery || []).length}
                        </span>
                        <p className="absolute inset-x-2.5 bottom-2 text-[11px] font-semibold leading-tight text-white line-clamp-2">
                          {item.caption}
                        </p>
                      </button>
                    ))}
                  </div>
                  <p className="text-center text-[11px] font-medium text-white/80">
                    Toque em qualquer foto para ampliar a vista e os detalhes
                  </p>
                </>
              )}
            </div>
          )}

          {/* Slide 3 (Praias): Atrações, Quiosques e Lojas */}
          {currentSlide.type === 'beach_life' && (
            <div className="pointer-events-auto rounded-3xl bg-[#061224]/80 backdrop-blur-md border border-white/20 p-4 sm:p-5 space-y-3 shadow-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9F1C] px-3 py-1 text-[11px] font-extrabold text-[#0B1F3A] uppercase tracking-wide">
                <Store className="h-3 w-3" />
                {currentSlide.tag}
              </span>

              <h2 className="font-editorial text-xl sm:text-2xl font-bold leading-tight text-white">
                {currentSlide.title}
              </h2>

              <div className="space-y-2.5">
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-1.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#68E1FD]">
                    <Compass className="h-3.5 w-3.5" />
                    <span>Atrações &amp; O que fazer</span>
                  </p>
                  <ul className="space-y-1">
                    {(currentSlide.attractions || []).map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-white/95 leading-snug">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#00B8A9] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {currentSlide.kiosks && (
                  <div className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-1">
                    <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#FFD57E]">
                      <Store className="h-3.5 w-3.5" />
                      <span>Quiosques &amp; Gastronomia</span>
                    </p>
                    <p className="text-xs text-white/90 leading-relaxed">{currentSlide.kiosks}</p>
                  </div>
                )}

                {currentSlide.shops && (
                  <div className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-1">
                    <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#9CE5CC]">
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Lojas, Aluguel &amp; Serviços</span>
                    </p>
                    <p className="text-xs text-white/90 leading-relaxed">{currentSlide.shops}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Slide 4 (Praias): Particularidades e Dicas de Quem Vai */}
          {currentSlide.type === 'beach_tips' && (
            <div className="pointer-events-auto rounded-3xl bg-[#061224]/80 backdrop-blur-md border border-white/20 p-4 sm:p-5 space-y-3.5 shadow-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00B8A9] px-3 py-1 text-[11px] font-extrabold text-[#061224] uppercase tracking-wide">
                <Sparkles className="h-3 w-3" />
                {currentSlide.tag}
              </span>

              <h2 className="font-editorial text-xl sm:text-2xl font-bold leading-tight text-white">
                {currentSlide.title}
              </h2>

              <ul className="space-y-2 rounded-2xl bg-white/10 border border-white/15 p-3.5">
                {(currentSlide.tips || []).map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-xs sm:text-[13px] text-white/95 leading-snug">
                    <CheckCircle2 className="h-4 w-4 text-[#FFD57E] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onExploreCategory(story.category)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#0070F3] to-[#00B8A9] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg hover:opacity-95 cursor-pointer"
                >
                  <Compass className="h-4 w-4 text-[#FFE09E]" />
                  <span>Ver mais praias no Feed</span>
                </button>
                {currentSlide.searchQuery && (
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(currentSlide.searchQuery)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-white/15 border border-white/25 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25"
                  >
                    <span>Ver quiosques, lojas e fotos no Google</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Barra de navegação entre slides */}
        <div className="relative z-30 shrink-0 flex items-center justify-between text-xs text-white/90 px-4 py-1.5">
          <button
            type="button"
            onClick={goPrev}
            className="inline-flex items-center gap-1 rounded-full bg-black/35 backdrop-blur-sm px-3 py-1.5 hover:bg-black/50 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Anterior</span>
          </button>
          <span className="tabular-nums font-semibold">
            {slideIndex + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-1 rounded-full bg-black/35 backdrop-blur-sm px-3 py-1.5 hover:bg-black/50 cursor-pointer"
          >
            <span>Próximo</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Rodapé de ações rápidas da Story (com folga inferior no mobile para não conflitar com selo do host) */}
        <div className="relative z-20 flex items-center gap-2 px-4 pb-16 sm:pb-5 pt-1.5">
          {onToggleLike && (
            <button
              type="button"
              onClick={() => onToggleLike(storyPlacePayload)}
              aria-label={`Curtir ${story.label}`}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                likedIds?.has(storyPlacePayload.id)
                  ? 'bg-[#F02D65] border-[#F02D65] text-white'
                  : 'bg-white/15 border-white/25 text-white hover:bg-white/25'
              }`}
            >
              <Heart className={`h-4 w-4 ${likedIds?.has(storyPlacePayload.id) ? 'fill-current' : ''}`} />
            </button>
          )}
          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(storyPlacePayload)}
              aria-label={`Salvar ${story.label} no roteiro`}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                savedIds?.has(storyPlacePayload.id)
                  ? 'bg-[#0070F3] border-[#0070F3] text-white'
                  : 'bg-white/15 border-white/25 text-white hover:bg-white/25'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${savedIds?.has(storyPlacePayload.id) ? 'fill-current' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onExploreCategory(story.category)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-[#0B1F3A] py-2.5 px-3 text-xs font-bold shadow-md hover:bg-[#F3F8FF] cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-[#0070F3]" />
            <span>Feed</span>
          </button>
          <button
            type="button"
            onClick={() => onViewStoryOnMap(story)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-white/18 border border-white/25 text-white py-2.5 px-3 text-xs font-bold hover:bg-white/25 cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5 text-[#68E1FD]" />
            <span>Mapa</span>
          </button>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded-full bg-[#0070F3] text-white py-2.5 px-3.5 text-xs font-bold shadow-md hover:bg-[#005AD6]"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Rota</span>
          </a>
        </div>
      </div>
    </div>
  )
}

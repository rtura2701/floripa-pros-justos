import { useCallback, useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Droplets,
  MapPin,
  Navigation,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react'
import { getWindAdviceForRegion } from '../constants/island'
import { fetchLocalWeather } from '../services/weather'
import { fetchWikiDetails } from '../services/wiki'

const SLIDE_DURATION_MS = 6500

export default function StoryViewerModal({
  story,
  stories,
  hasGeminiKey,
  onClose,
  onSelectStory,
  onAskAgentFromStory,
  onExploreCategory,
  onViewStoryOnMap,
}) {
  const [slideIndex, setSlideIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [weather, setWeather] = useState(null)
  const [photoUrl, setPhotoUrl] = useState(null)

  const slides = story?.slides || []
  const storyIdx = story ? stories.findIndex((s) => s.id === story.id) : -1

  const goNext = useCallback(() => {
    if (!story) return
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
    if (slideIndex > 0) {
      setSlideIndex((i) => i - 1)
    } else if (storyIdx > 0) {
      onSelectStory(stories[storyIdx - 1])
    }
  }, [story, slideIndex, storyIdx, stories, onSelectStory])

  // Carrega clima e foto reais ao abrir a Story
  useEffect(() => {
    if (!story) return
    let active = true

    fetchLocalWeather(story.lat, story.lon)
      .then((data) => {
        if (active) setWeather(data)
      })
      .catch(() => {
        if (active) setWeather(null)
      })

    fetchWikiDetails(story.wikiQuery, story.category).then((res) => {
      if (active) setPhotoUrl(res?.imageUrl || null)
    })

    return () => {
      active = false
    }
  }, [story])

  // Fechar com Escape / navegar com setas
  useEffect(() => {
    if (!story) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [story, onClose, goNext, goPrev])

  // Auto-avanço dos slides estilo Instagram Stories
  useEffect(() => {
    if (!story || paused) return
    const timer = setTimeout(() => {
      goNext()
    }, SLIDE_DURATION_MS)
    return () => clearTimeout(timer)
  }, [story, paused, goNext])

  if (!story) return null

  const currentSlide = slides[slideIndex] || slides[0]

  const windAdvice = weather
    ? getWindAdviceForRegion(story.region, weather.windSpeed, weather.windDir)
    : null

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${story.lat},${story.lon}`

  return (
    <div
      className="fixed inset-0 z-[2500] flex items-center justify-center bg-[#061224]/92 backdrop-blur-md sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Story ${story.label}`}
    >
      <div className="relative flex h-full w-full sm:h-[88dvh] sm:max-w-[420px] flex-col overflow-hidden sm:rounded-3xl bg-[#0B1F3A] text-white shadow-2xl">
        {/* Fundo fotográfico com overlay */}
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={story.label}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
          />
        ) : null}
        <div
          className={`pointer-events-none absolute inset-0 bg-linear-to-b from-[#0B1F3A]/85 via-[#0B1F3A]/55 to-[#061224]/95`}
        />

        {/* Barras de progresso superiores */}
        <div className="relative z-20 px-3 pt-3 space-y-2.5">
          <div className="flex items-center gap-1.5">
            {slides.map((s, idx) => (
              <div
                key={s.title}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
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
              </div>
            ))}
          </div>

          {/* Cabeçalho da Story */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-tr ${story.gradient} p-0.5`}
              >
                <div className="h-full w-full rounded-full overflow-hidden bg-[#0B1F3A] flex items-center justify-center">
                  {photoUrl ? (
                    <img src={photoUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Compass className="h-4 w-4 text-white" />
                  )}
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-editorial text-sm font-bold truncate">{story.label}</p>
                  <span className="rounded-full bg-[#0070F3] px-2 py-0.5 text-[9.5px] font-extrabold uppercase">
                    {story.badge}
                  </span>
                </div>
                <p className="text-[11px] text-white/75 truncate">
                  {story.region} · Atualizado agora
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="rounded-full bg-white/15 px-2.5 py-1 text-[10.5px] font-semibold hover:bg-white/25 cursor-pointer"
              >
                {paused ? 'Continuar' : 'Pausar'}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar story"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Áreas invisíveis de toque esquerda/direita (como Instagram) */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Slide anterior"
          className="absolute inset-y-24 left-0 z-10 w-1/5 cursor-pointer focus:outline-none"
        />
        <button
          type="button"
          onClick={goNext}
          aria-label="Próximo slide"
          className="absolute inset-y-24 right-0 z-10 w-1/5 cursor-pointer focus:outline-none"
        />

        {/* Conteúdo central do slide */}
        <div className="relative z-20 flex-1 overflow-y-auto flex flex-col justify-center px-5 py-3 pointer-events-none">
          <div className="pointer-events-auto rounded-3xl bg-white/12 backdrop-blur-md border border-white/20 p-5 space-y-3.5 shadow-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9F1C] px-3 py-1 text-[11px] font-extrabold text-[#0B1F3A] uppercase tracking-wide">
              <Sparkles className="h-3 w-3" />
              {currentSlide.tag}
            </span>

            <h2 className="font-editorial text-2xl font-bold leading-tight text-white">
              {currentSlide.title}
            </h2>

            {/* Slide tipo Clima em tempo real */}
            {currentSlide.type === 'weather' && (
              <div className="space-y-3">
                {weather && (
                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#061224]/55 border border-white/15 p-3 text-center">
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[#FFD57E] text-xs font-bold">
                        <Sun className="h-3.5 w-3.5" />
                        <span>Agora</span>
                      </div>
                      <p className="text-lg font-extrabold tabular-nums mt-0.5">
                        {weather.temperature}°C
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[#68E1FD] text-xs font-bold">
                        <Wind className="h-3.5 w-3.5" />
                        <span>Vento</span>
                      </div>
                      <p className="text-sm font-bold tabular-nums mt-1">
                        {weather.windSpeed} km/h {weather.windDir}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[#9CE5CC] text-xs font-bold">
                        <Droplets className="h-3.5 w-3.5" />
                        <span>Chuva</span>
                      </div>
                      <p className="text-lg font-extrabold tabular-nums mt-0.5">
                        {weather.rainChance}%
                      </p>
                    </div>
                  </div>
                )}

                <p className="text-sm leading-relaxed text-white/92">{currentSlide.body}</p>

                {windAdvice && (
                  <p className="rounded-xl bg-[#0070F3]/35 border border-[#68E1FD]/35 px-3 py-2 text-xs font-semibold text-white">
                    {windAdvice}
                  </p>
                )}

                {currentSlide.tip && (
                  <p className="text-xs text-[#FFE09E] font-medium">{currentSlide.tip}</p>
                )}
              </div>
            )}

            {/* Slide tipo Lista de Atrações */}
            {currentSlide.type === 'attractions' && (
              <ul className="space-y-2">
                {(currentSlide.items || []).map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-2xl bg-[#061224]/45 border border-white/15 px-3.5 py-2.5 text-xs sm:text-[13px] leading-snug text-white"
                  >
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#00B8A9]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Slide tipo Agente IA em Tempo Real */}
            {currentSlide.type === 'agent' && (
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-white/92">{currentSlide.body}</p>
                <button
                  type="button"
                  onClick={() => onAskAgentFromStory(currentSlide.prompt, story.category)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#0070F3] to-[#00B8A9] px-4 py-3 text-sm font-bold text-white shadow-lg hover:opacity-95 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-[#FFE09E]" />
                  <span>
                    {hasGeminiKey
                      ? 'Consultar Agente ao vivo agora'
                      : 'Buscar atrações agora'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Barra dedicada de navegação entre slides */}
        <div className="relative z-30 shrink-0 flex items-center justify-between text-xs text-white/85 px-5 py-2">
          <button
            type="button"
            onClick={goPrev}
            className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 hover:bg-white/25 cursor-pointer"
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
            className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 hover:bg-white/25 cursor-pointer"
          >
            <span>Próximo</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Rodapé de ações rápidas da Story */}
        <div className="relative z-20 flex items-center gap-2 px-4 pb-5 pt-2">
          <button
            type="button"
            onClick={() => onExploreCategory(story.category)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-[#0B1F3A] py-2.5 px-3 text-xs font-bold shadow-md hover:bg-[#F3F8FF] cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-[#0070F3]" />
            <span>Ver no Feed</span>
          </button>
          <button
            type="button"
            onClick={() => onViewStoryOnMap(story)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-white/18 border border-white/25 text-white py-2.5 px-3 text-xs font-bold hover:bg-white/25 cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5 text-[#68E1FD]" />
            <span>Ver no Mapa</span>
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

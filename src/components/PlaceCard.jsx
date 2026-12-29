import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Bookmark,
  CalendarDays,
  Camera,
  Car,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Compass,
  Droplets,
  Heart,
  Landmark,
  MapPin,
  Music,
  Navigation,
  ShoppingBag,
  Sparkles,
  Sunrise,
  Sunset,
  Tag,
  Utensils,
  Waves,
  Wind,
} from 'lucide-react'
import {
  CATEGORIES,
  formatDistance,
  getWindAdviceForRegion,
  haversineKm,
} from '../constants/island'
import { fetchLocalWeather } from '../services/weather'
import { fetchWikiDetails } from '../services/wiki'

function CategoryGlyph({ category, className = 'h-5 w-5' }) {
  switch (category) {
    case 'praia':
      return <Waves className={className} />
    case 'mirantes':
      return <Sunrise className={className} />
    case 'cultura':
      return <Landmark className={className} />
    case 'gastronomia':
      return <Utensils className={className} />
    case 'cafe':
      return <Coffee className={className} />
    case 'bar_samba':
      return <Music className={className} />
    case 'feirinha':
      return <ShoppingBag className={className} />
    case 'outdoor':
      return <Compass className={className} />
    default:
      return <MapPin className={className} />
  }
}

export default function PlaceCard({
  place,
  isSelected,
  isSaved = false,
  isLiked = false,
  onToggleSave,
  onToggleLike,
  userLocation,
  onSelect,
  onViewOnMap,
  cardRef,
  compact = false,
}) {
  const cat = CATEGORIES[place.category] || CATEGORIES.praia

  const [wiki, setWiki] = useState({ loading: true, images: [], summary: null })
  const [weather, setWeather] = useState({ loading: true, data: null })
  const [failedUrls, setFailedUrls] = useState(() => new Set())
  const [photoIdx, setPhotoIdx] = useState(0)

  useEffect(() => {
    let active = true

    fetchWikiDetails(place.name, place.category, place.wikiQuery).then((res) => {
      if (!active) return
      const imgs = res.images?.length ? res.images : res.imageUrl ? [res.imageUrl] : []
      setWiki({ loading: false, images: imgs, summary: res.summary })
    })

    fetchLocalWeather(place.lat, place.lon)
      .then((data) => {
        if (!active) return
        setWeather({ loading: false, data })
      })
      .catch(() => {
        if (!active) return
        setWeather({ loading: false, data: null })
      })

    return () => {
      active = false
    }
  }, [place.id, place.name, place.wikiQuery, place.category, place.lat, place.lon])

  const distanceText = userLocation
    ? formatDistance(haversineKm(userLocation.lat, userLocation.lon, place.lat, place.lon))
    : null

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`
  const wazeUrl = `https://waze.com/ul?ll=${place.lat},${place.lon}&navigate=yes`
  const menuGoogleUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${place.name} Florianópolis cardápio preço`
  )}`
  const ifoodUrl = `https://www.ifood.com.br/busca?q=${encodeURIComponent(place.name)}`

  const instaQuery =
    place.category === 'bar_samba'
      ? `${place.name} samba Florianópolis hoje instagram`
      : place.category === 'feirinha'
        ? `${place.name} feirinha Florianópolis hoje instagram`
        : `${place.name} Florianópolis instagram`
  const instaUrl = `https://www.google.com/search?q=${encodeURIComponent(instaQuery)}`
  const photosUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
    `${place.name} Florianópolis`
  )}`

  const validImages = (wiki.images || []).filter((u) => !failedUrls.has(u))
  const safePhotoIdx = validImages.length ? photoIdx % validImages.length : 0
  const activePhoto = validImages[safePhotoIdx] || null
  const showPhoto = Boolean(activePhoto)
  const windAdvice = weather.data
    ? getWindAdviceForRegion(place.region, weather.data.windSpeed, weather.data.windDir)
    : null

  const markImageFailed = (url) => {
    setFailedUrls((prev) => {
      const next = new Set(prev)
      next.add(url)
      return next
    })
  }

  if (compact) {
    return (
      <article
        onClick={() => onSelect(place)}
        className="rounded-3xl bg-white/95 backdrop-blur-md border border-[#D4E4FA] p-3.5 shadow-[0_14px_34px_-8px_rgba(0,112,243,0.24)] space-y-2.5"
      >
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#F3F8FF] border border-[#D4E4FA]">
            {showPhoto ? (
              <img
                src={activePhoto}
                alt={place.name}
                onError={() => markImageFailed(activePhoto)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{ backgroundColor: cat.bgSoft, color: cat.color }}
              >
                <CategoryGlyph category={place.category} className="h-6 w-6" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#526B8D]">
              <span style={{ color: cat.textColor }}>{cat.singular}</span>
              <span>·</span>
              <span>{place.region}</span>
              {distanceText && (
                <>
                  <span>·</span>
                  <span className="text-[#0070F3] tabular-nums">{distanceText}</span>
                </>
              )}
            </div>
            <h3 className="font-editorial text-base font-bold text-[#0B1F3A] truncate">
              {place.name}
            </h3>
            {weather.data ? (
              <p className="text-[11px] text-[#243E63] tabular-nums">
                {weather.data.temperature}°C · {weather.data.weatherLabel} · Vento{' '}
                {weather.data.windSpeed} km/h
              </p>
            ) : place.vibe ? (
              <p className="text-[11px] text-[#526B8D] truncate">{place.vibe}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-[#0070F3] px-3.5 py-1.5 text-[11px] font-bold text-white"
          >
            Maps
          </a>
          <a
            href={wazeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-[#E5F1FF] border border-[#B8D7FF] px-3 py-1.5 text-[11px] font-bold text-[#005AD6]"
          >
            Waze
          </a>
          <a
            href={menuGoogleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-[#FFF0E8] border border-[#FFC4AC] px-3 py-1.5 text-[11px] font-bold text-[#C43D0C]"
          >
            Cardápio
          </a>
          <a
            href={instaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-[#F3F8FF] border border-[#D4E4FA] px-3 py-1.5 text-[11px] font-bold text-[#0B1F3A]"
          >
            Agenda & IG
          </a>
        </div>
      </article>
    )
  }

  return (
    <article
      ref={cardRef}
      onClick={() => onSelect(place)}
      className={`group rounded-3xl bg-white border transition-all overflow-hidden ${
        isSelected
          ? 'border-[#0070F3] ring-2 ring-[#0070F3]/20 shadow-[0_14px_32px_-10px_rgba(0,112,243,0.24)]'
          : 'border-[#DCE8F8] shadow-[0_6px_22px_-8px_rgba(11,31,58,0.1)] hover:border-[#0070F3]/45'
      }`}
    >
      {/* 1. Header estilo Instagram (autor/dica local + local + curtir/salvar) */}
      <div className="flex items-start justify-between gap-2 px-4 py-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 shadow-2xs mt-0.5"
            style={{
              backgroundColor: cat.bgSoft,
              color: cat.color,
              borderColor: cat.borderColor,
            }}
          >
            <CategoryGlyph category={place.category} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-editorial text-[16px] font-bold leading-snug text-[#0B1F3A]">
                {place.name}
              </h3>
              {place.source === 'gemini' && (
                <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-linear-to-r from-[#0070F3] to-[#00B8A9] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  <Sparkles className="h-2.5 w-2.5" />
                  IA
                </span>
              )}
            </div>
            <p className="text-[12px] text-[#526B8D] mt-0.5">
              <span className="font-bold" style={{ color: cat.textColor }}>
                {place.authorTag || cat.singular}
              </span>
              {' · '}
              <span className="font-medium">{place.region}</span>
              {distanceText && (
                <>
                  {' · '}
                  <span className="font-bold text-[#0070F3] tabular-nums">{distanceText}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Curtir + Salvar no Roteiro */}
        <div
          className="flex items-center gap-1.5 shrink-0 pt-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          {onToggleLike && (
            <button
              type="button"
              onClick={() => onToggleLike(place)}
              aria-label={isLiked ? 'Descurtir dica' : 'Curtir dica'}
              title={isLiked ? 'Você curtiu' : 'Curtir dica'}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all cursor-pointer ${
                isLiked
                  ? 'bg-[#FFE8F0] border-[#FFB3C9] text-[#F02D65]'
                  : 'bg-white border-[#DCE8F8] text-[#526B8D] hover:text-[#F02D65] hover:border-[#FFB3C9]'
              }`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
            </button>
          )}
          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(place)}
              aria-label={isSaved ? 'Remover dos salvos' : 'Salvar no meu roteiro'}
              title={isSaved ? 'Salvo no meu roteiro' : 'Salvar no meu roteiro'}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all cursor-pointer ${
                isSaved
                  ? 'bg-[#E5F1FF] border-[#B8D7FF] text-[#0070F3]'
                  : 'bg-white border-[#DCE8F8] text-[#526B8D] hover:text-[#0070F3] hover:border-[#B8D7FF]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* 2. Foto protagonista / Carrossel estilo Instagram */}
      <div className="relative h-56 sm:h-52 w-full overflow-hidden bg-[#E5F1FF]">
        {wiki.loading ? (
          <div className="h-full w-full animate-pulse bg-linear-to-br from-[#E5F1FF] via-[#F3F8FF] to-[#FFEED4]" />
        ) : showPhoto ? (
          <img
            src={activePhoto}
            alt={place.name}
            loading="lazy"
            onError={() => markImageFailed(activePhoto)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="h-full w-full flex flex-col items-center justify-center gap-2.5 px-6 text-center"
            style={{
              background: `linear-gradient(135deg, ${cat.bgSoft} 0%, #FFFFFF 50%, #FFF3DA 100%)`,
            }}
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-3xl shadow-md border-2"
              style={{
                backgroundColor: '#FFFFFF',
                color: cat.color,
                borderColor: cat.borderColor,
              }}
            >
              <CategoryGlyph category={place.category} className="h-8 w-8" />
            </div>
            <div className="space-y-0.5">
              <p className="font-editorial text-sm font-bold text-[#0B1F3A]">{place.name}</p>
              <span
                className="inline-block text-[11px] font-bold tracking-wide uppercase"
                style={{ color: cat.textColor }}
              >
                {place.vibe || `${cat.singular} · ${place.region}`}
              </span>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-[#0B1F3A]/60 to-transparent" />

        {/* Controles do carrossel quando houver 2+ fotos reais */}
        {validImages.length > 1 && (
          <div onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() =>
                setPhotoIdx((i) => (i - 1 + validImages.length) % validImages.length)
              }
              aria-label="Foto anterior"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs hover:bg-black/65 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPhotoIdx((i) => (i + 1) % validImages.length)}
              aria-label="Próxima foto"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs hover:bg-black/65 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="absolute top-3 right-3 rounded-full bg-black/55 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
              {safePhotoIdx + 1}/{validImages.length}
            </span>
            <div className="pointer-events-none absolute bottom-11 left-1/2 -translate-x-1/2 flex items-center gap-1">
              {validImages.map((u, idx) => (
                <span
                  key={u}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === safePhotoIdx ? 'w-3.5 bg-white' : 'w-1.5 bg-white/55'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Badges superiores: Fase do Sol (Mirantes) / Vibe / Preço */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center gap-1.5">
          {place.sunPhase && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-sm ${
                place.sunPhase === 'Nascer do sol'
                  ? 'bg-[#FF9F1C] text-[#0B1F3A]'
                  : place.sunPhase === 'Pôr do sol'
                    ? 'bg-linear-to-r from-[#FF5D22] to-[#F02D65] text-white'
                    : 'bg-linear-to-r from-[#FF9F1C] to-[#FF5D22] text-white'
              }`}
            >
              {place.sunPhase === 'Nascer do sol' ? (
                <Sunrise className="h-3.5 w-3.5" />
              ) : (
                <Sunset className="h-3.5 w-3.5" />
              )}
              <span>{place.sunPhase}</span>
            </span>
          )}
          {place.vibe && (
            <span className="inline-flex items-center rounded-full bg-white/94 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-[#0B1F3A] shadow-sm">
              {place.vibe}
            </span>
          )}
          {place.priceLevel && (
            <span className="inline-flex items-center rounded-full bg-[#0B1F3A]/82 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-[#FFD57E] shadow-sm">
              {place.priceLevel}
            </span>
          )}
        </div>

        {/* Chips flutuantes inferiores sobre a foto */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          {weather.data ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1F3A]/82 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-white">
              <span className="font-bold">{weather.data.temperature}°C</span>
              <span>·</span>
              <span>{weather.data.weatherLabel}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 tabular-nums">
                <Droplets className="h-3 w-3 text-[#68E1FD]" />
                {weather.data.rainChance}%
              </span>
            </span>
          ) : (
            <span />
          )}

          {onViewOnMap && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onViewOnMap(place)
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-sm px-3 py-1 text-[11px] font-bold text-[#0B1F3A] shadow-sm hover:bg-[#0070F3] hover:text-white transition-colors cursor-pointer"
            >
              <MapPin className="h-3 w-3 text-[#0070F3]" />
              <span>Ver no mapa</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Barra de ações rápidas em 1 toque */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-4 pt-3 pb-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0070F3] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-[#005AD6] transition-colors"
        >
          <Navigation className="h-3.5 w-3.5" />
          <span>Maps</span>
        </a>
        <a
          href={wazeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E5F1FF] border border-[#B8D7FF] px-3 py-1.5 text-xs font-bold text-[#005AD6] hover:bg-[#D0E5FF] transition-colors"
        >
          <span>Waze</span>
        </a>
        <a
          href={menuGoogleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FFF0E8] border border-[#FFC4AC] px-3 py-1.5 text-xs font-bold text-[#C43D0C] hover:bg-[#FFE0CE] transition-colors"
        >
          <Utensils className="h-3.5 w-3.5" />
          <span>Cardápio</span>
        </a>
        <a
          href={ifoodUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FFF5DF] border border-[#FFE09E] px-3 py-1.5 text-xs font-bold text-[#B26800] hover:bg-[#FFE9BE] transition-colors"
        >
          <span>iFood</span>
        </a>
        <a
          href={instaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FFE8F0] border border-[#FFB3C9] px-3 py-1.5 text-xs font-bold text-[#B51746] hover:bg-[#FFD4E3] transition-colors"
        >
          <CalendarDays className="h-3.5 w-3.5" />
          <span>Instagram & Agenda</span>
        </a>
        <a
          href={photosUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E2F8F0] border border-[#9CE5CC] px-3 py-1.5 text-xs font-bold text-[#007553] hover:bg-[#C8F1E2] transition-colors"
        >
          <Camera className="h-3.5 w-3.5" />
          <span>Mais fotos</span>
        </a>
      </div>

      {/* 4. Legenda estilo post humano de Instagram + detalhes */}
      <div className="px-4 pt-2 pb-4 space-y-2.5">
        {place.postHook && (
          <p className="text-[14px] font-bold leading-snug text-[#0B1F3A]">
            {place.postHook}
          </p>
        )}

        <p className="text-[13.5px] leading-relaxed text-[#243E63]">
          {!place.postHook && <span className="font-bold text-[#0B1F3A] mr-1.5">{place.name}</span>}
          {place.summary}
        </p>

        {wiki.summary && !place.summary?.includes(wiki.summary.slice(0, 28)) && (
          <p className="text-xs text-[#526B8D] border-l-2 border-[#0070F3]/40 pl-2.5 line-clamp-3 leading-relaxed">
            {wiki.summary}
          </p>
        )}

        {/* Tags de estrutura / destaques */}
        {Array.isArray(place.highlights) && place.highlights.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {place.highlights.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F3F8FF] border border-[#DCE8F8] px-2 py-0.5 text-[11px] font-semibold text-[#243E63]"
              >
                <Tag className="h-2.5 w-2.5 text-[#0070F3]" />
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Bloco rico de informações práticas */}
        <div className="rounded-2xl bg-[#F3F8FF] border border-[#DCE8F8] p-3 space-y-1.5 text-xs">
          {place.sunPhase && weather.data?.sunrise && weather.data?.sunset && (
            <p className="flex items-start gap-2 text-[#C2410C] font-bold">
              <Sunrise className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#FF6B2B]" />
              <span>
                Hoje na Ilha: Nascer do sol {weather.data.sunrise} · Pôr do sol{' '}
                {weather.data.sunset}
              </span>
            </p>
          )}
          {windAdvice && (
            <p className="flex items-start gap-2 text-[#0B1F3A] font-medium">
              <Wind className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#00B8A9]" />
              <span>{windAdvice}</span>
            </p>
          )}
          {place.bestTime && (
            <p className="flex items-start gap-2 text-[#005AD6] font-semibold">
              <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{place.bestTime}</span>
            </p>
          )}
          {place.openingHours && (
            <p className="flex items-start gap-2 text-[#243E63]">
              <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#FF9F1C]" />
              <span>Horário OSM: {place.openingHours}</span>
            </p>
          )}
          {place.accessTip && (
            <p className="flex items-start gap-2 text-[#526B8D]">
              <Car className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#526B8D]" />
              <span>{place.accessTip}</span>
            </p>
          )}
        </div>

        <p className="flex items-center gap-1.5 text-[11px] text-[#526B8D]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#FF9F1C]" />
          <span>Confirme horário de funcionamento e agenda do dia antes de sair.</span>
        </p>
      </div>
    </article>
  )
}

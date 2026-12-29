import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  Camera,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Coffee,
  Compass,
  Droplets,
  Heart,
  Landmark,
  MapPin,
  Music,
  Navigation,
  Send,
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

function getHandleForPlace(place) {
  if (place.source === 'gemini') return 'agente.floripa'
  switch (place.category) {
    case 'praia':
      return 'praias.floripa'
    case 'mirantes':
      return 'mirantes.ilha'
    case 'cultura':
      return 'parques.floripa'
    case 'gastronomia':
      return 'sabores.ilha'
    case 'cafe':
      return 'cafes.floripa'
    case 'bar_samba':
      return 'boemia.centro'
    case 'feirinha':
      return 'feiras.floripa'
    case 'outdoor':
      return 'trilhas.sc'
    default:
      return 'floripa.justos'
  }
}

function computeBaseLikes(name = '') {
  let sum = 74
  for (let i = 0; i < name.length; i += 1) {
    sum = (sum + name.charCodeAt(i) * (i + 1)) % 190
  }
  return 68 + sum
}

export default function PlaceCard({
  place,
  isSelected,
  isSaved = false,
  isLiked = false,
  onToggleSave,
  onToggleLike,
  onShare,
  userLocation,
  onSelect,
  onViewOnMap,
  cardRef,
  compact = false,
}) {
  const cat = CATEGORIES[place.category] || CATEGORIES.praia
  const handle = getHandleForPlace(place)

  const [wiki, setWiki] = useState({ loading: true, images: [], summary: null })
  const [weather, setWeather] = useState({ loading: true, data: null })
  const [failedUrls, setFailedUrls] = useState(() => new Set())
  const [photoIdx, setPhotoIdx] = useState(0)
  const [showDetails, setShowDetails] = useState(false)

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

  const likesCount = computeBaseLikes(place.name) + (isLiked ? 1 : 0)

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
      className={`group bg-white border-y sm:border transition-all overflow-hidden sm:rounded-3xl ${
        isSelected
          ? 'border-[#0070F3] ring-2 ring-[#0070F3]/20 shadow-[0_14px_32px_-10px_rgba(0,112,243,0.22)]'
          : 'border-[#DCE8F8] shadow-[0_4px_20px_-10px_rgba(11,31,58,0.08)]'
      }`}
    >
      {/* 1. Cabeçalho orgânico estilo post de Instagram */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-[2px]"
            style={{
              background: `linear-gradient(135deg, ${cat.color}, #FF9F1C)`,
            }}
          >
            <div
              className="flex h-full w-full items-center justify-center rounded-full border border-white"
              style={{ backgroundColor: cat.bgSoft, color: cat.color }}
            >
              <CategoryGlyph category={place.category} className="h-4 w-4" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[13px] font-bold text-[#0B1F3A] truncate">{handle}</span>
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0070F3] fill-[#E5F1FF]" />
              {place.source === 'gemini' && (
                <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-linear-to-r from-[#0070F3] to-[#00B8A9] px-1.5 py-0.5 text-[9px] font-bold text-white">
                  <Sparkles className="h-2.5 w-2.5" />
                  AO VIVO
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#526B8D] truncate">
              <span className="font-semibold text-[#243E63]">{place.name}</span>
              {' · '}
              <span>{place.region}</span>
              {distanceText && (
                <>
                  {' · '}
                  <span className="font-bold text-[#0070F3] tabular-nums">{distanceText}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {onViewOnMap && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onViewOnMap(place)
            }}
            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#F3F8FF] border border-[#D4E4FA] px-2.5 py-1 text-[11px] font-bold text-[#005AD6] hover:bg-[#E5F1FF] transition-colors cursor-pointer"
          >
            <MapPin className="h-3 w-3 text-[#0070F3]" />
            <span>Mapa</span>
          </button>
        )}
      </div>

      {/* 2. Foto protagonista + Manchete Editorial estilo Instagram */}
      <div className="relative h-[290px] sm:h-[255px] w-full overflow-hidden bg-[#E5F1FF]">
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
            className="h-full w-full flex flex-col items-center justify-center gap-3 px-6 text-center pb-12"
            style={{
              background: `linear-gradient(135deg, ${cat.bgSoft} 0%, #FFFFFF 48%, #FFF3DA 100%)`,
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
            <span
              className="inline-block text-xs font-extrabold tracking-wide uppercase"
              style={{ color: cat.textColor }}
            >
              {place.vibe || `${cat.singular} · ${place.region}`}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#061224]/88 via-[#061224]/18 to-[#061224]/15" />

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
          </div>
        )}

        {/* Badges superiores discretos */}
        <div className="absolute top-3 left-3 right-14 flex flex-wrap items-center gap-1.5">
          {place.sunPhase && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold shadow-sm ${
                place.sunPhase === 'Nascer do sol'
                  ? 'bg-[#FF9F1C] text-[#0B1F3A]'
                  : place.sunPhase === 'Pôr do sol'
                    ? 'bg-linear-to-r from-[#FF5D22] to-[#F02D65] text-white'
                    : 'bg-linear-to-r from-[#FF9F1C] to-[#FF5D22] text-white'
              }`}
            >
              {place.sunPhase === 'Nascer do sol' ? (
                <Sunrise className="h-3 w-3" />
              ) : (
                <Sunset className="h-3 w-3" />
              )}
              <span>{place.sunPhase}</span>
            </span>
          )}
          {weather.data && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 backdrop-blur-xs px-2.5 py-1 text-[10.5px] font-bold text-white tabular-nums">
              <span>{weather.data.temperature}°C</span>
              <span>·</span>
              <Wind className="h-3 w-3 text-[#68E1FD]" />
              <span>{weather.data.windSpeed} km/h</span>
            </span>
          )}
          {place.priceLevel && (
            <span className="inline-flex items-center rounded-full bg-[#0B1F3A]/75 backdrop-blur-xs px-2 py-1 text-[10px] font-bold text-[#FFD57E]">
              {place.priceLevel}
            </span>
          )}
        </div>

        {/* Manchete grande estilo post editorial sobre a foto */}
        <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 space-y-1.5">
          {validImages.length > 1 && (
            <div className="flex items-center justify-center gap-1 pb-1">
              {validImages.map((u, idx) => (
                <span
                  key={u}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === safePhotoIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/55'
                  }`}
                />
              ))}
            </div>
          )}
          <h3 className="font-editorial text-[19px] sm:text-[20px] font-bold leading-[1.18] text-white drop-shadow-md">
            {place.postHook || place.name}
          </h3>
          <p className="text-[11.5px] font-semibold text-[#FFE09E] drop-shadow-xs">
            {place.name} · {place.vibe || cat.singular}
          </p>
        </div>
      </div>

      {/* 3. Barra de ações estilo Instagram (Heart, Share, Rota Maps, Salvar) */}
      <div
        className="flex items-center justify-between px-3.5 pt-2.5 pb-1"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          {onToggleLike && (
            <button
              type="button"
              onClick={() => onToggleLike(place)}
              aria-label={isLiked ? 'Descurtir dica' : 'Curtir dica'}
              className="inline-flex items-center gap-1.5 text-[#0B1F3A] cursor-pointer"
            >
              <Heart
                className={`h-5 w-5 transition-transform active:scale-125 ${
                  isLiked ? 'text-[#F02D65] fill-current' : 'text-[#0B1F3A]'
                }`}
              />
              <span className="text-xs font-bold tabular-nums">{likesCount}</span>
            </button>
          )}

          {onShare && (
            <button
              type="button"
              onClick={() =>
                onShare({
                  title: `${place.name} — Floripa pros Justos`,
                  text: `${place.postHook || place.name}\n${place.summary}\nRota: ${mapsUrl}`,
                })
              }
              aria-label="Compartilhar dica"
              className="text-[#0B1F3A] hover:text-[#0070F3] cursor-pointer"
            >
              <Send className="h-5 w-5" />
            </button>
          )}

          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-[#0070F3] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#005AD6] transition-colors"
          >
            <Navigation className="h-3 w-3" />
            <span>Maps</span>
          </a>
          <a
            href={wazeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-full bg-[#E5F1FF] border border-[#B8D7FF] px-2.5 py-1 text-[11px] font-bold text-[#005AD6] hover:bg-[#D0E5FF] transition-colors"
          >
            Waze
          </a>
        </div>

        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(place)}
            aria-label={isSaved ? 'Remover dos salvos' : 'Salvar no meu roteiro'}
            className="text-[#0B1F3A] cursor-pointer"
          >
            <Bookmark
              className={`h-5 w-5 ${
                isSaved ? 'text-[#0070F3] fill-current' : 'text-[#0B1F3A]'
              }`}
            />
          </button>
        )}
      </div>

      {/* 4. Legenda orgânica + atalhos e detalhes práticos */}
      <div className="px-3.5 pt-1 pb-3.5 space-y-2">
        <p className="text-[13.5px] leading-relaxed text-[#0B1F3A]">
          <span className="font-bold mr-1.5">{handle}</span>
          <span className="text-[#243E63]">{place.summary}</span>
        </p>

        {/* Pílulas de acesso rápido (Cardápio, iFood, Agenda & IG, Fotos) */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          <a
            href={menuGoogleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF0E8] border border-[#FFC4AC] px-2.5 py-1 text-[11px] font-bold text-[#C43D0C]"
          >
            <Utensils className="h-3 w-3" />
            <span>Cardápio</span>
          </a>
          <a
            href={ifoodUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center rounded-full bg-[#FFF5DF] border border-[#FFE09E] px-2.5 py-1 text-[11px] font-bold text-[#B26800]"
          >
            iFood
          </a>
          <a
            href={instaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFE8F0] border border-[#FFB3C9] px-2.5 py-1 text-[11px] font-bold text-[#B51746]"
          >
            <CalendarDays className="h-3 w-3" />
            <span>Instagram & Agenda</span>
          </a>
          <a
            href={photosUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E2F8F0] border border-[#9CE5CC] px-2.5 py-1 text-[11px] font-bold text-[#007553]"
          >
            <Camera className="h-3 w-3" />
            <span>Mais fotos</span>
          </a>
        </div>

        {/* Toggle sutil para ver detalhes práticos completos (mantém o feed limpo e orgânico!) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setShowDetails((v) => !v)
          }}
          className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#526B8D] hover:text-[#0070F3] cursor-pointer"
        >
          <span>
            {showDetails
              ? 'Ocultar detalhes locais'
              : 'Ver clima local, melhor horário e acesso'}
          </span>
          {showDetails ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showDetails && (
          <div className="rounded-2xl bg-[#F3F8FF] border border-[#DCE8F8] p-3 space-y-2 text-xs">
            {wiki.summary && !place.summary?.includes(wiki.summary.slice(0, 28)) && (
              <p className="text-xs text-[#526B8D] border-l-2 border-[#0070F3]/40 pl-2.5 leading-relaxed">
                {wiki.summary}
              </p>
            )}

            {Array.isArray(place.highlights) && place.highlights.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {place.highlights.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#DCE8F8] px-2 py-0.5 text-[11px] font-semibold text-[#243E63]"
                  >
                    <Tag className="h-2.5 w-2.5 text-[#0070F3]" />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {weather.data && (
              <p className="flex items-center gap-2 text-[#0B1F3A] font-semibold">
                <Droplets className="h-3.5 w-3.5 shrink-0 text-[#0070F3]" />
                <span>
                  {weather.data.temperature}°C · {weather.data.weatherLabel} · Chuva{' '}
                  {weather.data.rainChance}%
                </span>
              </p>
            )}
            {place.sunPhase && weather.data?.sunrise && weather.data?.sunset && (
              <p className="flex items-start gap-2 text-[#C2410C] font-bold">
                <Sunrise className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#FF6B2B]" />
                <span>
                  Hoje na Ilha: Nascer {weather.data.sunrise} · Pôr do sol{' '}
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
            <p className="flex items-center gap-1.5 text-[11px] text-[#526B8D] pt-0.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#FF9F1C]" />
              <span>Confirme horário de funcionamento e agenda do dia antes de sair.</span>
            </p>
          </div>
        )}

        <p className="text-[11px] font-medium text-[#526B8D]">
          {place.authorTag || `${place.region} da Ilha`} · Atualizado agora
        </p>
      </div>
    </article>
  )
}

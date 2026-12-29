import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  Camera,
  Clock,
  Coffee,
  Compass,
  Droplets,
  MapPin,
  Music,
  Navigation,
  ShoppingBag,
  Sparkles,
  Utensils,
  Waves,
  Wind,
} from 'lucide-react'
import { CATEGORIES, formatDistance, haversineKm } from '../constants/island'
import { fetchLocalWeather } from '../services/weather'
import { fetchWikiDetails } from '../services/wiki'

function CategoryGlyph({ category, className = 'h-5 w-5' }) {
  switch (category) {
    case 'praia':
      return <Waves className={className} />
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
  userLocation,
  onSelect,
  onViewOnMap,
  cardRef,
  compact = false,
}) {
  const cat = CATEGORIES[place.category] || CATEGORIES.praia

  const [wiki, setWiki] = useState({ loading: true, imageUrl: null, summary: null })
  const [weather, setWeather] = useState({ loading: true, data: null })
  const [failedImageUrl, setFailedImageUrl] = useState(null)

  useEffect(() => {
    let active = true

    fetchWikiDetails(place.name, place.category).then((res) => {
      if (!active) return
      setWiki({ loading: false, imageUrl: res.imageUrl, summary: res.summary })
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
  }, [place.id, place.name, place.category, place.lat, place.lon])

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

  const showPhoto = Boolean(wiki.imageUrl && failedImageUrl !== wiki.imageUrl)

  if (compact) {
    return (
      <article
        onClick={() => onSelect(place)}
        className="rounded-3xl bg-white/95 backdrop-blur-md border border-[#E7E0D3] p-3.5 shadow-[0_12px_32px_-8px_rgba(15,41,66,0.22)] space-y-2.5"
      >
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#F3EFE7] border border-[#E7E0D3]">
            {showPhoto ? (
              <img
                src={wiki.imageUrl}
                alt={place.name}
                onError={() => setFailedImageUrl(wiki.imageUrl)}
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
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#556E85]">
              <span style={{ color: cat.textColor }}>{cat.singular}</span>
              <span>·</span>
              <span>{place.region}</span>
              {distanceText && (
                <>
                  <span>·</span>
                  <span className="text-[#0B828E] tabular-nums">{distanceText}</span>
                </>
              )}
            </div>
            <h3 className="font-editorial text-base font-bold text-[#0F2942] truncate">
              {place.name}
            </h3>
            {weather.data && (
              <p className="text-[11px] text-[#294661] tabular-nums">
                {weather.data.temperature}°C · {weather.data.weatherLabel} · Vento{' '}
                {weather.data.windSpeed} km/h
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-[#0E9AA7] px-3 py-1.5 text-[11px] font-bold text-white"
          >
            Maps
          </a>
          <a
            href={wazeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-[#E8F6F8] border border-[#BBE6EB] px-3 py-1.5 text-[11px] font-semibold text-[#0A6F79]"
          >
            Waze
          </a>
          <a
            href={menuGoogleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-[#FDF3E3] border border-[#F6D9AE] px-3 py-1.5 text-[11px] font-semibold text-[#8C4E0E]"
          >
            Cardápio
          </a>
          <a
            href={instaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-[#FAF8F5] border border-[#E7E0D3] px-3 py-1.5 text-[11px] font-semibold text-[#0F2942]"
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
          ? 'border-[#0E9AA7] ring-2 ring-[#0E9AA7]/20 shadow-[0_14px_30px_-10px_rgba(14,154,167,0.22)]'
          : 'border-[#EBE6DC] shadow-[0_4px_20px_-6px_rgba(15,41,66,0.08)] hover:border-[#0E9AA7]/45'
      }`}
    >
      {/* 1. Header estilo post do Instagram */}
      <div className="flex items-center justify-between gap-2.5 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border"
            style={{
              backgroundColor: cat.bgSoft,
              color: cat.color,
              borderColor: cat.borderColor,
            }}
          >
            <CategoryGlyph category={place.category} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-editorial text-[16px] font-bold leading-tight text-[#0F2942] truncate">
                {place.name}
              </h3>
              {place.source === 'gemini' && (
                <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#0F2942] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  <Sparkles className="h-2.5 w-2.5 text-[#E8982A]" />
                  IA
                </span>
              )}
            </div>
            <p className="text-[12px] text-[#556E85] truncate">
              <span className="font-semibold" style={{ color: cat.textColor }}>
                {cat.singular}
              </span>
              {' · '}
              <span>{place.region} da Ilha</span>
              {distanceText && (
                <>
                  {' · '}
                  <span className="font-semibold text-[#0B828E] tabular-nums">{distanceText}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Clima compacto no canto direito do cabeçalho */}
        {weather.loading ? (
          <div className="h-7 w-16 shrink-0 animate-pulse rounded-full bg-[#F3EFE7]" />
        ) : weather.data ? (
          <div
            className="shrink-0 flex items-center gap-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D3] px-2.5 py-1 text-[11px] font-semibold text-[#0F2942] tabular-nums"
            title={`${weather.data.weatherLabel} · Chuva ${weather.data.rainChance}%`}
          >
            <span>{weather.data.temperature}°C</span>
            <span className="text-[#D8CFC0]">·</span>
            <span className="inline-flex items-center gap-0.5 text-[#294661]">
              <Wind className="h-3 w-3 text-[#0E9AA7]" />
              {weather.data.windSpeed}
            </span>
          </div>
        ) : null}
      </div>

      {/* 2. Foto protagonista (proporção feed mobile) */}
      <div className="relative h-56 sm:h-52 w-full overflow-hidden bg-[#F3EFE7]">
        {wiki.loading ? (
          <div className="h-full w-full animate-pulse bg-linear-to-br from-[#F3EFE7] via-[#FAF8F5] to-[#E7E0D3]" />
        ) : showPhoto ? (
          <img
            src={wiki.imageUrl}
            alt={place.name}
            loading="lazy"
            onError={() => setFailedImageUrl(wiki.imageUrl)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="h-full w-full flex flex-col items-center justify-center gap-2.5 px-6 text-center"
            style={{
              background: `linear-gradient(145deg, ${cat.bgSoft} 0%, #FAF8F5 55%, #F2ECE1 100%)`,
            }}
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-3xl shadow-sm border"
              style={{
                backgroundColor: '#FFFFFF',
                color: cat.color,
                borderColor: cat.borderColor,
              }}
            >
              <CategoryGlyph category={place.category} className="h-8 w-8" />
            </div>
            <div className="space-y-0.5">
              <p className="font-editorial text-sm font-bold text-[#0F2942]">{place.name}</p>
              <span
                className="inline-block text-[11px] font-semibold tracking-wide uppercase"
                style={{ color: cat.textColor }}
              >
                {cat.singular} · {place.region}
              </span>
            </div>
          </div>
        )}

        {/* Gradiente sutil no rodapé da foto */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-[#0F2942]/45 to-transparent" />

        {/* Chips flutuantes sobre a foto */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          {weather.data ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F2942]/78 backdrop-blur-sm px-2.5 py-1 text-[11px] font-medium text-white">
              <span>{weather.data.weatherLabel}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 tabular-nums">
                <Droplets className="h-3 w-3 text-[#6FE2EC]" />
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
              className="inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-sm px-3 py-1 text-[11px] font-bold text-[#0F2942] shadow-sm hover:bg-[#0E9AA7] hover:text-white transition-colors cursor-pointer"
            >
              <MapPin className="h-3 w-3 text-[#0E9AA7]" />
              <span>Ver no mapa</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Barra de ações rápidas (1 clique, thumb-friendly estilo IG) */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-4 pt-3 pb-1"
        onClick={(e) => e.stopPropagation()}
      >
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0E9AA7] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-[#0B828E] transition-colors"
        >
          <Navigation className="h-3.5 w-3.5" />
          <span>Maps</span>
        </a>
        <a
          href={wazeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E8F6F8] border border-[#BBE6EB] px-3 py-1.5 text-xs font-semibold text-[#0A6F79] hover:bg-[#D5EEF1] transition-colors"
        >
          <span>Waze</span>
        </a>
        <a
          href={menuGoogleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FDF3E3] border border-[#F6D9AE] px-3 py-1.5 text-xs font-semibold text-[#8C4E0E] hover:bg-[#FAE7C7] transition-colors"
        >
          <Utensils className="h-3.5 w-3.5" />
          <span>Cardápio</span>
        </a>
        <a
          href={ifoodUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D3] px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:border-[#E8982A] transition-colors"
        >
          <span>iFood</span>
        </a>
        <a
          href={instaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D3] px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:border-[#C84B45]/50 transition-colors"
        >
          <CalendarDays className="h-3.5 w-3.5 text-[#C84B45]" />
          <span>Instagram & Agenda</span>
        </a>
        <a
          href={photosUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D3] px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:border-[#0E9AA7]/50 transition-colors"
        >
          <Camera className="h-3.5 w-3.5 text-[#0E9AA7]" />
          <span>Mais fotos</span>
        </a>
      </div>

      {/* 4. Legenda estilo feed editorial */}
      <div className="px-4 pt-2 pb-4 space-y-2">
        <p className="text-[13.5px] leading-relaxed text-[#0F2942]">
          <span className="font-bold mr-1.5">{place.name}</span>
          <span className="text-[#294661]">{place.summary}</span>
        </p>

        {wiki.summary && !place.summary?.includes(wiki.summary.slice(0, 28)) && (
          <p className="text-xs text-[#556E85] border-l-2 border-[#0E9AA7]/40 pl-2.5 line-clamp-3 leading-relaxed">
            {wiki.summary}
          </p>
        )}

        {place.bestTime && (
          <p className="flex items-start gap-1.5 text-xs font-medium text-[#0B828E]">
            <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{place.bestTime}</span>
          </p>
        )}

        <p className="flex items-center gap-1.5 text-[11px] text-[#556E85] pt-0.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#E8982A]" />
          <span>Confirme horário de funcionamento e agenda do dia antes de sair.</span>
        </p>
      </div>
    </article>
  )
}

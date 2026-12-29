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

function CategoryGlyph({ category, className = 'h-6 w-6' }) {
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
  cardRef,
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

  // Links de 1 clique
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

  return (
    <article
      ref={cardRef}
      onClick={() => onSelect(place)}
      className={`group rounded-2xl bg-white border transition-all cursor-pointer overflow-hidden ${
        isSelected
          ? 'border-[#0E9AA7] ring-2 ring-[#0E9AA7]/25 shadow-[0_12px_28px_-8px_rgba(14,154,167,0.22)]'
          : 'border-[#E7E0D3] shadow-[0_6px_18px_-6px_rgba(15,41,66,0.08)] hover:border-[#0E9AA7]/50'
      }`}
    >
      {/* Capa: Foto Wikipedia/Wikimedia ou Placeholder Editorial */}
      <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-[#F3EFE7]">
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
            className="h-full w-full flex flex-col items-center justify-center gap-2 px-4 text-center"
            style={{
              background: `linear-gradient(135deg, ${cat.bgSoft} 0%, #FAF8F5 60%, #F3EFE7 100%)`,
            }}
          >
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs border"
              style={{
                backgroundColor: '#FFFFFF',
                color: cat.color,
                borderColor: cat.borderColor,
              }}
            >
              <CategoryGlyph category={place.category} className="h-6 w-6" />
            </div>
            <span
              className="text-[11px] font-semibold tracking-wide uppercase"
              style={{ color: cat.textColor }}
            >
              {cat.singular} · Ilha de SC
            </span>
          </div>
        )}

        {/* Gradiente sutil inferior para legibilidade */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-[#0F2942]/45 to-transparent" />

        {/* Badge da Região */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5]/95 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-[#0F2942] shadow-xs border border-[#E7E0D3]">
            <MapPin className="h-3 w-3 text-[#0E9AA7]" />
            {place.region}
          </span>
          {place.source === 'gemini' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0F2942]/90 px-2 py-1 text-[10px] font-semibold text-white shadow-xs">
              <Sparkles className="h-2.5 w-2.5 text-[#E8982A]" />
              IA
            </span>
          )}
        </div>

        {/* Distância GPS */}
        {distanceText && (
          <div className="absolute top-2.5 right-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0F2942]/88 backdrop-blur-xs px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs tabular-nums">
              <Navigation className="h-3 w-3 text-[#3FD1DE]" />
              {distanceText}
            </span>
          </div>
        )}
      </div>

      {/* Corpo do Card */}
      <div className="p-4 space-y-3">
        {/* Título + Categoria */}
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-editorial text-lg font-bold leading-snug text-[#0F2942]">
              {place.name}
            </h3>
            <span
              className="shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold border"
              style={{
                backgroundColor: cat.bgSoft,
                color: cat.textColor,
                borderColor: cat.borderColor,
              }}
            >
              {cat.singular}
            </span>
          </div>
        </div>

        {/* Resumo prático + Wikipedia */}
        <div className="space-y-1.5 text-[13px] leading-relaxed text-[#294661]">
          <p>{place.summary}</p>
          {wiki.summary && !place.summary?.includes(wiki.summary.slice(0, 28)) && (
            <p className="text-xs text-[#556E85] border-l-2 border-[#0E9AA7]/40 pl-2.5 line-clamp-3">
              {wiki.summary}
            </p>
          )}
          {place.bestTime && (
            <p className="flex items-start gap-1.5 text-xs font-medium text-[#0B828E] pt-0.5">
              <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{place.bestTime}</span>
            </p>
          )}
        </div>

        {/* Clima e Vento local */}
        <div className="rounded-xl bg-[#FAF8F5] border border-[#E7E0D3] px-3 py-2">
          {weather.loading ? (
            <div className="h-4 w-44 animate-pulse rounded bg-[#E7E0D3]" />
          ) : weather.data ? (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#0F2942]">
              <span className="font-semibold">
                {weather.data.temperature}°C · {weather.data.weatherLabel}
              </span>
              <div className="flex items-center gap-3 text-[#294661] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Wind className="h-3.5 w-3.5 text-[#0E9AA7]" />
                  {weather.data.windSpeed} km/h {weather.data.windDir}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5 text-[#0E9AA7]" />
                  {weather.data.rainChance}% chuva
                </span>
              </div>
            </div>
          ) : (
            <span className="text-xs text-[#556E85]">Clima local indisponível no momento</span>
          )}
        </div>

        {/* Aviso discreto */}
        <p className="flex items-center gap-1.5 text-[11px] text-[#556E85]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#E8982A]" />
          <span>Confirme horário de funcionamento e agenda do dia antes de sair.</span>
        </p>

        {/* Botões de ação de 1 clique no rodapé */}
        <div
          className="grid grid-cols-2 gap-2 pt-1 border-t border-[#F3EFE7]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Rota & Trânsito: Maps + Waze */}
          <div className="flex items-center justify-between gap-1 rounded-xl bg-[#E8F6F8] border border-[#BBE6EB] px-2 py-2">
            <span className="text-[11px] font-bold text-[#0A6F79] whitespace-nowrap">
              Rota
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-[#0F2942] shadow-2xs hover:bg-[#0E9AA7] hover:text-white transition-colors"
              >
                Maps
              </a>
              <a
                href={wazeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-[#0F2942] shadow-2xs hover:bg-[#0E9AA7] hover:text-white transition-colors"
              >
                Waze
              </a>
            </div>
          </div>

          {/* Cardápio & Preço: Google + iFood */}
          <div className="flex items-center justify-between gap-1 rounded-xl bg-[#FDF3E3] border border-[#F6D9AE] px-2 py-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#A8660C] whitespace-nowrap">
              <Utensils className="h-3 w-3 shrink-0" />
              Menu
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <a
                href={menuGoogleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white px-1.5 py-1 text-[11px] font-semibold text-[#0F2942] shadow-2xs hover:bg-[#E8982A] hover:text-white transition-colors"
              >
                Google
              </a>
              <a
                href={ifoodUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white px-1.5 py-1 text-[11px] font-semibold text-[#0F2942] shadow-2xs hover:bg-[#E8982A] hover:text-white transition-colors"
              >
                iFood
              </a>
            </div>
          </div>

          {/* Instagram & Agenda */}
          <a
            href={instaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FAF8F5] border border-[#E7E0D3] px-2.5 py-2 text-[11px] font-semibold text-[#0F2942] hover:border-[#0E9AA7]/50 hover:bg-[#E8F6F8]/50 transition-colors"
          >
            <CalendarDays className="h-3.5 w-3.5 text-[#C84B45]" />
            <span>Instagram & Agenda</span>
          </a>

          {/* Mais fotos */}
          <a
            href={photosUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FAF8F5] border border-[#E7E0D3] px-2.5 py-2 text-[11px] font-semibold text-[#0F2942] hover:border-[#0E9AA7]/50 hover:bg-[#E8F6F8]/50 transition-colors"
          >
            <Camera className="h-3.5 w-3.5 text-[#0E9AA7]" />
            <span>Mais fotos</span>
          </a>
        </div>
      </div>
    </article>
  )
}

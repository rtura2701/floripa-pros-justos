import { useEffect, useState } from 'react'
import {
  BadgeCheck,
  Bookmark,
  CloudRain,
  Compass,
  Droplets,
  Heart,
  Send,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react'
import { fetchWikiDetails } from '../services/wiki'

export default function WeatherFeedPost({
  islandWeather,
  loading,
  onSelectCategory,
  onOpenStory,
  onShare,
}) {
  const [photoUrl, setPhotoUrl] = useState(null)
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let active = true
    fetchWikiDetails('Florianópolis', 'praia', 'Ilha de Santa Catarina').then((res) => {
      if (active && res?.imageUrl) {
        setPhotoUrl(res.imageUrl)
      }
    })
    return () => {
      active = false
    }
  }, [])

  if (loading && !islandWeather) {
    return (
      <div className="bg-white border-y sm:border border-[#DCE8F8] sm:rounded-3xl p-4 animate-pulse space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full bg-[#E5F1FF]" />
          <div className="h-3.5 w-40 rounded bg-[#E5F1FF]" />
        </div>
        <div className="h-64 rounded-2xl bg-[#E5F1FF]" />
      </div>
    )
  }

  if (!islandWeather) return null

  const { temperature, windSpeed, windDir, rainChance, weatherLabel, sunrise, sunset } =
    islandWeather

  const isRainAlert = rainChance >= 45
  const isWindAlert = windSpeed >= 22

  let headline = `Dia de ${temperature}°C na Ilha — veja onde o mar está melhor hoje`
  let bodyText = `Tempo agora: ${weatherLabel.toLowerCase()}, vento ${windDir || ''} de ${windSpeed} km/h e ${rainChance}% de chance de chuva. Ótimo momento para praia, trilha ou pegar um mirante no fim da tarde.`
  let suggestedCategory = 'praia'
  let suggestedLabel = 'Ver praias de hoje'

  if (isRainAlert) {
    headline = `Atenção: ${rainChance}% de chuva no radar hoje — planos cobertos e abrigados na Ilha`
    bodyText = `Com chance de chuva e vento ${windSpeed} km/h (${windDir || 'variável'}), vale ter plano B: Mercado Público, Palácio Cruz e Sousa, Armazém Rita Maria, cafés na Lagoa ou Projeto Tamar na Barra.`
    suggestedCategory = 'cultura'
    suggestedLabel = 'Ver parques & cultura'
  } else if (isWindAlert) {
    const protectedSide = (windDir || '').startsWith('S')
      ? 'Norte e Lagoa (Jurerê, Daniela, Santo Antônio)'
      : 'Sul e baías abrigadas (Campeche sul, Ribeirão)'
    headline = `Vento ${windDir || ''} forte (${windSpeed} km/h) agora — prefira praias mais protegidas`
    bodyText = `Com rajadas de ${windSpeed} km/h hoje, praias abertas ficam mais mexidas. Dica real: vá para ${protectedSide} ou aproveite mirantes e gastronomia.`
    suggestedCategory = 'mirantes'
    suggestedLabel = 'Ver mirantes'
  }

  const baseLikes = isRainAlert ? 184 : 246
  const likesDisplay = baseLikes + (liked ? 1 : 0)

  return (
    <article className="bg-white border-y sm:border border-[#DCE8F8] sm:rounded-3xl overflow-hidden shadow-[0_4px_20px_-10px_rgba(11,31,58,0.08)]">
      {/* Header estilo Instagram */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-tr from-[#0070F3] via-[#00B8A9] to-[#FF9F1C] p-[2px]">
            <div className="flex h-full w-full items-center justify-center rounded-full bg-white">
              {isRainAlert ? (
                <CloudRain className="h-4 w-4 text-[#0070F3]" />
              ) : (
                <Sun className="h-4 w-4 text-[#FF9F1C]" />
              )}
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[13px] font-bold text-[#0B1F3A] truncate">
                clima.floripa
              </span>
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0070F3] fill-[#E5F1FF]" />
            </div>
            <p className="text-[11px] text-[#526B8D] truncate">
              Boletim em tempo real · Ilha de SC
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenStory}
          className="shrink-0 rounded-full bg-[#F3F8FF] border border-[#D4E4FA] px-3 py-1 text-[11px] font-bold text-[#0070F3] hover:bg-[#E5F1FF] cursor-pointer"
        >
          Ver Story
        </button>
      </div>

      {/* Foto protagonista com manchete editorial sobreposta */}
      <div className="relative h-[280px] sm:h-[250px] w-full overflow-hidden bg-[#0B1F3A]">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Boletim do tempo na Ilha de Florianópolis"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-linear-to-br from-[#0070F3] via-[#00B8A9] to-[#FF9F1C]" />
        )}

        <div className="absolute inset-0 bg-linear-to-t from-[#061224]/92 via-[#061224]/30 to-[#061224]/25" />

        {/* Pílulas de dados ao vivo no topo da foto */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-sm ${
              isRainAlert
                ? 'bg-[#FF9F1C] text-[#0B1F3A]'
                : 'bg-[#00B8A9] text-white'
            }`}
          >
            {isRainAlert ? <CloudRain className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>
              {temperature}°C · {weatherLabel}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-white tabular-nums">
            <Wind className="h-3 w-3 text-[#68E1FD]" />
            {windSpeed} km/h {windDir}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-white tabular-nums">
            <Droplets className="h-3 w-3 text-[#68E1FD]" />
            {rainChance}%
          </span>
        </div>

        {/* Manchete grande estilo post editorial do Instagram */}
        <div className="absolute inset-x-4 bottom-4 space-y-2">
          <h2 className="font-editorial text-[20px] sm:text-[21px] font-bold leading-[1.18] text-white drop-shadow-md">
            {headline}
          </h2>
          {sunrise && sunset && (
            <div className="flex items-center gap-3 text-[11px] font-semibold text-[#FFE09E]">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Sunrise className="h-3.5 w-3.5" />
                Nascer {sunrise}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Sunset className="h-3.5 w-3.5" />
                Pôr do sol {sunset}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Barra de interação estilo Instagram */}
      <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1.5">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setLiked((v) => !v)}
            aria-label="Curtir boletim"
            className="inline-flex items-center gap-1.5 text-[#0B1F3A] cursor-pointer"
          >
            <Heart
              className={`h-5 w-5 transition-transform active:scale-125 ${
                liked ? 'text-[#F02D65] fill-current' : 'text-[#0B1F3A]'
              }`}
            />
            <span className="text-xs font-bold tabular-nums">{likesDisplay}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onShare?.({
                title: 'Clima agora em Floripa — Floripa pros Justos',
                text: `${headline}\n${bodyText}`,
              })
            }
            aria-label="Compartilhar boletim"
            className="inline-flex items-center gap-1 text-[#0B1F3A] hover:text-[#0070F3] cursor-pointer"
          >
            <Send className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectCategory(suggestedCategory)}
            className="inline-flex items-center gap-1 rounded-full bg-[#E5F1FF] px-3 py-1 text-[11px] font-bold text-[#005AD6] hover:bg-[#D0E5FF] cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{suggestedLabel}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSaved((v) => !v)}
          aria-label="Salvar boletim"
          className="text-[#0B1F3A] cursor-pointer"
        >
          <Bookmark
            className={`h-5 w-5 ${saved ? 'text-[#0070F3] fill-current' : 'text-[#0B1F3A]'}`}
          />
        </button>
      </div>

      {/* Legenda orgânica */}
      <div className="px-3.5 pb-3.5 space-y-1.5">
        <p className="text-[13px] leading-relaxed text-[#0B1F3A]">
          <span className="font-bold mr-1.5">clima.floripa</span>
          <span className="text-[#243E63]">{bodyText}</span>
        </p>
        <p className="text-[11px] font-medium text-[#526B8D]">
          Atualizado agora · Dados ao vivo Open-Meteo
        </p>
      </div>
    </article>
  )
}

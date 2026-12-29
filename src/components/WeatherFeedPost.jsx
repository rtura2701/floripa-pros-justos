import { useEffect, useState } from 'react'
import {
  BadgeCheck,
  Bookmark,
  CalendarDays,
  CloudRain,
  Compass,
  Droplets,
  Heart,
  Send,
  Sun,
  Sunrise,
  Sunset,
  Waves,
  Wind,
} from 'lucide-react'
import { fetchWikiDetails } from '../services/wiki'

function getFloripaHour() {
  const str = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    hour: 'numeric',
    hour12: false,
  }).format(new Date())
  return Number(str)
}

function getFloripaWeekday() {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
  }).format(new Date())
}

export default function WeatherFeedPost({
  islandWeather,
  marineWeather,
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

  const {
    temperature,
    windSpeed,
    windDir,
    rainChance,
    weatherLabel,
    sunrise,
    sunset,
    nextHours = [],
  } = islandWeather

  const hour = getFloripaHour()
  const weekday = getFloripaWeekday()
  const isWeekend = /sábado|sabado|domingo/i.test(weekday)
  const isRainAlert = rainChance >= 45
  const isWindAlert = windSpeed >= 22
  const waveText = marineWeather
    ? `Ondas ${marineWeather.waveHeight.toFixed(1).replace('.', ',')}m (${marineWeather.wavePeriod}s)`
    : null

  let headline = `Dia de ${temperature}°C na Ilha — veja onde o mar está melhor agora`
  let bodyText = `Tempo ao vivo: ${weatherLabel.toLowerCase()}, vento ${windDir || ''} de ${windSpeed} km/h e ${rainChance}% de chance de chuva.`
  let suggestedCategory = 'praia'
  let suggestedLabel = 'Ver praias'

  if (isRainAlert) {
    headline = `Chuva no radar (${rainChance}%) hoje — planos cobertos e abrigados na Ilha`
    bodyText = `Com chance de chuva e vento ${windSpeed} km/h (${windDir || 'variável'}), vale focar em rolês cobertos: Mercado Público, Palácio Cruz e Sousa, Armazém Rita Maria, cafés na Lagoa ou Projeto Tamar.`
    suggestedCategory = 'cultura'
    suggestedLabel = 'Ver parques & cultura'
  } else if (isWindAlert) {
    const protectedSide = (windDir || '').startsWith('S')
      ? 'Norte e Lagoa (Jurerê, Daniela, Santo Antônio)'
      : 'Sul e baías abrigadas (Campeche sul, Ribeirão)'
    headline = `Vento ${windDir || ''} de ${windSpeed} km/h agora — prefira praias protegidas`
    bodyText = `Rajadas de ${windSpeed} km/h mexem mais nas praias abertas. Dica real: vá para ${protectedSide} ou suba um mirante.`
    suggestedCategory = 'mirantes'
    suggestedLabel = 'Ver mirantes'
  } else if (hour >= 16 && hour < 19) {
    headline = `Fim de tarde (${temperature}°C) — hora de escolher o mirante do pôr do sol${sunset ? ` (${sunset})` : ''}`
    bodyText = `O sol se põe às ${sunset || '19h'} hoje. Sambaqui, Santo Antônio de Lisboa, Morro da Cruz e Ponte Hercílio Luz são as melhores pedidas de agora.`
    suggestedCategory = 'mirantes'
    suggestedLabel = 'Mirantes do pôr do sol'
  } else if (hour >= 19 || hour < 5) {
    headline = `Noite de ${temperature}°C na Ilha — bares, samba e gastronomia abertos`
    bodyText = `Clima agradável com vento leve de ${windSpeed} km/h. Boa hora para o Centro Leste, Mercado Público, Lagoa da Conceição ou jantar em Santo Antônio.`
    suggestedCategory = 'bar_samba'
    suggestedLabel = 'Ver Bar & Samba'
  } else if (isWeekend) {
    headline = `${weekday.charAt(0).toUpperCase() + weekday.slice(1)} de ${temperature}°C na Ilha — praias, feirinhas e trilhas`
    bodyText = `Com ${weatherLabel.toLowerCase()} e ${waveText ? `${waveText.toLowerCase()} no Leste` : 'mar convidativo'}, dá pra combinar praia de manhã e Feirinha da Lagoa ou samba à tarde.`
    suggestedCategory = 'feirinha'
    suggestedLabel = 'Ver feirinhas'
  } else if (waveText) {
    bodyText += ` No Leste da Ilha: ${waveText} no momento.`
  }

  const agendaTodayUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `agenda cultural eventos hoje Florianópolis ${weekday}`
  )}`

  const likesDisplay = (isRainAlert ? 184 : 246) + (liked ? 1 : 0)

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
              Boletim em tempo real · {weekday}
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

      {/* Foto protagonista com manchete */}
      <div className="relative h-[290px] sm:h-[255px] w-full overflow-hidden bg-[#0B1F3A]">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Boletim do tempo e mar na Ilha de Florianópolis"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-linear-to-br from-[#0070F3] via-[#00B8A9] to-[#FF9F1C]" />
        )}

        <div className="absolute inset-0 bg-linear-to-t from-[#061224]/92 via-[#061224]/30 to-[#061224]/25" />

        {/* Pílulas de dados ao vivo */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-sm ${
              isRainAlert ? 'bg-[#FF9F1C] text-[#0B1F3A]' : 'bg-[#00B8A9] text-white'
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
          {waveText && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0070F3]/85 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-white tabular-nums">
              <Waves className="h-3 w-3" />
              {waveText}
            </span>
          )}
        </div>

        {/* Manchete editorial */}
        <div className="absolute inset-x-4 bottom-4 space-y-2">
          <h2 className="font-editorial text-[19px] sm:text-[21px] font-bold leading-[1.18] text-white drop-shadow-md">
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

      {/* Barra de interação */}
      <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1.5">
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setLiked((v) => !v)}
            aria-label="Curtir boletim"
            className="inline-flex shrink-0 items-center gap-1.5 text-[#0B1F3A] cursor-pointer"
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
                title: 'Agora em Floripa — Floripa pros Justos',
                text: `${headline}\n${bodyText}`,
              })
            }
            aria-label="Compartilhar boletim"
            className="shrink-0 text-[#0B1F3A] hover:text-[#0070F3] cursor-pointer"
          >
            <Send className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectCategory(suggestedCategory)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E5F1FF] px-3 py-1 text-[11px] font-bold text-[#005AD6] hover:bg-[#D0E5FF] cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{suggestedLabel}</span>
          </button>

          <a
            href={agendaTodayUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFE8F0] px-3 py-1 text-[11px] font-bold text-[#B51746] hover:bg-[#FFD4E3]"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Agenda hoje</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => setSaved((v) => !v)}
          aria-label="Salvar boletim"
          className="shrink-0 ml-2 text-[#0B1F3A] cursor-pointer"
        >
          <Bookmark
            className={`h-5 w-5 ${saved ? 'text-[#0070F3] fill-current' : 'text-[#0B1F3A]'}`}
          />
        </button>
      </div>

      {/* Legenda + Próximas horas ao vivo */}
      <div className="px-3.5 pb-3.5 space-y-2">
        <p className="text-[13px] leading-relaxed text-[#0B1F3A]">
          <span className="font-bold mr-1.5">clima.floripa</span>
          <span className="text-[#243E63]">{bodyText}</span>
        </p>

        {nextHours.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5">
            <span className="shrink-0 text-[10.5px] font-bold text-[#526B8D] uppercase">
              Próximas horas:
            </span>
            {nextHours.map((slot) => (
              <span
                key={slot.hour}
                className="shrink-0 rounded-full bg-[#F3F8FF] border border-[#DCE8F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1F3A] tabular-nums"
              >
                {slot.hour} · {slot.temp}°C ({slot.rain}% chuva)
              </span>
            ))}
          </div>
        )}

        <p className="text-[11px] font-medium text-[#526B8D]">
          Atualizado agora · Clima e Ondas Open-Meteo
        </p>
      </div>
    </article>
  )
}

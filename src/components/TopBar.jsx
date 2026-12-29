import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Loader2,
  LocateFixed,
  Settings,
  Sun,
  Wind,
} from 'lucide-react'

function WeatherIcon({ name, className = 'w-4 h-4' }) {
  switch (name) {
    case 'sun':
      return <Sun className={`${className} text-[#FF9F1C]`} />
    case 'cloud-sun':
      return <CloudSun className={`${className} text-[#FF9F1C]`} />
    case 'cloud':
      return <Cloud className={`${className} text-[#526B8D]`} />
    case 'cloud-fog':
      return <CloudFog className={`${className} text-[#526B8D]`} />
    case 'cloud-drizzle':
      return <CloudDrizzle className={`${className} text-[#0070F3]`} />
    case 'cloud-rain':
      return <CloudRain className={`${className} text-[#0070F3]`} />
    case 'cloud-lightning':
      return <CloudLightning className={`${className} text-[#F02D65]`} />
    default:
      return <Sun className={`${className} text-[#FF9F1C]`} />
  }
}

export default function TopBar({
  islandWeather,
  weatherLoading,
  userLocation,
  gpsLoading,
  onRequestGps,
  onOpenSettings,
  hasGeminiKey,
}) {
  return (
    <header className="relative z-30 bg-white/95 backdrop-blur-md border-b border-[#DCE8F8] shadow-[0_4px_20px_-6px_rgba(0,112,243,0.12)]">
      {/* Faixa vibrante inspirada no mar, lagoa e sol de Floripa */}
      <div className="h-1 w-full bg-linear-to-r from-[#0070F3] via-[#00B8A9] to-[#FF9F1C]" />

      <div className="flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2">
        {/* Marca */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#F3F8FF] to-[#FFF6E6] border border-[#D4E4FA] p-1 shadow-xs">
            <img
              src="/logo.png"
              alt="Logo Floripa pros Justos"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-editorial text-[12.5px] sm:text-xl font-bold leading-[1.1] text-[#0B1F3A] whitespace-normal sm:whitespace-nowrap">
                Floripa pros Justos
              </h1>
              <span className="hidden md:inline-flex items-center rounded-full bg-[#E5F1FF] px-2.5 py-0.5 text-[11px] font-bold text-[#005AD6] border border-[#B8D7FF]">
                Ilha de SC
              </span>
            </div>
            <p className="text-[11px] text-[#526B8D] leading-tight hidden sm:block">
              Guia vivo da Ilha de Santa Catarina
            </p>
          </div>
        </div>

        {/* Clima da Ilha + Ações */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Clima e vento */}
          <div
            className="flex items-center gap-1 sm:gap-2 rounded-full bg-[#F3F8FF] border border-[#D4E4FA] px-2 sm:px-3 py-1 sm:py-1.5 text-[10.5px] sm:text-xs font-semibold text-[#0B1F3A] shadow-2xs"
            title={
              islandWeather
                ? `${islandWeather.weatherLabel} na Ilha · Vento ${islandWeather.windSpeed} km/h ${islandWeather.windDir}`
                : 'Clima atual na Ilha'
            }
          >
            {weatherLoading ? (
              <span className="flex items-center gap-1.5 text-[#526B8D]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0070F3]" />
                <span className="hidden sm:inline">Clima...</span>
              </span>
            ) : islandWeather ? (
              <>
                <WeatherIcon
                  name={islandWeather.weatherIcon}
                  className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
                />
                <span className="font-bold tabular-nums">{islandWeather.temperature}°C</span>
                <span className="text-[#C7DCF7]">|</span>
                <span className="flex items-center gap-0.5 sm:gap-1 text-[#005AD6] tabular-nums">
                  <Wind className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#00B8A9]" />
                  <span>{islandWeather.windSpeed} km/h</span>
                </span>
              </>
            ) : (
              <span className="text-[#526B8D]">Ilha</span>
            )}
          </div>

          {/* Botão GPS */}
          <button
            type="button"
            onClick={onRequestGps}
            disabled={gpsLoading}
            aria-label="Minha localização"
            title={userLocation ? 'Atualizar minha localização GPS' : 'Ativar minha localização GPS'}
            className={`flex items-center gap-1.5 rounded-full px-2 sm:px-3 py-1.5 text-xs font-bold transition-all cursor-pointer border ${
              userLocation
                ? 'bg-[#0070F3] text-white border-[#0070F3] shadow-sm'
                : 'bg-white text-[#0B1F3A] border-[#D4E4FA] hover:border-[#0070F3] hover:bg-[#F3F8FF]'
            }`}
          >
            {gpsLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LocateFixed
                className={`h-4 w-4 ${userLocation ? 'text-white' : 'text-[#0070F3]'}`}
              />
            )}
            <span className="hidden md:inline">
              {userLocation ? 'GPS ativo' : 'Minha localização'}
            </span>
          </button>

          {/* Botão Configurações / Agente IA */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Configurações da Gemini API"
            title="Configurar Agente de Viagem IA (Gemini gratuita)"
            className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white border border-[#D4E4FA] text-[#0B1F3A] hover:border-[#0070F3] hover:bg-[#F3F8FF] transition-all cursor-pointer shadow-2xs"
          >
            <Settings className="h-4 w-4" />
            <span
              className={`absolute top-1 right-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                hasGeminiKey ? 'bg-[#00A878]' : 'bg-[#FF9F1C]'
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  )
}

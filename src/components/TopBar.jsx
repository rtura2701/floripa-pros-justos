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
      return <Sun className={`${className} text-[#E8982A]`} />
    case 'cloud-sun':
      return <CloudSun className={`${className} text-[#E8982A]`} />
    case 'cloud':
      return <Cloud className={`${className} text-[#556E85]`} />
    case 'cloud-fog':
      return <CloudFog className={`${className} text-[#556E85]`} />
    case 'cloud-drizzle':
      return <CloudDrizzle className={`${className} text-[#0E9AA7]`} />
    case 'cloud-rain':
      return <CloudRain className={`${className} text-[#0E9AA7]`} />
    case 'cloud-lightning':
      return <CloudLightning className={`${className} text-[#C84B45]`} />
    default:
      return <Sun className={`${className} text-[#E8982A]`} />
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
    <header className="relative z-30 flex items-center justify-between gap-1.5 sm:gap-2 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E7E0D3] px-2.5 sm:px-5 py-2.5 shadow-[0_2px_12px_-4px_rgba(15,41,66,0.08)]">
      {/* Marca */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#E7E0D3] p-1 shadow-xs">
          <img
            src="/logo.png"
            alt="Logo Floripa pros Justos"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="font-editorial text-[12.5px] sm:text-xl font-bold leading-tight text-[#0F2942] whitespace-nowrap">
              Floripa pros Justos
            </h1>
            <span className="hidden md:inline-flex items-center rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[11px] font-semibold text-[#0B828E] border border-[#BBE6EB]">
              Ilha de SC
            </span>
          </div>
          <p className="text-[11px] text-[#556E85] leading-tight hidden sm:block">
            Ilha de Santa Catarina
          </p>
        </div>
      </div>

      {/* Clima da Ilha + Ações */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Resumo compacto de clima e vento */}
        <div
          className="flex items-center gap-1 sm:gap-2 rounded-full bg-white border border-[#E7E0D3] px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[10.5px] sm:text-xs font-medium text-[#0F2942] shadow-2xs"
          title={
            islandWeather
              ? `${islandWeather.weatherLabel} na Ilha · Vento ${islandWeather.windSpeed} km/h ${islandWeather.windDir}`
              : 'Clima atual na Ilha'
          }
        >
          {weatherLoading ? (
            <span className="flex items-center gap-1.5 text-[#556E85]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0E9AA7]" />
              <span className="hidden sm:inline">Clima...</span>
            </span>
          ) : islandWeather ? (
            <>
              <WeatherIcon name={islandWeather.weatherIcon} className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="font-bold tabular-nums">{islandWeather.temperature}°C</span>
              <span className="text-[#E7E0D3]">|</span>
              <span className="flex items-center gap-0.5 sm:gap-1 text-[#294661] tabular-nums">
                <Wind className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#0E9AA7]" />
                <span>{islandWeather.windSpeed} km/h</span>
              </span>
            </>
          ) : (
            <span className="text-[#556E85]">Ilha</span>
          )}
        </div>

        {/* Botão GPS / Minha localização */}
        <button
          type="button"
          onClick={onRequestGps}
          disabled={gpsLoading}
          aria-label="Minha localização"
          title={userLocation ? 'Atualizar minha localização GPS' : 'Ativar minha localização GPS'}
          className={`flex items-center gap-1.5 rounded-full px-2 sm:px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border ${
            userLocation
              ? 'bg-[#E8F6F8] text-[#0B828E] border-[#0E9AA7]/40 shadow-2xs'
              : 'bg-white text-[#0F2942] border-[#E7E0D3] hover:border-[#0E9AA7]/50 hover:bg-[#FAF8F5]'
          }`}
        >
          {gpsLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#0E9AA7]" />
          ) : (
            <LocateFixed
              className={`h-4 w-4 ${userLocation ? 'text-[#0E9AA7]' : 'text-[#294661]'}`}
            />
          )}
          <span className="hidden md:inline">
            {userLocation ? 'GPS ativo' : 'Minha localização'}
          </span>
        </button>

        {/* Botão Configurações */}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Configurações da Gemini API"
          title="Configurar chave gratuita da Gemini API"
          className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white border border-[#E7E0D3] text-[#0F2942] hover:border-[#0E9AA7]/50 hover:bg-[#FAF8F5] transition-all cursor-pointer shadow-2xs"
        >
          <Settings className="h-4 w-4" />
          <span
            className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-white ${
              hasGeminiKey ? 'bg-[#2A8C5E]' : 'bg-[#E8982A]'
            }`}
          />
        </button>
      </div>
    </header>
  )
}

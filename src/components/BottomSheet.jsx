import {
  AlertTriangle,
  Loader2,
  MapPin,
  Search,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react'
import FilterChips from './FilterChips'
import LiveStoriesBar from './LiveStoriesBar'
import PlaceCard from './PlaceCard'
import WeatherFeedPost from './WeatherFeedPost'

const QUICK_SEARCHES = [
  'Pôr do sol',
  'Joaquina',
  'Lagoa da Conceição',
  'Ribeirão da Ilha',
  'Jurerê',
]

export default function BottomSheet({
  mobileView,
  activeCategory,
  onSelectCategory,
  sunFilter,
  onChangeSunFilter,
  islandWeather,
  marineWeather,
  weatherLoading,
  seenStoryIds,
  onOpenStory,
  onOpenAgoraStory,
  query,
  onQueryChange,
  onSubmitQuery,
  loading,
  error,
  noticeMsg,
  outOfIsland,
  places,
  selectedPlace,
  savedIds,
  likedIds,
  onToggleSave,
  onToggleLike,
  onShare,
  onSelectPlace,
  onViewOnMap,
  userLocation,
  cardRefs,
}) {
  const showWeatherBulletin =
    !loading && !outOfIsland && !noticeMsg && (!activeCategory || activeCategory === 'praia')

  return (
    <aside
      className={`
        ${mobileView === 'feed' ? 'flex' : 'hidden'}
        lg:flex flex-1 lg:flex-none flex-col h-full w-full lg:w-[440px] lg:shrink-0
        bg-[#F3F8FF] lg:border-r lg:border-[#D4E4FA] lg:shadow-[6px_0_24px_-10px_rgba(0,112,243,0.1)]
        overflow-hidden
      `}
    >
      {/* Barra de Busca Instantânea na Ilha */}
      <div className="shrink-0 bg-white/95 backdrop-blur-md px-3.5 sm:px-4 pt-3 pb-2.5 border-b border-[#DCE8F8] space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmitQuery(query)
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#526B8D]" />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Buscar praia, mirante, café, bairro na Ilha..."
              className="w-full rounded-full bg-[#F3F8FF] border border-[#D4E4FA] pl-10 pr-8 py-2.5 text-sm text-[#0B1F3A] placeholder:text-[#526B8D]/75 focus:outline-none focus:bg-white focus:border-[#0070F3] focus:ring-2 focus:ring-[#0070F3]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="Limpar busca"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#526B8D] hover:text-[#0B1F3A] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-linear-to-r from-[#0070F3] to-[#0095E8] hover:opacity-95 disabled:opacity-50 px-4 text-xs font-bold text-white shadow-sm transition-opacity cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Buscar</span>}
          </button>
        </form>

        {/* Atalhos rápidos de busca */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_SEARCHES.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => {
                onQueryChange(suggestion)
                onSubmitQuery(suggestion)
              }}
              className="shrink-0 rounded-full bg-[#F3F8FF] border border-[#D4E4FA] px-3 py-1 text-[11px] font-semibold text-[#243E63] hover:border-[#0070F3] hover:text-[#0070F3] transition-colors cursor-pointer"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Feed rolável */}
      <div className="flex-1 overflow-y-auto pb-24 lg:pb-6">
        {/* Stories ao vivo estilo Instagram */}
        <LiveStoriesBar seenStoryIds={seenStoryIds} onOpenStory={onOpenStory} />

        {/* Chips de filtro rápido no Mobile Feed */}
        <div className="lg:hidden bg-white/95 border-b border-[#DCE8F8] px-2.5 py-1.5">
          <FilterChips
            variant="pills"
            activeCategory={activeCategory}
            onSelectCategory={onSelectCategory}
            loading={loading}
            savedCount={savedIds.size}
          />
        </div>

        <div className="px-0 sm:px-4 py-3 space-y-3 sm:space-y-4">
          {/* Sub-barra especial da aba Mirantes */}
          {activeCategory === 'mirantes' && (
            <div className="mx-3 sm:mx-0 rounded-3xl bg-linear-to-r from-[#FFF0E6] via-[#FFF6E6] to-[#FFE8F0] border border-[#FFC5A8] p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#0B1F3A]">
                  Mirantes de Sol da Ilha
                </span>
                {islandWeather?.sunrise && islandWeather?.sunset && (
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold text-[#C2410C] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Sunrise className="h-3.5 w-3.5 text-[#FF9F1C]" />
                      {islandWeather.sunrise}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Sunset className="h-3.5 w-3.5 text-[#F02D65]" />
                      {islandWeather.sunset}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'sunrise', label: 'Nascer do sol' },
                  { id: 'sunset', label: 'Pôr do sol' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSunFilter(opt.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer border ${
                      sunFilter === opt.id
                        ? 'bg-[#FF6B2B] text-white border-[#FF6B2B] shadow-xs'
                        : 'bg-white text-[#0B1F3A] border-[#FFC5A8] hover:bg-[#FFF8F2]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Erro amigável */}
          {error && (
            <div className="mx-3 sm:mx-0 flex items-start gap-2.5 rounded-2xl bg-[#FFE8F0] border border-[#FFB3C9] p-3.5 text-xs text-[#B51746]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">{error}</p>
            </div>
          )}

          {/* Aviso de busca / GPS */}
          {noticeMsg && (
            <div
              className={`mx-3 sm:mx-0 rounded-2xl border p-3.5 text-xs leading-relaxed ${
                outOfIsland
                  ? 'bg-[#FFF5DF] border-[#FFE09E] text-[#9B5104]'
                  : 'bg-white border-[#B8D7FF] text-[#0B1F3A] shadow-xs'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold mb-1">
                <MapPin className="h-3.5 w-3.5 text-[#0070F3]" />
                <span>{outOfIsland ? 'Foco exclusivo na Ilha de Floripa' : 'Aviso da Ilha'}</span>
              </div>
              <p className="text-[#243E63]">{noticeMsg}</p>
            </div>
          )}

          {/* Post orgânico de Boletim ao Vivo (Clima, Chuva, Vento, Ondas & Dica do Dia) */}
          {showWeatherBulletin && (
            <WeatherFeedPost
              islandWeather={islandWeather}
              marineWeather={marineWeather}
              loading={weatherLoading}
              onSelectCategory={onSelectCategory}
              onOpenStory={onOpenAgoraStory}
              onShare={onShare}
            />
          )}

          {/* Loading skeletons */}
          {loading && (
            <div className="space-y-3 sm:space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-white border-y sm:border border-[#DCE8F8] sm:rounded-3xl overflow-hidden animate-pulse"
                >
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="h-9 w-9 rounded-full bg-[#E5F1FF]" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-1/2 rounded bg-[#E5F1FF]" />
                      <div className="h-3 w-1/3 rounded bg-[#F3F8FF]" />
                    </div>
                  </div>
                  <div className="h-64 bg-[#E5F1FF]" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 w-full rounded bg-[#F3F8FF]" />
                    <div className="h-4 w-4/5 rounded bg-[#F3F8FF]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Feed orgânico de Posts */}
          {!loading && places.length > 0 && (
            <div className="space-y-3 sm:space-y-4">
              {places.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  isSelected={selectedPlace?.id === place.id}
                  isSaved={savedIds.has(place.id)}
                  isLiked={likedIds.has(place.id)}
                  onToggleSave={onToggleSave}
                  onToggleLike={onToggleLike}
                  onShare={onShare}
                  userLocation={userLocation}
                  onSelect={onSelectPlace}
                  onViewOnMap={onViewOnMap}
                  cardRef={(el) => {
                    if (el) cardRefs.current.set(place.id, el)
                    else cardRefs.current.delete(place.id)
                  }}
                />
              ))}
            </div>
          )}

          {/* Estado vazio */}
          {!loading && places.length === 0 && !error && !outOfIsland && (
            <div className="mx-3 sm:mx-0 rounded-3xl bg-white border border-[#D4E4FA] p-6 text-center space-y-2">
              <MapPin className="h-8 w-8 mx-auto text-[#0070F3]" />
              <h3 className="font-editorial text-base font-bold text-[#0B1F3A]">
                {activeCategory === 'salvos'
                  ? 'Seu roteiro ainda está vazio'
                  : 'Nenhum local encontrado na Ilha'}
              </h3>
              <p className="text-xs text-[#526B8D] leading-relaxed">
                {activeCategory === 'salvos'
                  ? 'Toque no ícone de marcador nos posts para salvar praias, mirantes, parques e rolês no seu roteiro.'
                  : 'Tente outro termo ou toque em uma das categorias acima.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}

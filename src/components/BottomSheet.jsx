import {
  AlertTriangle,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import FilterChips from './FilterChips'
import PlaceCard from './PlaceCard'

const QUICK_PROMPTS = [
  'Café perto da Lagoa',
  'Praia da Joaquina',
  'Samba ou feirinha hoje',
  'Trilha com mirante no Sul',
]

export default function BottomSheet({
  mobileView, // 'feed' | 'map'
  activeCategory,
  onSelectCategory,
  query,
  onQueryChange,
  onSubmitQuery,
  loading,
  error,
  assistantReply,
  outOfIsland,
  hasGeminiKey,
  places,
  selectedPlace,
  onSelectPlace,
  onViewOnMap,
  userLocation,
  cardRefs,
  onOpenSettings,
}) {
  return (
    <aside
      className={`
        ${mobileView === 'feed' ? 'flex' : 'hidden'}
        lg:flex flex-1 lg:flex-none flex-col h-full w-full lg:w-[430px] lg:shrink-0
        bg-[#FAF8F5] lg:border-r lg:border-[#E7E0D3] lg:shadow-[6px_0_24px_-10px_rgba(15,41,66,0.08)]
        overflow-hidden
      `}
    >
      {/* Barra de Busca / IA fixa no topo do Feed */}
      <div className="shrink-0 bg-[#FAF8F5]/95 backdrop-blur-md px-3.5 sm:px-4 pt-3 pb-2.5 border-b border-[#EBE6DC] space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmitQuery(query)
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#556E85]" />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={
                hasGeminiKey
                  ? 'Pergunte à IA ou busque na Ilha...'
                  : 'Buscar praia, café, rolê na Ilha...'
              }
              className="w-full rounded-full bg-white border border-[#E7E0D3] pl-10 pr-8 py-2.5 text-sm text-[#0F2942] placeholder:text-[#556E85]/70 shadow-2xs focus:outline-none focus:border-[#0E9AA7] focus:ring-2 focus:ring-[#0E9AA7]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="Limpar busca"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#556E85] hover:text-[#0F2942] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#0E9AA7] hover:bg-[#0B828E] disabled:opacity-50 px-4 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : hasGeminiKey ? (
              <>
                <Sparkles className="h-3.5 w-3.5 text-[#FDF3E3]" />
                <span>IA</span>
              </>
            ) : (
              <span>Buscar</span>
            )}
          </button>
        </form>

        {/* Sugestões rápidas */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_PROMPTS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => {
                onQueryChange(suggestion)
                onSubmitQuery(suggestion)
              }}
              className="shrink-0 rounded-full bg-white border border-[#E7E0D3] px-3 py-1 text-[11px] font-medium text-[#294661] hover:border-[#0E9AA7] hover:text-[#0E9AA7] transition-colors cursor-pointer"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Feed rolável */}
      <div className="flex-1 overflow-y-auto pb-24 lg:pb-6">
        {/* Stories de categorias no Mobile */}
        <div className="lg:hidden border-b border-[#EBE6DC] bg-[#FAF8F5]">
          <FilterChips
            variant="stories"
            activeCategory={activeCategory}
            onSelectCategory={onSelectCategory}
            loading={loading}
          />
        </div>

        <div className="px-3 sm:px-4 py-3.5 space-y-4">
          {/* Banner discreto para ativar Gemini IA */}
          {!hasGeminiKey && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex w-full items-center justify-between rounded-2xl bg-[#FDF3E3]/85 border border-[#F6D9AE] px-3.5 py-2 text-left text-[11px] text-[#8C4E0E] hover:bg-[#FDF3E3] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#E8982A] shrink-0" />
                <span>Ative a Gemini API gratuita para pedir roteiros em texto livre</span>
              </span>
              <span className="font-bold underline shrink-0 ml-2">Configurar</span>
            </button>
          )}

          {/* Erro amigável */}
          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-[#FCECEB] border border-[#F3C5C3] p-3.5 text-xs text-[#9E332E]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{error}</p>
            </div>
          )}

          {/* Resposta do assistente / aviso fora da Ilha */}
          {assistantReply && (
            <div
              className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                outOfIsland
                  ? 'bg-[#FDF3E3] border-[#F6D9AE] text-[#8C4E0E]'
                  : 'bg-[#E8F6F8]/85 border-[#BBE6EB] text-[#0F2942]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold mb-1">
                {outOfIsland ? (
                  <>
                    <MapPin className="h-3.5 w-3.5 text-[#E8982A]" />
                    <span>Atenção — Foco exclusivo na Ilha</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-[#0E9AA7]" />
                    <span>Floripa pros Justos recomenda</span>
                  </>
                )}
              </div>
              <p>{assistantReply}</p>
            </div>
          )}

          {/* Loading skeletons */}
          {loading && (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-3xl bg-white border border-[#EBE6DC] overflow-hidden animate-pulse"
                >
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="h-10 w-10 rounded-full bg-[#F3EFE7]" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-4 w-1/2 rounded bg-[#F3EFE7]" />
                      <div className="h-3 w-1/3 rounded bg-[#FAF8F5]" />
                    </div>
                  </div>
                  <div className="h-52 bg-[#F3EFE7]" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-4 w-full rounded bg-[#FAF8F5]" />
                    <div className="h-4 w-4/5 rounded bg-[#FAF8F5]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Feed de Posts */}
          {!loading && places.length > 0 && (
            <div className="space-y-4">
              {places.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  isSelected={selectedPlace?.id === place.id}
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
            <div className="rounded-3xl bg-white border border-[#E7E0D3] p-6 text-center space-y-2">
              <MapPin className="h-8 w-8 mx-auto text-[#0E9AA7]" />
              <h3 className="font-editorial text-base font-bold text-[#0F2942]">
                Nenhum local encontrado na Ilha
              </h3>
              <p className="text-xs text-[#556E85] leading-relaxed">
                Tente outro termo ou toque em uma das categorias acima (Praias, Café, Bar & Samba,
                Feirinha, Outdoor).
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
